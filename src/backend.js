import { createClient } from '@supabase/supabase-js';
import { PUBLIC_COMPANIES } from './company-directory.js';

// Only public browser keys belong here. Never expose a service_role key.
const url = import.meta.env.VITE_SUPABASE_URL || '';
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';
const configured = Boolean(url && anonKey);
const supabase = configured ? createClient(url, anonKey) : null;

const $ = (selector) => document.querySelector(selector);
const backdrop = $('#authBackdrop');
const message = $('#authMessage');
const signInForm = $('#signInForm');
const signUpForm = $('#signUpForm');
const accountBtn = $('#accountBtn');
const signOutBtn = $('#signOutBtn');

const authDescription = $('#authDescription');
// Restore an email passed back by an interrupted browser form submission, then
// remove it from the address bar so the address is not retained in browser history.
const loginEmailParam = new URLSearchParams(window.location.search).get('kaveso_login_email');
if (loginEmailParam) {
  const loginEmailField = $('#signInEmail');
  if (loginEmailField && !loginEmailField.value) {
    loginEmailField.value = loginEmailParam.normalize('NFKC').replace(/[\u200B-\u200D\uFEFF]/g, '').trim().toLowerCase();
  }
  const cleanLoginUrl = new URL(window.location.href);
  cleanLoginUrl.searchParams.delete('kaveso_login_email');
  if (window.history?.replaceState) {
    window.history.replaceState({}, document.title, cleanLoginUrl.pathname + cleanLoginUrl.search + cleanLoginUrl.hash);
  }
}
let authMode = 'signin';
const companyDialog = $('#companyDialog');
const companyForm = $('#companyForm');
let currentUser = null;
// Read-only bridge for companion modules; this exposes only the public Supabase client and current session user.
window.kavesoGetSupabase = () => supabase;
window.kavesoGetCurrentUser = () => currentUser;
let kavesoReviewRows = [];
let kavesoReviewFilter = 'all';
let kavesoReviewSearch = '';
let kavesoReviewPage = 0;
const KAVESO_REVIEW_PAGE_SIZE = 25;

function say(text) { if (message) message.textContent = text; }
function clearSignInFieldErrors() {
  ['signInEmail','signInPassword'].forEach(id => {
    const input = document.getElementById(id);
    input?.classList.remove('field-invalid');
    const note = document.getElementById(id + 'Status');
    if (note) note.remove();
  });
}
function markSignInField(input, text) {
  if (!input) return;
  input.classList.add('field-invalid');
  let note = document.getElementById(input.id + 'Status');
  if (!note) {
    note = document.createElement('small');
    note.id = input.id + 'Status';
    note.className = 'field-status invalid';
    note.setAttribute('aria-live','polite');
    input.insertAdjacentElement('afterend', note);
  }
  note.className = 'field-status invalid';
  note.textContent = text;
}
function openAuth() { if (backdrop) backdrop.style.display = 'flex'; }
let recoveryRequested = false;
function showPasswordRecovery() {
  recoveryRequested = true;
  openAuth();
  if (signInForm) signInForm.hidden = true;
  if (signUpForm) signUpForm.hidden = true;
  const resetForm = $('#passwordResetForm');
  if (resetForm) resetForm.hidden = false;
  say('Secure recovery link accepted. Choose a new password for your KAVESO account.');
}
async function readAuthReturn() {
  const params = new URLSearchParams(window.location.search);
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''));
  const error = params.get('error_description') || hash.get('error_description');
  const status = params.get('auth');
  const recovery = status === 'recovery' || params.get('type') === 'recovery' || hash.get('type') === 'recovery';
  if (error) {
    openAuth(); setAuthMode('signin');
    say('The email link could not be verified: ' + error.replace(/\+/g, ' '));
    return;
  }
  if (recovery) {
    if (!supabase) {
      openAuth(); setAuthMode('signin');
      say('Password recovery is not available because account services are not configured.');
      return;
    }
    if (params.has('code')) {
      const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(params.get('code'));
      if (exchangeError) {
        openAuth(); setAuthMode('signin');
        say('This recovery link is invalid or expired. Request a new password-reset email.');
        return;
      }
    } else if (params.has('token_hash')) {
      const { error: verifyError } = await supabase.auth.verifyOtp({
        token_hash: params.get('token_hash'), type: 'recovery'
      });
      if (verifyError) {
        openAuth(); setAuthMode('signin');
        say('This recovery link is invalid or expired. Request a new password-reset email.');
        return;
      }
    }
    const { data } = await supabase.auth.getSession();
    if (data.session) {
      if (window.history?.replaceState) window.history.replaceState({}, document.title, window.location.pathname);
      showPasswordRecovery();
    } else {
      openAuth(); setAuthMode('signin');
      say('The recovery link did not create a secure session. Request a new reset email and open its newest link in Chrome.');
    }
    return;
  }
  if (status === 'confirmed' || hash.get('type') === 'signup' || (hash.has('access_token') && hash.get('type') !== 'recovery')) {
    openAuth(); setAuthMode('signin');
    say('Email confirmation link opened. If confirmation succeeded, sign in with your email and password.');
    if (window.history?.replaceState) window.history.replaceState({}, document.title, window.location.pathname);
  }
}
function closeAuth() { if (backdrop) backdrop.style.display = 'none'; }
accountBtn?.addEventListener('click', openAuth);
$('#authClose')?.addEventListener('click', closeAuth);
backdrop?.addEventListener('click', e => { if (e.target === backdrop) closeAuth(); });

function setAuthMode(mode) {
  authMode = mode;
  recoveryRequested = false;
  const resetForm = $('#passwordResetForm');
  if (resetForm) resetForm.hidden = true;
  const registering = mode === 'signup';
  if (signInForm) signInForm.hidden = registering || Boolean(currentUser);
  if (signUpForm) signUpForm.hidden = !registering || Boolean(currentUser);
  if (authDescription) authDescription.textContent = registering
    ? 'Create a separate KAVESO account with your details.'
    : 'Sign in with the email and password of your existing account.';
  if (signOutBtn) signOutBtn.hidden = !currentUser;
}
let notificationRows = [];
let notificationRefreshTimer = null;
async function loadNotifications() {
  const panel = $('#notificationPanel');
  const list = $('#notificationList');
  const badge = $('#notificationUnreadCount');
  if (!panel || !list || !badge || !supabase || !currentUser) return;
  badge.hidden = false;
  const recipientUserId = currentUser.id;
  try {
    const { data, error } = await supabase.from('kaveso_notifications')
      .select('id,type,title,message,related_table,related_id,is_read,created_at')
      .eq('recipient_user_id', recipientUserId)
      .order('created_at', { ascending: false }).limit(50);
    // A response for a previous account must never overwrite the current account's panel.
    if (currentUser?.id !== recipientUserId) return;
    if (error) {
      list.textContent = 'Notifications are temporarily unavailable. Check the connection and try again.';
      badge.textContent = '!';
      return;
    }
    notificationRows = data || [];
    const unread = notificationRows.filter(row => !row.is_read).length;
    badge.textContent = String(unread);
    badge.style.display = unread ? 'inline-grid' : 'none';
    list.innerHTML = notificationRows.map(row => '<article class="my-company-item" style="' + (row.is_read ? 'opacity:.72' : 'border-left:4px solid #8174ff') + '"><div class="my-company-top"><strong>' + safe(row.title) + '</strong><span class="my-company-status">' + (row.is_read ? 'Read' : 'New') + '</span></div><p>' + safe(row.message) + '</p><p class="muted">' + safe(formatDate(row.created_at, true)) + '</p>' + (!row.is_read ? '<button type="button" data-notification-read="' + safe(row.id) + '">Mark as read</button>' : '') + '</article>').join('') || '<p class="my-company-empty">You have no notifications yet.</p>';
  } catch {
    if (currentUser?.id !== recipientUserId) return;
    list.textContent = 'Notifications could not be loaded because the connection was interrupted. Please try again.';
    badge.textContent = '!';
  }
}
$('#notificationList')?.addEventListener('click', async event => {
  const button = event.target.closest('[data-notification-read]');
  if (!button || !currentUser || !supabase) return;
  const notificationUserId = currentUser.id;
  button.disabled = true;
  try {
    const { error } = await supabase.from('kaveso_notifications').update({ is_read: true })
      .eq('id', button.dataset.notificationRead).eq('recipient_user_id', notificationUserId);
    if (currentUser?.id !== notificationUserId) return;
    if (error) { say('Could not mark notification as read: ' + error.message); return; }
    await loadNotifications();
  } catch {
    if (currentUser?.id !== notificationUserId) return;
    say('Connection interrupted. The notification could not be marked as read. Please try again.');
  } finally {
    button.disabled = false;
  }
});
$('#notificationMarkAllRead')?.addEventListener('click', async () => {
  if (!currentUser || !supabase) return;
  const notificationUserId = currentUser.id;
  try {
    const { error } = await supabase.from('kaveso_notifications').update({ is_read: true })
      .eq('recipient_user_id', notificationUserId).eq('is_read', false);
    if (currentUser?.id !== notificationUserId) return;
    if (error) { say('Could not update notifications: ' + error.message); return; }
    await loadNotifications();
  } catch {
    if (currentUser?.id !== notificationUserId) return;
    say('Connection interrupted. Notifications could not be updated. Please try again.');
  }
});

let profileIdentityRequest = 0;
async function loadProfileIdentity(user) {
  if (!user?.id || !supabase) return;
  const requestId = ++profileIdentityRequest;
  const identity = $('#dashboardIdentity');
  if (!identity) return;
  const metadataName = String(user.user_metadata?.full_name || '').normalize('NFKC').trim();
  const initialName = metadataName || 'KAVESO member';
  identity.textContent = initialName + ' · ' + (user.email || '');
  if (accountBtn && currentUser?.id === user.id && metadataName) accountBtn.textContent = metadataName;
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('full_name')
      .eq('id', user.id)
      .maybeSingle();
    if (error) throw error;
    if (requestId !== profileIdentityRequest || currentUser?.id !== user.id) return;
    const profileName = String(data?.full_name || '').normalize('NFKC').trim();
    const displayName = profileName || metadataName || 'KAVESO member';
    identity.textContent = displayName + ' · ' + (user.email || '');
    if (accountBtn && currentUser?.id === user.id) accountBtn.textContent = displayName;
  } catch (error) {
    if (requestId !== profileIdentityRequest || currentUser?.id !== user.id) return;
    // Keep the safe metadata fallback if the profile cannot be loaded.
    console.warn('KAVESO profile name could not be loaded:', error?.message || error);
  }
}

function showSession(user) {
  currentUser = user || null;
  window.dispatchEvent(new CustomEvent('kaveso-auth-state-changed', { detail: { user: currentUser } }));
  if (!accountBtn) return;
  const signedIn = Boolean(user);
  accountBtn.textContent = signedIn ? (user.email || 'My account') : 'Sign in / Register';
  if (signInForm) signInForm.hidden = signedIn || authMode === 'signup';
  if (signUpForm) signUpForm.hidden = signedIn || authMode !== 'signup';
  if (signOutBtn) signOutBtn.hidden = !signedIn;
  const dashboard = $('#userDashboard');
  if (dashboard) dashboard.style.display = signedIn ? 'block' : 'none';
  const identity = $('#dashboardIdentity');
  if (identity && signedIn) {
    void loadProfileIdentity(user);
  } else if (identity) {
    profileIdentityRequest += 1;
    identity.textContent = '';
  }
  if (authDescription && signedIn) authDescription.textContent = 'You are signed in. Your KAVESO account is active.';
  if (signedIn) {
    const notificationBadge = $('#notificationUnreadCount');
    if (notificationBadge) notificationBadge.hidden = false;
    if (notificationRefreshTimer) clearInterval(notificationRefreshTimer);
    notificationRefreshTimer = setInterval(loadNotifications, 45000);
    say('Signed in as ' + user.email);
    if (configured) { loadMyCompanies(); loadTradeInquiries(); loadMyProducts(); loadPromotionDashboard(); loadOwnerCompanyReviews(); loadOwnerTravelRequests(); loadNotifications(); }
  } else {
    if (notificationRefreshTimer) clearInterval(notificationRefreshTimer);
    notificationRefreshTimer = null;
    const notificationList = $('#notificationList');
    if (notificationList) notificationList.innerHTML = '<p class="my-company-empty">Sign in to view notifications.</p>';
    const notificationBadge = $('#notificationUnreadCount');
    if (notificationBadge) notificationBadge.hidden = true;
    renderMyCompanies([]);
    const productsTarget = $('#myProductsList');
    if (productsTarget) productsTarget.innerHTML = '<p class="my-company-empty">Sign in to view and manage your products.</p>';
    renderInquiryList($('#sentTradeInquiries'), [], 'Sign in to view your sent requests.');
    renderInquiryList($('#receivedTradeInquiries'), [], 'Sign in to view requests sent to your companies.');
    const ownerTravelPanel = $('#ownerTravelRequestsPanel');
    if (ownerTravelPanel) ownerTravelPanel.hidden = true;
    const ownerReviewPanel = $('#ownerCompanyReviewPanel');
    if (ownerReviewPanel) ownerReviewPanel.hidden = true;
    kavesoReviewRows = [];
    const ownerReviewList = $('#ownerCompanyReviewList');
    if (ownerReviewList) ownerReviewList.textContent = 'Owner access required.';
    const ownerAuditList = $('#ownerAuditLogList');
    if (ownerAuditList) ownerAuditList.textContent = 'Owner access required.';
    ownerPromotionRows = [];
    const ownerPromotionTarget = $('#ownerPromotionRequests');
    if (ownerPromotionTarget) ownerPromotionTarget.innerHTML = '<p class="my-company-empty">Owner access required.</p>';
    const ownerPricingPanel = $('#ownerPricingPanel');
    if (ownerPricingPanel) ownerPricingPanel.hidden = true;
    if (companyDialog) companyDialog.style.display = 'none';
    companyForm?.reset();
    editingCompanyId = null;
    if (productDialog) productDialog.style.display = 'none';
    productForm?.reset();
    editingProductId = null;
    if (inquiryDialog) inquiryDialog.style.display = 'none';
    inquiryForm?.reset();
    activeInquiryCompanyId = null;
    setAuthMode('signin');
  }
  if (configured) { loadPricingPlans(); if (!signedIn) loadPromotionDashboard(); }
}
function safe(value) {
  return String(value || '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
}
function formatDate(value, withTime = false) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const locale = document.documentElement.lang || 'en';
  try { return withTime ? date.toLocaleString(locale) : date.toLocaleDateString(locale); }
  catch { return withTime ? date.toLocaleString() : date.toLocaleDateString(); }
}
function formatMoney(amount, currency = 'USD') {
  const value = Number(amount);
  if (!Number.isFinite(value)) return '—';
  const locale = document.documentElement.lang || 'en';
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: String(currency || 'USD').toUpperCase(),
      currencyDisplay: 'code'
    }).format(value);
  } catch {
    return value.toLocaleString(locale) + ' ' + String(currency || 'USD').toUpperCase();
  }
}
async function loadPricingPlans() {
  if (!supabase) return;
  const panel = $('#ownerPricingPanel');
  const list = $('#ownerPricingList');
  if (panel) panel.hidden = true;
  let pricingUserId = null;
  try {
    const { data: plans, error } = await supabase.from('subscription_plans')
      .select('id,plan_code,display_name,price_usd,billing_interval,is_active')
      .eq('is_active', true).order('sort_order');
    if (error) {
      console.info('KAVESO subscription plans are not available yet:', error.message);
      return;
    }
    (plans || []).forEach(plan => {
      const target = document.querySelector('[data-plan-price="' + plan.plan_code + '"]');
      if (!target) return;
      if (plan.plan_code === 'free' || Number(plan.price_usd) === 0) {
        target.textContent = 'Free access';
      } else if (plan.price_usd === null || plan.price_usd === undefined) {
        target.textContent = 'Contact for price';
      } else {
        const amount = formatMoney(plan.price_usd, 'USD');
        const durationLabel = ({ yearly: 'year', two_years: '2 years', three_years: '3 years', monthly: 'month', custom: 'custom term', free: 'free' })[plan.billing_interval] || plan.billing_interval;
        target.textContent = amount + ' / ' + durationLabel;
      }
    });

    if (!panel || !list || !currentUser) return;
    pricingUserId = currentUser.id;
    const { data: ownerRow, error: ownerError } = await supabase.from('kaveso_app_owner')
      .select('owner_user_id').eq('singleton', true).maybeSingle();
    if (currentUser?.id !== pricingUserId) return;
    if (ownerError || !ownerRow || ownerRow.owner_user_id !== pricingUserId) return;
    panel.hidden = false;
    const editable = (plans || []).filter(plan => ['business','professional','enterprise'].includes(plan.plan_code));
    list.innerHTML = editable.map(plan => `
      <div class="owner-price-row" data-owner-plan="${safe(plan.id)}" style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:13px;border-bottom:1px solid #e8ebf5">
        <label style="font-weight:700;min-width:130px" for="owner-price-${safe(plan.plan_code)}">${safe(plan.display_name)}</label>
        <div style="display:flex;align-items:center;gap:8px;flex:1;min-width:190px">
          <input id="owner-price-${safe(plan.plan_code)}" data-owner-price type="number" min="0" step="0.01" value="${plan.price_usd === null ? '' : safe(plan.price_usd)}" placeholder="USD plan price" style="width:100%;max-width:170px;padding:10px;border:1px solid #dfe3ee;border-radius:8px">
          <span>USD · term set by plan</span>
          <button type="button" data-save-plan-price style="border:0;border-radius:8px;padding:10px 13px;background:#6d60e8;color:#fff;font-weight:700;cursor:pointer">Save</button>
        </div>
      </div>`).join('') || '<p class="my-company-empty">No paid plans are available.</p>';
  } catch {
    if (pricingUserId && currentUser?.id !== pricingUserId) return;
    if (panel) panel.hidden = true;
    say('Connection interrupted. Subscription pricing could not be refreshed. Please try again.');
  }
}



async function loadOwnerTravelRequests() {
  const panel = $('#ownerTravelRequestsPanel');
  const list = $('#ownerTravelRequestsList');
  if (!panel || !list) return;
  if (!currentUser || !supabase) { panel.hidden = true; return; }
  const requestUserId = currentUser.id;
  try {
    const { data: ownerRow, error: ownerError } = await supabase.from('kaveso_app_owner')
      .select('owner_user_id').eq('singleton', true).maybeSingle();
    if (currentUser?.id !== requestUserId) return;
    if (ownerError || ownerRow?.owner_user_id !== requestUserId) { panel.hidden = true; return; }
    panel.hidden = false;
    const { data, error } = await supabase.from('kaveso_travel_booking_requests')
      .select('id,owner_id,hotel_name,check_in,check_out,guests,message,status,payment_status,quoted_amount,quoted_currency,created_at')
      .in('status', ['pending','quoted']).order('created_at', { ascending: false }).limit(50);
    if (currentUser?.id !== requestUserId) return;
    if (error) {
      list.innerHTML = '<p class="my-company-empty">Travel requests are unavailable. Apply the KAVESO travel migration first.</p>';
      return;
    }
    list.innerHTML = (data || []).map(request => {
      const locked = request.payment_status === 'paid' || request.payment_status === 'pending';
      const currency = ['Pi','USD','EUR'].includes(request.quoted_currency) ? request.quoted_currency : 'Pi';
      return '<article class="my-company-item" data-travel-quote-row="' + safe(request.id) + '">' +
        '<div class="my-company-top"><strong>' + safe(request.hotel_name) + '</strong><span class="my-company-status">' + safe(request.status) + '</span></div>' +
        '<p>' + safe(request.check_in) + ' – ' + safe(request.check_out) + ' · ' + safe(request.guests) + ' guests</p>' +
        '<p>' + safe(request.message || 'No additional requirements supplied.') + '</p>' +
        '<p class="muted">Payment state: ' + safe(request.payment_status) + (request.quoted_amount ? ' · Quote: ' + safe(request.quoted_amount) + ' ' + safe(request.quoted_currency) : '') + '</p>' +
        (locked ? '<p class="muted">This request has a payment in progress or already paid. Quote changes are locked.</p>' :
          '<div class="travel-quote-controls"><label>Supplier quote <input data-travel-quote-amount type="number" min="0.00000001" step="0.00000001" value="' + safe(request.quoted_amount || '') + '" placeholder="Amount"></label>' +
          '<label>Currency <select data-travel-quote-currency><option value="Pi"' + (currency === 'Pi' ? ' selected' : '') + '>Pi</option><option value="USD"' + (currency === 'USD' ? ' selected' : '') + '>USD</option><option value="EUR"' + (currency === 'EUR' ? ' selected' : '') + '>EUR</option></select></label>' +
          '<button type="button" data-save-travel-quote>Save quote</button><button type="button" data-reject-travel-request class="secondary">Reject request</button></div>') +
        '</article>';
    }).join('') || '<p class="my-company-empty">No open hotel requests.</p>';
  } catch (error) {
    if (currentUser?.id !== requestUserId) return;
    list.textContent = 'Travel request desk could not be refreshed. Please try again.';
    console.warn('KAVESO travel request desk:', error?.message || error);
  }
}

$('#ownerTravelRequestsList')?.addEventListener('click', async event => {
  const saveButton = event.target.closest('[data-save-travel-quote]');
  const rejectButton = event.target.closest('[data-reject-travel-request]');
  const actionButton = saveButton || rejectButton;
  const row = actionButton?.closest('[data-travel-quote-row]');
  if (!actionButton || !row || !currentUser || !supabase) return;
  const ownerUserId = currentUser.id;
  actionButton.disabled = true;
  const update = rejectButton
    ? { status: 'rejected', updated_at: new Date().toISOString() }
    : {
        status: 'quoted',
        quoted_amount: Number(row.querySelector('[data-travel-quote-amount]')?.value),
        quoted_currency: row.querySelector('[data-travel-quote-currency]')?.value || 'Pi',
        updated_at: new Date().toISOString()
      };
  if (saveButton && (!(update.quoted_amount > 0) || !Number.isFinite(update.quoted_amount))) {
    actionButton.disabled = false;
    const message = $('#ownerTravelRequestsMessage');
    if (message) message.textContent = 'Enter a valid supplier quote greater than zero.';
    return;
  }
  const { error } = await supabase.from('kaveso_travel_booking_requests')
    .update(update).eq('id', row.dataset.travelQuoteRow);
  if (currentUser?.id !== ownerUserId) return;
  actionButton.disabled = false;
  const message = $('#ownerTravelRequestsMessage');
  if (message) message.textContent = error ? 'Could not update this request: ' + error.message : (rejectButton ? 'Hotel request rejected.' : 'Supplier quote saved. The traveler can now review it.');
  if (!error) await loadOwnerTravelRequests();
});

function renderOwnerCompanyReviewQueue() {
  const list = $('#ownerCompanyReviewList');
  const summary = $('#ownerCompanyReviewSummary');
  const pager = $('#ownerCompanyReviewPager');
  if (!list) return;
  const counts = kavesoReviewRows.reduce((acc, company) => {
    const status = String(company.verification_status || 'pending').toLowerCase();
    acc[status] = (acc[status] || 0) + 1;
    return acc;
  }, { pending: 0, verified: 0, rejected: 0 });
  if (summary) summary.textContent = 'Total: ' + kavesoReviewRows.length + ' · Pending: ' + counts.pending + ' · Verified: ' + counts.verified + ' · Rejected: ' + counts.rejected;
  const filtered = kavesoReviewRows.filter(company => {
    const status = String(company.verification_status || 'pending').toLowerCase();
    const matchesStatus = kavesoReviewFilter === 'all' || status === kavesoReviewFilter;
    const haystack = [company.name, company.industry, company.country, company.city, company.contact_email].join(' ').toLowerCase();
    return matchesStatus && haystack.includes(kavesoReviewSearch);
  });
  const pageCount = Math.max(1, Math.ceil(filtered.length / KAVESO_REVIEW_PAGE_SIZE));
  kavesoReviewPage = Math.min(kavesoReviewPage, pageCount - 1);
  const start = kavesoReviewPage * KAVESO_REVIEW_PAGE_SIZE;
  const pageRows = filtered.slice(start, start + KAVESO_REVIEW_PAGE_SIZE);
  if (pager) {
    pager.innerHTML = '<span class="muted">Page ' + (kavesoReviewPage + 1) + ' of ' + pageCount + ' · ' + filtered.length + ' matching companies</span>' +
      '<div class="my-company-actions"><button type="button" data-review-page="prev"' + (kavesoReviewPage === 0 ? ' disabled' : '') + '>Previous</button><button type="button" data-review-page="next"' + (kavesoReviewPage >= pageCount - 1 ? ' disabled' : '') + '>Next</button></div>';
  }
  if (!pageRows.length) {
    list.innerHTML = '<p class="my-company-empty">No companies match this filter.</p>';
    return;
  }
  list.innerHTML = pageRows.map(company => {
    const status = String(company.verification_status || 'pending').toLowerCase();
    const website = safeHttpUrl(company.website);
    const location = [company.city, company.country].filter(Boolean).join(', ');
    const isOwnCompany = company.owner_id === currentUser.id;
    const ownNotice = isOwnCompany ? '<p class="my-company-empty">Owner\'s own company profile: self-verification is disabled.</p>' : '';
    const disabled = isOwnCompany ? ' disabled aria-disabled="true"' : '';
    return '<article class="my-company-item" data-review-company="' + safe(company.id) + '" data-review-owner="' + safe(company.owner_id) + '">' +
      '<div class="my-company-top"><strong>' + safe(company.name) + '</strong><span class="my-company-status ' + safe(status) + '">' + safe(status) + '</span></div>' +
      '<p>' + safe(company.industry || 'Unspecified sector') + (location ? ' · ' + safe(location) : '') + '</p>' +
      '<p>' + safe(company.contact_email || 'No business email supplied') + '</p>' +
      (website ? '<p><a href="' + safe(website) + '" target="_blank" rel="noopener noreferrer">Open website ↗</a></p>' : '') +
      (company.description ? '<p>' + safe(company.description) + '</p>' : '') + ownNotice +
      '<div class="my-company-actions"><button type="button" data-review-status="verified"' + disabled + '>Approve / verify</button><button type="button" class="delete" data-review-status="rejected"' + disabled + '>Reject / request changes</button><button type="button" data-review-status="pending"' + disabled + '>Return to pending</button></div></article>';
  }).join('');
}

async function loadOwnerAuditLog() {
  const target = $('#ownerAuditLogList');
  if (!target || !supabase || !currentUser) return;
  const auditUserId = currentUser.id;
  target.innerHTML = '<p class="my-company-empty">Loading owner activity…</p>';
  try {
    const { data: ownerRow, error: ownerError } = await supabase.from('kaveso_app_owner')
      .select('owner_user_id').eq('singleton', true).maybeSingle();
    if (currentUser?.id !== auditUserId) return;
    if (ownerError) {
      target.innerHTML = '<p class="my-company-empty">Owner activity is temporarily unavailable. Please try again.</p>';
      return;
    }
    if (!ownerRow || ownerRow.owner_user_id !== auditUserId) {
      target.innerHTML = '<p class="my-company-empty">Owner access required.</p>';
      return;
    }
    const { data: rows, error } = await supabase.from('kaveso_owner_audit_log')
      .select('company_name,old_status,new_status,actor_user_id,changed_at')
      .order('changed_at', { ascending: false }).limit(100);
    if (currentUser?.id !== auditUserId) return;
    if (error) {
      target.innerHTML = '<p class="my-company-empty">Activity log is not available yet. Apply the owner audit-log SQL migration. ' + safe(error.message) + '</p>';
      return;
    }
    target.innerHTML = (rows || []).map(row => {
      const when = row.changed_at ? formatDate(row.changed_at, true) : 'Time unavailable';
      const previous = row.old_status || 'unset';
      return '<article class="my-company-item"><div class="my-company-top"><strong>' + safe(row.company_name) + '</strong><span class="my-company-status">' + safe(row.new_status) + '</span></div><p>Status changed: ' + safe(previous) + ' → ' + safe(row.new_status) + '</p><p>' + safe(when) + '</p></article>';
    }).join('') || '<p class="my-company-empty">No company review activity has been recorded yet.</p>';
  } catch {
    if (currentUser?.id !== auditUserId) return;
    target.innerHTML = '<p class="my-company-empty">Connection interrupted. Owner activity could not be loaded. Please try again.</p>';
  }
}

async function loadOwnerCompanyReviews() {
  const panel = $('#ownerCompanyReviewPanel');
  const list = $('#ownerCompanyReviewList');
  if (!panel || !list || !supabase || !currentUser) return;
  const reviewUserId = currentUser.id;
  panel.hidden = true;
  try {
    const { data: ownerRow, error: ownerError } = await supabase.from('kaveso_app_owner')
      .select('owner_user_id').eq('singleton', true).maybeSingle();
    if (currentUser?.id !== reviewUserId) return;
    if (ownerError || !ownerRow || ownerRow.owner_user_id !== reviewUserId) return;
    panel.hidden = false;
    list.innerHTML = '<p class="my-company-empty">Loading company verification queue…</p>';
    const { data: rows, error } = await supabase.from('companies')
      .select('id,name,industry,country,city,website,contact_email,description,verification_status,created_at,owner_id')
      .order('created_at', { ascending: false }).limit(200);
    if (currentUser?.id !== reviewUserId) return;
    if (error) {
      list.innerHTML = '<p class="my-company-empty">Could not load the review queue. Details: ' + safe(error.message) + '</p>';
      return;
    }
    kavesoReviewRows = rows || [];
    renderOwnerCompanyReviewQueue();
    await loadOwnerAuditLog();
  } catch {
    if (currentUser?.id !== reviewUserId) return;
    if (panel.hidden) {
      say('Connection interrupted. KAVESO owner permissions could not be checked. Please try again.');
      return;
    }
    list.innerHTML = '<p class="my-company-empty">Connection interrupted. The company review queue could not be loaded. Please try again.</p>';
  }
}

let ownerPromotionRows = [];
let ownerPromotionPage = 0;
const OWNER_PROMOTION_PAGE_SIZE = 20;
function renderOwnerPromotionRequests() {
  const target = $('#ownerPromotionRequests');
  if (!target) return;
  const status = $('#ownerPromotionFilter')?.value || 'all';
  const query = ($('#ownerPromotionSearch')?.value || '').trim().toLowerCase();
  const rows = ownerPromotionRows.filter(row => {
    const text = [row.company_name, row.service_code, row.details, row.user_id].join(' ').toLowerCase();
    return (status === 'all' || row.request_status === status) && (!query || text.includes(query));
  });
  const pages = Math.max(1, Math.ceil(rows.length / OWNER_PROMOTION_PAGE_SIZE));
  ownerPromotionPage = Math.min(ownerPromotionPage, pages - 1);
  const pageRows = rows.slice(ownerPromotionPage * OWNER_PROMOTION_PAGE_SIZE, (ownerPromotionPage + 1) * OWNER_PROMOTION_PAGE_SIZE);
  const pager = $('#ownerPromotionPager');
  if (pager) pager.innerHTML = '<span>Page ' + (ownerPromotionPage + 1) + ' of ' + pages + ' · ' + rows.length + ' matching requests</span><button type="button" data-promotion-page="prev" ' + (ownerPromotionPage === 0 ? 'disabled' : '') + '>Previous</button><button type="button" data-promotion-page="next" ' + (ownerPromotionPage >= pages - 1 ? 'disabled' : '') + '>Next</button>';
  target.innerHTML = pageRows.map(row => '<article class="my-company-item" data-promotion-id="' + safe(row.id) + '"><div class="my-company-top"><strong>' + safe(row.company_name) + ' · ' + safe(row.service_code.replaceAll('_',' ')) + '</strong><span class="my-company-status">' + safe(row.request_status) + '</span></div><p>' + safe(row.details) + '</p><p>Customer ID: ' + safe(row.user_id) + ' · Created: ' + safe(formatDate(row.created_at)) + '</p><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:10px"><label>Quote USD <input data-quote type="number" min="0" step="0.01" value="' + (row.quoted_amount_usd == null ? '' : safe(row.quoted_amount_usd)) + '" style="width:110px;padding:8px;border:1px solid #dfe3ee;border-radius:7px"></label><label>Status <select data-request-status style="padding:8px;border:1px solid #dfe3ee;border-radius:7px"><option value="pending" ' + (row.request_status==='pending'?'selected':'') + '>Pending</option><option value="approved" ' + (row.request_status==='approved'?'selected':'') + '>Approved</option><option value="rejected" ' + (row.request_status==='rejected'?'selected':'') + '>Rejected</option><option value="completed" ' + (row.request_status==='completed'?'selected':'') + '>Completed</option></select></label><label>Payment <select data-payment-status style="padding:8px;border:1px solid #dfe3ee;border-radius:7px"><option value="unpaid" ' + (row.payment_status==='unpaid'?'selected':'') + '>Unpaid</option><option value="paid" ' + (row.payment_status==='paid'?'selected':'') + '>Paid</option><option value="refunded" ' + (row.payment_status==='refunded'?'selected':'') + '>Refunded</option></select></label><button type="button" data-save-promotion style="border:0;border-radius:8px;padding:9px 12px;background:#6d60e8;color:#fff;font-weight:700">Save</button></div></article>').join('') || '<p class="my-company-empty">No requests match this filter.</p>';
}
let myPromotionFilter = 'all';
let myPromotionSearch = '';

function renderMyPromotionRequests(rows) {
  const target = $('#myPromotionRequests');
  if (!target) return;
  const filtered = (rows || []).filter(row => {
    const statusMatch = myPromotionFilter === 'all' || row.request_status === myPromotionFilter;
    const haystack = [row.company_name, row.service_code, row.details, row.id].join(' ').toLowerCase();
    return statusMatch && haystack.includes(myPromotionSearch);
  });
  const counts = (rows || []).reduce((acc, row) => { acc[row.request_status || 'pending'] = (acc[row.request_status || 'pending'] || 0) + 1; return acc; }, {});
  const statusLabel = { pending: 'Under review', approved: 'Approved', rejected: 'Not approved', completed: 'Completed' };
  const statusColor = { pending: '#9a6700', approved: '#176b45', rejected: '#a33b3b', completed: '#3654a5' };
  const filterBar = '<div class="directory-controls" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px;margin:0 0 14px"><input id="myPromotionSearch" type="search" aria-label="Search my promotion requests" placeholder="Search company, service or request…" value="' + safe(myPromotionSearch) + '"><select id="myPromotionFilter" aria-label="Filter promotion requests"><option value="all">All statuses (' + (rows || []).length + ')</option><option value="pending">Under review (' + (counts.pending || 0) + ')</option><option value="approved">Approved (' + (counts.approved || 0) + ')</option><option value="rejected">Not approved (' + (counts.rejected || 0) + ')</option><option value="completed">Completed (' + (counts.completed || 0) + ')</option></select></div>';
  const cards = filtered.map(row => {
    const status = row.request_status || 'pending';
    const details = String(row.details || '');
    const market = (details.match(/(?:^|\n)Target market: ([^\n]+)/) || [])[1];
    const goal = (details.match(/(?:^|\n)Campaign goal: ([^\n]+)/) || [])[1];
    const brief = details.replace(/\n\n(?:Target market|Campaign goal): [^\n]+/g, '').trim();
    const stages = ['pending','approved','completed'];
    const stageIndex = status === 'rejected' ? -1 : stages.indexOf(status);
    const progress = status === 'rejected' ? 0 : status === 'completed' ? 100 : status === 'approved' ? 66 : 33;
    return '<article class="my-company-item" style="border:1px solid #e7e7f3;border-radius:14px;padding:16px;margin:10px 0"><div class="my-company-top"><strong>' + safe(row.company_name) + ' · ' + safe(String(row.service_code || '').replaceAll('_',' ')) + '</strong><span class="my-company-status" style="color:' + (statusColor[status] || '#555') + '">' + safe(statusLabel[status] || status) + '</span></div><p style="white-space:pre-wrap">' + safe(brief) + '</p>' + (market ? '<p><strong>Target market:</strong> ' + safe(market) + '</p>' : '') + (goal ? '<p><strong>Campaign goal:</strong> ' + safe(goal) + '</p>' : '') + '<div style="height:7px;background:#ececf5;border-radius:9px;overflow:hidden;margin:12px 0"><div style="height:100%;width:' + progress + '%;background:linear-gradient(90deg,#7565e8,#4e42b7);border-radius:9px"></div></div><p><strong>Request #</strong> ' + safe(String(row.id).slice(0,8).toUpperCase()) + ' · <strong>Submitted:</strong> ' + safe(row.created_at ? formatDate(row.created_at) : '—') + '</p><p><strong>Quotation:</strong> ' + (row.quoted_amount_usd == null ? 'Awaiting KAVESO review' : safe(formatMoney(row.quoted_amount_usd, 'USD'))) + ' · <strong>Payment:</strong> ' + safe(row.payment_status || 'unpaid') + '</p><p class="muted">' + (status === 'pending' ? 'The KAVESO team is reviewing your request.' : status === 'approved' ? 'Your request has been approved. Check the quotation and payment status with the KAVESO team.' : status === 'completed' ? 'This service request has been marked completed.' : 'The team has not approved this request. Contact KAVESO for clarification.') + '</p></article>';
  }).join('');
  target.innerHTML = filterBar + (cards || '<p class="my-company-empty">' + ((rows || []).length ? 'No requests match your search or status filter.' : 'No service requests yet. Submit a request from Growth Studio to see it here.') + '</p>');
  const search = $('#myPromotionSearch'), filter = $('#myPromotionFilter');
  if (search) search.addEventListener('input', () => { myPromotionSearch = search.value.trim().toLowerCase(); renderMyPromotionRequests(rows); });
  if (filter) { filter.value = myPromotionFilter; filter.addEventListener('change', () => { myPromotionFilter = filter.value; renderMyPromotionRequests(rows); }); }
}

async function loadPromotionDashboard() {
  const ownTarget = $('#myPromotionRequests');
  const ownerTarget = $('#ownerPromotionRequests');
  if (!supabase || !currentUser) {
    if (ownTarget) ownTarget.innerHTML = '<p class="my-company-empty">Sign in to track your service requests.</p>';
    if (ownerTarget) ownerTarget.innerHTML = '<p class="my-company-empty">Owner access required.</p>';
    return;
  }
  const promotionUserId = currentUser.id;
  // Clear privileged owner data immediately; a new non-owner session must not inherit the previous owner's queue.
  ownerPromotionRows = [];
  if (ownerTarget) ownerTarget.innerHTML = '<p class="my-company-empty">Owner access required.</p>';
  try {
    const { data: ownRows, error: ownError } = await supabase.from('promotion_requests')
      .select('id,service_code,company_name,details,quoted_amount_usd,request_status,payment_status,created_at')
      .eq('user_id', promotionUserId).order('created_at', { ascending: false }).limit(30);
    if (currentUser?.id !== promotionUserId) return;
    if (ownTarget) {
      if (ownError) ownTarget.innerHTML = '<p class="my-company-empty">Could not load your service requests: ' + safe(ownError.message) + '</p>';
      else renderMyPromotionRequests(ownRows || []);
    }
    const { data: ownerRow, error: ownerError } = await supabase.from('kaveso_app_owner')
      .select('owner_user_id').eq('singleton', true).maybeSingle();
    if (currentUser?.id !== promotionUserId) return;
    if (ownerError) {
      if (ownerTarget) ownerTarget.innerHTML = '<p class="my-company-empty">Owner dashboard is temporarily unavailable. Please try again.</p>';
      return;
    }
    if (!ownerRow || ownerRow.owner_user_id !== promotionUserId || !ownerTarget) return;
    ownerTarget.innerHTML = '<p class="my-company-empty">Loading owner requests…</p>';
    const { data: allRows, error } = await supabase.from('promotion_requests')
      .select('id,user_id,service_code,company_name,details,quoted_amount_usd,request_status,payment_status,created_at')
      .order('created_at', { ascending: false }).limit(200);
    if (currentUser?.id !== promotionUserId) return;
    if (error) {
      ownerTarget.innerHTML = '<p class="my-company-empty">Could not load requests: ' + safe(error.message) + '</p>';
      return;
    }
    const rows = allRows || [];
    ownerPromotionRows = rows;
    const revenue = rows.filter(row => row.payment_status === 'paid').reduce((sum,row) => sum + Number(row.quoted_amount_usd || 0), 0);
    const open = rows.filter(row => row.request_status === 'pending' || row.request_status === 'approved').length;
    const pending = rows.filter(row => row.request_status === 'pending').length;
    const completed = rows.filter(row => row.request_status === 'completed').length;
    const summary = $('#ownerRevenueSummary');
    if (summary) summary.innerHTML = '<article class="dash-card"><b>Confirmed revenue · latest 200 requests</b><span>' + formatMoney(revenue, 'USD') + ' · marked paid in KAVESO</span></article><article class="dash-card"><b>Open requests</b><span>' + open + '</span></article><article class="dash-card"><b>Pending review</b><span>' + pending + '</span></article><article class="dash-card"><b>Completed</b><span>' + completed + '</span></article>';
    renderOwnerPromotionRequests();
  } catch {
    if (currentUser?.id !== promotionUserId) return;
    if (ownTarget) ownTarget.innerHTML = '<p class="my-company-empty">Connection interrupted. Your service requests could not be loaded. Please try again.</p>';
    if (ownerTarget) ownerTarget.innerHTML = '<p class="my-company-empty">Connection interrupted. The promotion dashboard could not be refreshed. Please try again.</p>';
  }
}


$('#ownerCompanyReviewFilters')?.addEventListener('click', event => {
  const button = event.target.closest('[data-review-filter]');
  if (!button) return;
  kavesoReviewFilter = button.dataset.reviewFilter || 'all';
  kavesoReviewPage = 0;
  $('#ownerCompanyReviewFilters').querySelectorAll('[data-review-filter]').forEach(item => {
    item.setAttribute('aria-pressed', item === button ? 'true' : 'false');
  });
  renderOwnerCompanyReviewQueue();
});
$('#ownerCompanyReviewPager')?.addEventListener('click', event => {
  const button = event.target.closest('[data-review-page]');
  if (!button || button.disabled) return;
  const direction = button.dataset.reviewPage;
  if (direction === 'prev') kavesoReviewPage = Math.max(0, kavesoReviewPage - 1);
  if (direction === 'next') kavesoReviewPage += 1;
  renderOwnerCompanyReviewQueue();
});

$('#ownerCompanyReviewSearch')?.addEventListener('input', event => {
  kavesoReviewSearch = String(event.target.value || '').trim().toLowerCase();
  kavesoReviewPage = 0;
  renderOwnerCompanyReviewQueue();
});

$('#ownerCompanyReviewList')?.addEventListener('click', async event => {
  const button = event.target.closest('[data-review-status]');
  const card = button?.closest('[data-review-company]');
  if (!button || !card || !currentUser || !supabase) return;
  const reviewActorId = currentUser.id;
  const nextStatus = button.dataset.reviewStatus;
  if (!['pending','verified','rejected'].includes(nextStatus)) return;
  if (card.dataset.reviewOwner === reviewActorId) {
    say('You cannot review or verify your own company profile.');
    return;
  }
  const companyId = card.dataset.reviewCompany;
  button.disabled = true;
  try {
    const { data, error } = await supabase.from('companies')
      .update({ verification_status: nextStatus }).eq('id', companyId)
      .select('id,verification_status').maybeSingle();
    if (currentUser?.id !== reviewActorId) return;
    if (error || !data) {
      say('Company review was not saved. Apply the company-review SQL migration first. ' + (error?.message || 'No updated record was returned.'));
      return;
    }
    say('Company status updated to ' + nextStatus + '.');
    await loadOwnerCompanyReviews();
    await loadCompanies();
  } catch {
    if (currentUser?.id !== reviewActorId) return;
    say('Connection interrupted. The company review could not be saved. Please refresh the review queue and try again.');
  } finally {
    button.disabled = false;
  }
});

$('#ownerPricingList')?.addEventListener('click', async event => {
  const button = event.target.closest('[data-save-plan-price]');
  if (!button || !currentUser || !supabase) return;
  const pricingActorId = currentUser.id;
  const row = button.closest('[data-owner-plan]');
  const input = row?.querySelector('[data-owner-price]');
  const feedback = $('#ownerPricingMessage');
  const planId = row?.dataset.ownerPlan;
  const raw = input?.value.trim();
  const price = raw === '' ? null : Number(raw);
  if (!planId || price === null || !Number.isFinite(price) || price < 0) {
    if (feedback) feedback.textContent = 'Enter a valid USD plan price (zero or greater).';
    return;
  }
  button.disabled = true;
  if (feedback) feedback.textContent = 'Saving the new price securely…';
  try {
    const { data, error } = await supabase.from('subscription_plans')
      .update({ price_usd: price, billing_interval: ({ business: 'yearly', professional: 'two_years', enterprise: 'three_years' })[row.querySelector('[data-owner-price]')?.id.replace('owner-price-', '')] || 'yearly', updated_at: new Date().toISOString() })
      .eq('id', planId).select('id').maybeSingle();
    if (currentUser?.id !== pricingActorId) return;
    if (error || !data) {
      if (feedback) feedback.textContent = 'Price was not changed: ' + (error?.message || 'The owner permission or database migration is not active.');
      return;
    }
    if (feedback) feedback.textContent = 'Price updated successfully.';
    await loadPricingPlans();
  } catch {
    if (currentUser?.id !== pricingActorId) return;
    if (feedback) feedback.textContent = 'Connection interrupted. The subscription price was not confirmed as saved. Please try again.';
  } finally {
    button.disabled = false;
  }
});

function safeHttpUrl(value) {
  try {
    const url = new URL(String(value || ''));
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return '';
    return url.href;
  } catch { return ''; }
}
let activeInquiryCompanyId = null;
const inquiryDialog = $('#tradeInquiryDialog');
const inquiryForm = $('#tradeInquiryForm');
$('#tradeInquiryCancel')?.addEventListener('click', () => { if (inquiryDialog) inquiryDialog.style.display = 'none'; });
inquiryDialog?.addEventListener('click', event => { if (event.target === inquiryDialog) inquiryDialog.style.display = 'none'; });
window.addEventListener('kaveso-open-inquiry', async event => {
  const companyId = String(event.detail?.companyId || '');
  if (!companyId || !supabase) { say('Connect the KAVESO database before sending requests.'); return; }
  if (!currentUser) { say('Sign in to send a business inquiry.'); openAuth(); return; }
  const inquiryUserId = currentUser.id;
  try {
    const { data: company, error } = await supabase.from('companies')
      .select('id,name,verification_status').eq('id', companyId).eq('verification_status', 'verified').maybeSingle();
    if (currentUser?.id !== inquiryUserId) return;
    if (error || !company) { say('This company is not currently available as a verified KAVESO member.'); return; }
    const { data: ownCompany, error: ownError } = await supabase.from('companies')
      .select('id').eq('id', companyId).eq('owner_id', inquiryUserId).maybeSingle();
    if (currentUser?.id !== inquiryUserId) return;
    if (ownError) { say('Could not validate the recipient company: ' + ownError.message); return; }
    if (ownCompany) { say('You cannot send a business inquiry to your own company.'); return; }
    activeInquiryCompanyId = company.id;
    $('#tradeInquiryCompanyName').textContent = 'To: ' + company.name;
    $('#tradeInquiryFeedback').textContent = '';
    inquiryForm?.reset();
    if (inquiryDialog) inquiryDialog.style.display = 'flex';
  } catch {
    if (currentUser?.id !== inquiryUserId) return;
    say('Connection interrupted. The company could not be validated for a business inquiry. Please try again.');
  }
});
inquiryForm?.addEventListener('submit', async event => {
  event.preventDefault();
  if (!currentUser || !activeInquiryCompanyId || !supabase) { say('Sign in and select a verified company first.'); return; }
  const senderUserId = currentUser.id;
  const submit = $('#tradeInquirySubmit');
  const feedback = $('#tradeInquiryFeedback');
  const subject = $('#tradeInquirySubject').value.trim();
  const inquiryMessage = $('#tradeInquiryMessage').value.trim();
  if (!subject || !inquiryMessage) { feedback.textContent = 'Enter both a subject and a message.'; return; }
  submit.disabled = true;
  feedback.textContent = 'Sending your business request…';
  try {
    if (currentUser?.id !== senderUserId) { feedback.textContent = 'Your account changed. Sign in again before sending this request.'; return; }
    const { data, error } = await supabase.from('trade_inquiries').insert({
      sender_id: senderUserId, company_id: activeInquiryCompanyId,
      subject, message: inquiryMessage, status: 'new'
    }).select('id').single();
    if (currentUser?.id !== senderUserId) return;
    if (error) { feedback.textContent = 'Could not send the request: ' + error.message; return; }
    if (!data?.id) { feedback.textContent = 'The database did not confirm the request. Please try again.'; return; }
    feedback.textContent = 'Your request was sent successfully.';
    activeInquiryCompanyId = null;
    await loadTradeInquiries();
    setTimeout(() => { if (inquiryDialog) inquiryDialog.style.display = 'none'; }, 1000);
  } catch {
    if (currentUser?.id !== senderUserId) return;
    feedback.textContent = 'Connection interrupted. The request was not confirmed as sent. Please check your requests before retrying.';
  } finally {
    submit.disabled = false;
  }
});

$('#promotionRequestForm')?.addEventListener('submit', async event => {
  event.preventDefault();
  if (!currentUser) { openAuth(); say('Sign in to request a commercial service.'); return; }
  const promotionSubmitUserId = currentUser.id;
  if (!supabase) { $('#promotionFeedback').textContent = 'The service request database is not connected.'; return; }
  const button = $('#promotionSubmit'), feedback = $('#promotionFeedback');
  const campaignMarket = $('#promotionTargetMarket')?.value.trim() || '';
  const campaignGoal = $('#promotionCampaignGoal')?.value || '';
  const briefParts = [
    $('#promotionDetails').value.trim(),
    campaignMarket ? 'Target market: ' + campaignMarket : '',
    campaignGoal ? 'Campaign goal: ' + campaignGoal : ''
  ].filter(Boolean);
  const payload = {
    user_id: promotionSubmitUserId,
    service_code: $('#promotionService').value,
    company_name: $('#promotionCompany').value.trim(),
    details: briefParts.join('\n\n')
  };
  if (payload.company_name.length < 2 || payload.details.length < 5) { feedback.textContent = 'Please provide a company name and service details.'; return; }
  button.disabled = true; feedback.textContent = 'Sending your request…';
  try {
    if (currentUser?.id !== promotionSubmitUserId) { feedback.textContent = 'Your account changed. Sign in again before submitting this request.'; return; }
    const { data, error } = await supabase.from('promotion_requests').insert(payload).select('id').single();
    if (currentUser?.id !== promotionSubmitUserId) return;
    if (error || !data?.id) { feedback.textContent = 'Could not submit request: ' + (error?.message || 'No saved request was confirmed. Apply the database migration first.'); return; }
    feedback.textContent = 'Request received. KAVESO will review it and provide a quote. No payment has been taken.';
    $('#promotionDetails').value = '';
    await loadPromotionDashboard();
  } catch {
    if (currentUser?.id !== promotionSubmitUserId) return;
    feedback.textContent = 'Connection interrupted. The service request was not confirmed as received. Check your requests before submitting again.';
  } finally {
    button.disabled = false;
  }
});
$('#ownerPromotionFilter')?.addEventListener('change', () => { ownerPromotionPage = 0; renderOwnerPromotionRequests(); });
$('#ownerPromotionSearch')?.addEventListener('input', () => { ownerPromotionPage = 0; renderOwnerPromotionRequests(); });
$('#ownerPromotionPager')?.addEventListener('click', event => {
  const action = event.target.closest('[data-promotion-page]')?.dataset.promotionPage;
  if (!action) return;
  ownerPromotionPage = Math.max(0, ownerPromotionPage + (action === 'next' ? 1 : -1));
  renderOwnerPromotionRequests();
});
$('#ownerPromotionRequests')?.addEventListener('click', async event => {
  const button = event.target.closest('[data-save-promotion]');
  if (!button || !currentUser || !supabase) return;
  const promotionActorId = currentUser.id;
  const card = button.closest('[data-promotion-id]');
  const id = card?.dataset.promotionId;
  const quoteRaw = card?.querySelector('[data-quote]')?.value.trim();
  const quote = quoteRaw === '' ? null : Number(quoteRaw);
  if (!id || (quote !== null && (!Number.isFinite(quote) || quote < 0))) { say('Enter a valid non-negative USD quote.'); return; }
  button.disabled = true;
  try {
    const { data, error } = await supabase.from('promotion_requests').update({
      quoted_amount_usd: quote,
      request_status: card.querySelector('[data-request-status]').value,
      payment_status: card.querySelector('[data-payment-status]').value,
      updated_at: new Date().toISOString()
    }).eq('id', id).select('id').maybeSingle();
    if (currentUser?.id !== promotionActorId) return;
    if (error || !data) { say('Could not update request: ' + (error?.message || 'Owner permission or migration is missing.')); return; }
    say('Commercial request updated.');
    await loadPromotionDashboard();
  } catch {
    if (currentUser?.id !== promotionActorId) return;
    say('Connection interrupted. The promotion request update was not confirmed. Refresh the dashboard before retrying.');
  } finally {
    button.disabled = false;
  }
});

let editingCompanyId = null;
function openCompanyDialog(company = null) {
  if (!companyForm || !companyDialog) return;
  editingCompanyId = company?.id || null;
  $('#companyDialogTitle').textContent = editingCompanyId ? 'Edit company profile' : 'Create company profile';
  $('#companySubmit').textContent = editingCompanyId ? 'Save changes' : 'Publish company profile';
  $('#companyName').value = company?.name || '';
  $('#companyIndustry').value = company?.industry || '';
  $('#companyCountry').value = company?.country || '';
  $('#companyCity').value = company?.city || '';
  $('#companyWebsite').value = company?.website || '';
  $('#companyEmail').value = company?.contact_email || '';
  $('#companyDescription').value = company?.description || '';
  $('#companyMessage').textContent = '';
  companyDialog.style.display = 'flex';
}
function renderMyCompanies(rows, errorText = '') {
  const target = $('#myCompanyProfiles');
  if (!target) return;
  if (errorText) {
    target.innerHTML = '<p class="my-company-empty">' + safe(errorText) + '</p>';
    return;
  }
  if (!rows?.length) {
    target.innerHTML = '<p class="my-company-empty">No company profile yet. Select “Add company profile” to introduce your business.</p>';
    return;
  }
  target.innerHTML = rows.map(company => {
    const status = String(company.verification_status || 'pending').toLowerCase();
    const label = status === 'verified' ? 'Verified' : status === 'rejected' ? 'Needs changes' : 'Under review';
    const website = safeHttpUrl(company.website);
    const location = [company.city, company.country].filter(Boolean).map(safe).join(', ');
    const description = company.description ? '<p class="my-company-description">' + safe(company.description) + '</p>' : '';
    const email = company.contact_email ? '<p class="my-company-email">' + safe(company.contact_email) + '</p>' : '';
    const fields = [
      ['Company name', company.name],
      ['Industry', company.industry],
      ['Country', company.country],
      ['Description', company.description],
      ['Website', website],
      ['Business email', company.contact_email]
    ];
    const completed = fields.filter(([, value]) => String(value || '').trim()).length;
    const percent = Math.round(completed / fields.length * 100);
    const missing = fields.filter(([, value]) => !String(value || '').trim()).map(([name]) => name);
    const guidance = missing.length
      ? '<p class="my-company-completion-note">Still needed: ' + safe(missing.join(', ')) + '</p>'
      : '<p class="my-company-completion-note">Your basic company information is complete.</p>';
    const progress = '<div class="my-company-progress" role="progressbar" aria-label="Company profile completeness" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + percent + '" style="height:7px;background:#e8eaf5;border-radius:99px;overflow:hidden;margin:12px 0 6px"><span style="display:block;width:' + percent + '%;height:100%;background:linear-gradient(90deg,#8174ff,#48d8ef);border-radius:99px"></span></div>';
    return '<article class="my-company-item" data-company-id="' + safe(company.id) + '"><div class="my-company-top"><strong>' + safe(company.name) + '</strong><span class="my-company-status ' + safe(status) + '">' + label + '</span></div><p>' + safe(company.industry || 'Business') + (location ? ' · ' + location : '') + '</p><div class="my-company-completion"><strong>Profile completeness: ' + percent + '%</strong>' + progress + guidance + '</div>' + description + email + (website ? '<a href="' + safe(website) + '" target="_blank" rel="noopener noreferrer">Visit website ↗</a>' : '') + '<div class="my-company-actions"><button type="button" data-company-action="edit">Edit profile</button><button type="button" class="delete" data-company-action="delete">Delete</button></div></article>';
  }).join('');
}
async function loadMyCompanies() {
  const target = $('#myCompanyProfiles');
  if (!target || !supabase || !currentUser) return;
  const ownerUserId = currentUser.id;
  target.innerHTML = '<p class="my-company-empty">Loading your company profiles…</p>';
  try {
    const { data, error } = await supabase.from('companies')
      .select('id,name,description,industry,country,city,website,contact_email,verification_status,created_at')
      .eq('owner_id', ownerUserId)
      .order('created_at', { ascending: false });
    if (currentUser?.id !== ownerUserId) return;
    if (error) {
      renderMyCompanies([], 'Could not load your company profiles: ' + error.message);
      return;
    }
    renderMyCompanies(data || []);
  } catch {
    if (currentUser?.id !== ownerUserId) return;
    renderMyCompanies([], 'Connection interrupted. Your company profiles could not be loaded. Please try again.');
  }
}


let editingProductId = null;
const productDialog = $('#productDialog');
const productForm = $('#productForm');
function openProductDialog(product = null, companies = []) {
  if (!productDialog || !productForm) return;
  editingProductId = product?.id || null;
  const select = $('#productCompany');
  select.innerHTML = companies.map(company =>
    '<option value="' + safe(company.id) + '">' + safe(company.name) + '</option>'
  ).join('');
  if (product?.company_id) select.value = product.company_id;
  $('#productDialogTitle').textContent = editingProductId ? 'Edit product' : 'Add a product';
  $('#productSubmit').textContent = editingProductId ? 'Save changes' : 'Add product';
  $('#productName').value = product?.name || '';
  $('#productCategory').value = product?.category || '';
  $('#productDescription').value = product?.description || '';
  $('#productPrice').value = product?.price ?? '';
  $('#productCurrency').value = product?.currency || 'USD';
  $('#productMessage').textContent = '';
  productDialog.style.display = 'flex';
}
let myProductRows = [];
let myProductCompanyNames = {};
function renderMyProducts() {
  const target = $('#myProductsList');
  if (!target) return;
  const query = ($('#myProductsSearch')?.value || '').trim().toLowerCase();
  const category = $('#myProductsCategory')?.value || 'all';
  const filtered = myProductRows.filter(product => {
    const haystack = [product.name, product.category, product.description, myProductCompanyNames[product.company_id]].join(' ').toLowerCase();
    return (!query || haystack.includes(query)) && (category === 'all' || (product.category || 'Uncategorized') === category);
  });
  const summary = $('#myProductsSummary');
  if (summary) summary.textContent = 'Showing ' + filtered.length + ' of ' + myProductRows.length + ' products and services';
  if (!myProductRows.length) {
    target.innerHTML = '<p class="my-company-empty">No products yet. Add your first product or service.</p>';
    return;
  }
  if (!filtered.length) {
    target.innerHTML = '<p class="my-company-empty">No products match these filters. Try another search or category.</p>';
    return;
  }
  target.innerHTML = filtered.map(product => {
    const price = product.price === null || product.price === undefined || product.price === ''
      ? 'Price on request'
      : safe(formatMoney(product.price, product.currency || 'USD'));
    return '<article class="my-company-item" data-product-id="' + safe(product.id) + '"><div class="my-company-top"><strong>' + safe(product.name) + '</strong><span class="my-company-status">' + safe(product.category || 'Uncategorized') + '</span></div><p>' + safe(myProductCompanyNames[product.company_id] || 'Your company') + ' · ' + price + '</p>' + (product.description ? '<p class="my-company-description">' + safe(product.description) + '</p>' : '') + '<div class="my-company-actions"><button type="button" data-product-action="edit">Edit product</button><button type="button" class="delete" data-product-action="delete">Delete</button></div></article>';
  }).join('');
}
async function loadMyProducts() {
  const target = $('#myProductsList');
  const addButton = $('#addProductBtn');
  if (!target || !supabase || !currentUser) return;
  const ownerUserId = currentUser.id;
  target.innerHTML = '<p class="my-company-empty">Loading your products…</p>';
  try {
    const { data: companies, error: companyError } = await supabase.from('companies')
      .select('id,name').eq('owner_id', ownerUserId).order('name');
    if (currentUser?.id !== ownerUserId) return;
    if (companyError) {
      target.innerHTML = '<p class="my-company-empty">Could not load your companies: ' + safe(companyError.message) + '</p>';
      if (addButton) addButton.disabled = true;
      return;
    }
    const owned = companies || [];
    if (addButton) addButton.disabled = !owned.length;
    if (!owned.length) {
      myProductRows = [];
      myProductCompanyNames = {};
      target.innerHTML = '<p class="my-company-empty">Create a company profile first, then you can add products.</p>';
      const summary = $('#myProductsSummary');
      if (summary) summary.textContent = 'No company profiles yet';
      return;
    }
    const ids = owned.map(company => company.id);
    myProductCompanyNames = Object.fromEntries(owned.map(company => [company.id, company.name]));
    const { data: products, error } = await supabase.from('products')
      .select('id,company_id,name,description,category,price,currency,created_at')
      .in('company_id', ids).order('created_at', { ascending: false }).limit(200);
    if (currentUser?.id !== ownerUserId) return;
    if (error) {
      target.innerHTML = '<p class="my-company-empty">Could not load products: ' + safe(error.message) + '</p>';
      return;
    }
    myProductRows = products || [];
    const categories = [...new Set(myProductRows.map(product => product.category || 'Uncategorized'))].sort();
    const categorySelect = $('#myProductsCategory');
    if (categorySelect) {
      const selected = categorySelect.value || 'all';
      categorySelect.innerHTML = '<option value="all">All categories</option>' + categories.map(value => '<option value="' + safe(value) + '">' + safe(value) + '</option>').join('');
      categorySelect.value = categories.includes(selected) ? selected : 'all';
    }
    renderMyProducts();
  } catch {
    if (currentUser?.id !== ownerUserId) return;
    if (addButton) addButton.disabled = true;
    target.innerHTML = '<p class="my-company-empty">Connection interrupted. Your products could not be loaded. Please try again.</p>';
  }
}

function renderInquiryList(target, rows, emptyText, companyNames = {}) {
  if (!target) return;
  if (!rows?.length) {
    target.innerHTML = '<p class="my-company-empty">' + safe(emptyText) + '</p>';
    return;
  }
  target.innerHTML = rows.map(item => {
    const company = companyNames[item.company_id] || 'KAVESO company';
    const status = String(item.status || 'new').replace(/_/g, ' ');
    const date = item.created_at ? formatDate(item.created_at) : '';
    const actions = item.received && item.status !== 'closed'
      ? '<div class="inquiry-actions">' + (item.status === 'new' ? '<button type="button" data-inquiry-action="in_progress" data-inquiry-id="' + safe(item.id) + '">Mark in progress</button>' : '') + '<button type="button" data-inquiry-action="closed" data-inquiry-id="' + safe(item.id) + '">Close request</button></div>'
      : '';
    return '<article class="inquiry-item"><div class="inquiry-item-head"><strong>' + safe(item.subject) + '</strong><span>' + safe(status) + '</span></div><p class="inquiry-company">' + safe(company) + (date ? ' · ' + safe(date) : '') + '</p><p class="inquiry-message">' + safe(item.message) + '</p>' + actions + '</article>';
  }).join('');
}
$('#receivedTradeInquiries')?.addEventListener('click', async event => {
  const button = event.target.closest('[data-inquiry-action][data-inquiry-id]');
  if (!button || !currentUser || !supabase) return;
  const nextStatus = button.dataset.inquiryAction;
  if (!['in_progress', 'closed'].includes(nextStatus)) return;
  button.disabled = true;
  try {
    const { data, error } = await supabase.from('trade_inquiries')
      .update({ status: nextStatus }).eq('id', button.dataset.inquiryId)
      .select('id').maybeSingle();
    if (error) {
      say('Could not update this request: ' + error.message);
      return;
    }
    if (!data) {
      say('This request could not be updated. Check that your company owns it and the database migration is applied.');
      return;
    }
    say(nextStatus === 'closed' ? 'Request marked as closed.' : 'Request marked as in progress.');
    await loadTradeInquiries();
  } catch {
    say('Connection interrupted. The business request status was not confirmed as updated. Refresh the requests list before retrying.');
  } finally {
    button.disabled = false;
  }
});
async function loadTradeInquiries() {
  const sentTarget = $('#sentTradeInquiries');
  const receivedTarget = $('#receivedTradeInquiries');
  if (!supabase || !currentUser || (!sentTarget && !receivedTarget)) return;
  const inquiryUserId = currentUser.id;
  if (sentTarget) sentTarget.innerHTML = '<p class="my-company-empty">Loading sent requests…</p>';
  if (receivedTarget) receivedTarget.innerHTML = '<p class="my-company-empty">Loading received requests…</p>';
  try {
    const [sentResult, ownedResult] = await Promise.all([
      supabase.from('trade_inquiries')
        .select('id,company_id,subject,message,status,created_at')
        .eq('sender_id', inquiryUserId).order('created_at', { ascending: false }).limit(100),
      supabase.from('companies').select('id,name').eq('owner_id', inquiryUserId)
    ]);
    if (currentUser?.id !== inquiryUserId) return;
    if (sentResult.error) {
      if (sentTarget) sentTarget.innerHTML = '<p class="my-company-empty">Could not load sent requests: ' + safe(sentResult.error.message) + '</p>';
    }
    if (ownedResult.error) {
      if (receivedTarget) receivedTarget.innerHTML = '<p class="my-company-empty">Could not identify your company profiles: ' + safe(ownedResult.error.message) + '</p>';
      return;
    }
    const owned = ownedResult.data || [];
    const ownedIds = owned.map(company => company.id);
    const ownedNames = Object.fromEntries(owned.map(company => [company.id, company.name]));
    const sentRows = sentResult.data || [];
    const externalIds = [...new Set(sentRows.map(row => row.company_id).filter(Boolean))].filter(id => !ownedNames[id]);
    const sentCompanyNames = { ...ownedNames };
    if (externalIds.length) {
      const { data: recipientCompanies, error: recipientError } = await supabase.from('companies')
        .select('id,name').in('id', externalIds);
      if (currentUser?.id !== inquiryUserId) return;
      if (!recipientError) (recipientCompanies || []).forEach(company => { sentCompanyNames[company.id] = company.name; });
    }
    if (currentUser?.id !== inquiryUserId) return;
    if (!sentResult.error) renderInquiryList(sentTarget, sentRows, 'You have not sent any business requests yet.', sentCompanyNames);
    if (!ownedIds.length) {
      if (receivedTarget) renderInquiryList(receivedTarget, [], 'Add a KAVESO company profile to receive business requests.');
      return;
    }
    const { data: receivedRows, error: receivedError } = await supabase.from('trade_inquiries')
      .select('id,company_id,subject,message,status,created_at')
      .in('company_id', ownedIds).order('created_at', { ascending: false }).limit(100);
    if (currentUser?.id !== inquiryUserId) return;
    if (receivedError) {
      if (receivedTarget) receivedTarget.innerHTML = '<p class="my-company-empty">Could not load received requests: ' + safe(receivedError.message) + '</p>';
      return;
    }
    renderInquiryList(receivedTarget, (receivedRows || []).map(row => ({ ...row, received: true })), 'No business requests have been received yet.', ownedNames);
  } catch {
    if (currentUser?.id !== inquiryUserId) return;
    const unavailable = '<p class="my-company-empty">Connection interrupted. Your business requests could not be loaded. Please try again.</p>';
    if (sentTarget) sentTarget.innerHTML = unavailable;
    if (receivedTarget) receivedTarget.innerHTML = unavailable;
  }
}
let liveCompanies = [];
let publicCompanies = PUBLIC_COMPANIES;
function renderDirectory() {
  // Directory rendering is handled by the exact-name selection UI in index.html.
  // Keep this function as a no-op so asynchronous backend refreshes cannot clear selected results.
}
async function loadCompanies() {
  if (!supabase) { renderDirectory(); return; }
  try {
    const { data: members, error: memberError } = await supabase.from('companies')
      .select('id,name,description,industry,country,city,website,verification_status')
      .order('created_at', { ascending: false }).limit(100);
    if (memberError) console.warn('KAVESO member directory:', memberError.message);
    liveCompanies = members || [];

    // Optional database-backed public directory. If the migration has not been run yet,
    // the bundled starter directory remains available and search still works.
    const { data: directoryRows, error: directoryError } = await supabase.from('public_directory')
      .select('id,name,description,industry,country,city,website,source_url,tags')
      .eq('is_active', true).order('name').limit(1000);
    if (!directoryError && directoryRows?.length) {
      // Merge database listings with the bundled starter directory so curated
      // shipping and international-trade entries remain searchable too.
      const byName = new Map(PUBLIC_COMPANIES.map(company => [company.name.toLocaleLowerCase(), company]));
      directoryRows.forEach(row => {
        const key = String(row.name || '').toLocaleLowerCase();
        if (key) byName.set(key, { ...byName.get(key), ...row, website: row.website || row.source_url || byName.get(key)?.website });
      });
      publicCompanies = [...byName.values()];
    } else {
      publicCompanies = PUBLIC_COMPANIES;
      if (directoryError) console.info('Using bundled public directory until public_directory migration is installed.');
    }
    const verifiedCompanies = liveCompanies.filter(company =>
      ['verified', 'approved', 'active', 'published'].includes(String(company.verification_status || '').toLowerCase())
    );
    window.dispatchEvent(new CustomEvent('kaveso-directory-updated', {
      detail: { publicCompanies, verifiedCompanies }
    }));
    renderDirectory();
  } catch {
    liveCompanies = [];
    publicCompanies = PUBLIC_COMPANIES;
    window.dispatchEvent(new CustomEvent('kaveso-directory-updated', {
      detail: { publicCompanies, verifiedCompanies: [] }
    }));
    renderDirectory();
    say('Connection interrupted. Showing the available public directory; live company listings could not be refreshed.');
  }
}
// Render the bundled public directory immediately; do not wait for Supabase auth/network.
renderDirectory();

// Accept only a session returned by the same-origin server-side Pi identity verifier.
window.addEventListener('kaveso-pi-session', async (event) => {
  const session = event.detail || {};
  const fail = (message) => {
    const detail = { ok: false, message };
    say(message);
    window.dispatchEvent(new CustomEvent('kaveso-pi-session-result', { detail }));
  };
  if (!configured) {
    fail('KAVESO account services are not configured. Check the public Supabase URL and anon key in the Vercel Production build.');
    return;
  }
  if (!session.access_token || !session.refresh_token) {
    fail('Pi sign-in did not return a complete KAVESO session.');
    return;
  }
  try {
    const { data, error } = await supabase.auth.setSession({
      access_token: session.access_token,
      refresh_token: session.refresh_token
    });
    if (error || !data.session) throw error || new Error('No session returned');
    closeAuth();
    window.dispatchEvent(new CustomEvent('kaveso-pi-session-result', {
      detail: { ok: true, username: session.username || '' }
    }));
  } catch (error) {
    console.error('KAVESO could not activate the verified Pi session:', error?.message || error);
    fail('Pi identity was verified, but KAVESO could not activate your account session. Please retry.');
  }
});

if (!configured) {
  renderDirectory();
  say('Backend not connected yet. Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in Vercel to activate accounts and company profiles.');
  accountBtn?.addEventListener('click', () => say('Connect the Supabase project before account registration can work.'));
  $('#addCompanyBtn')?.addEventListener('click', openAuth);
} else {
  // Process email/recovery callback parameters before reading the initial session.
  // This prevents a recovery-link exchange racing the first getSession() call.
  (async () => {
    try {
      await readAuthReturn();
    } catch {
      openAuth();
      setAuthMode('signin');
      say('We could not process this authentication link. Request a new link and try again.');
    }
    try {
      const { data, error } = await supabase.auth.getSession();
      if (error) throw error;
      showSession(data.session?.user);
      loadCompanies();
    } catch {
      // A temporary network/storage failure must not become an unhandled rejection.
      // Keep the public directory available and let the visitor retry authentication.
      openAuth();
      setAuthMode('signin');
      say('We could not restore your sign-in session. Check your connection and try signing in again.');
      loadCompanies();
    }
  })();
  supabase.auth.onAuthStateChange((event, session) => {
    showSession(session?.user);
    if (event === 'PASSWORD_RECOVERY' || (recoveryRequested && session)) {
      showPasswordRecovery();
    } else if (event === 'SIGNED_IN' && session?.user?.email_confirmed_at && !recoveryRequested) {
      say('Your email is confirmed. You are signed in successfully.');
    }
  });

  $('#showSignUp')?.addEventListener('click', () => { setAuthMode('signup'); say(''); });
  $('#forgotPasswordBtn')?.addEventListener('click', async () => {
    if (!supabase) return say('Password recovery is not configured. Please try again later.');
    const emailInput = $('#signInEmail');
    const email = (emailInput?.value || '').normalize('NFKC').replace(/[\u200B-\u200D\uFEFF]/g, '').trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      say('Enter your valid account email above first.');
      emailInput?.focus();
      return;
    }
    const button = $('#forgotPasswordBtn');
    if (button) button.disabled = true;
    try {
      say('Sending a secure password-reset link…');
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin + '/?auth=recovery'
      });
      say(error
        ? 'Could not send the reset email: ' + error.message
        : 'If an account exists for this address, a password-reset link has been sent. Check your inbox and spam folder.');
    } catch {
      say('Connection interrupted. The password-reset email request was not confirmed. Wait before retrying.');
    } finally {
      if (button) button.disabled = false;
    }
  });
  $('#passwordResetForm')?.addEventListener('submit', async event => {
    event.preventDefault();
    if (!supabase) return say('Password recovery is not configured. Please try again later.');
    const password = $('#newResetPassword')?.value || '';
    const confirm = $('#confirmResetPassword')?.value || '';
    if (password.length < 8) return say('Use at least 8 characters for your new password.');
    if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) return say('Include at least one letter and one number in your new password.');
    if (password !== confirm) return say('The two passwords do not match.');
    const submit = $('#passwordResetForm button[type="submit"]');
    if (submit) submit.disabled = true;
    say('Updating your password securely…');
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) return say('Could not update password: ' + error.message);
      recoveryRequested = false;
      $('#passwordResetForm').hidden = true;
      if (signInForm) signInForm.hidden = false;
      $('#newResetPassword').value = '';
      $('#confirmResetPassword').value = '';
      let signOutError = null;
      try {
        const result = await supabase.auth.signOut();
        signOutError = result.error;
      } catch {
        signOutError = new Error('Sign-out request was interrupted');
      }
      if (signOutError) say('Your password was changed successfully, but sign-out could not be confirmed. Close this session and sign in again.');
      else {
        showSession(null);
        openAuth();
        say('Your password has been changed successfully. Sign in using your new password.');
      }
      if (window.history?.replaceState) window.history.replaceState({}, document.title, window.location.pathname);
    } catch {
      say('Connection interrupted. The password change was not confirmed. Try signing in with the new password before submitting another reset.');
    } finally {
      if (submit) submit.disabled = false;
    }
  });
  // Live validation feedback for the registration form.
  function paintField(input, status, state, text) {
    if (!input || !status) return;
    input.classList.toggle('field-valid', state === 'valid');
    input.classList.toggle('field-invalid', state === 'invalid');
    status.className = 'field-status' + (state ? ' ' + state : '');
    status.textContent = text;
  }
  function validateName() {
    const input = $('#signUpName'), value = input?.value.trim() || '';
    if (!value) return paintField(input, $('#nameStatus'), '', 'Enter your name (at least 2 characters).');
    const ok = value.length >= 2;
    paintField(input, $('#nameStatus'), ok ? 'valid' : 'invalid', ok ? '✓ Name looks good.' : '✕ Enter at least 2 characters.');
    return ok;
  }
  function validateEmail() {
    const input = $('#signUpEmail'), value = input?.value.trim() || '';
    if (!value) return paintField(input, $('#emailStatus'), '', 'Enter a valid email address.');
    const ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
    paintField(input, $('#emailStatus'), ok ? 'valid' : 'invalid', ok ? '✓ Email format is valid.' : '✕ Check the email address format.');
    return ok;
  }
  function validatePassword() {
    const input = $('#signUpPassword'), value = input?.value || '';
    if (!value) return paintField(input, $('#passwordStatus'), '', 'Use at least 8 characters, including at least 1 letter and 1 number.');
    const lengthOk = value.length >= 8;
    const hasLetter = /[A-Za-z]/.test(value);
    const hasNumber = /[0-9]/.test(value);
    const valid = lengthOk && hasLetter && hasNumber;
    if (!lengthOk) paintField(input, $('#passwordStatus'), 'invalid', '✕ Use at least 8 characters.');
    else if (!hasLetter || !hasNumber) paintField(input, $('#passwordStatus'), 'invalid', '✕ Include at least 1 letter and 1 number.');
    else paintField(input, $('#passwordStatus'), 'valid', '✓ Password meets the requirements.');
    return valid;
  }
  $('#signUpName')?.addEventListener('input', validateName);
  $('#signUpEmail')?.addEventListener('input', validateEmail);
  $('#signUpPassword')?.addEventListener('input', validatePassword);
  $('#toggleSignUpPassword')?.addEventListener('click', () => {
    const input = $('#signUpPassword');
    const button = $('#toggleSignUpPassword');
    if (!input || !button) return;
    const showing = input.type === 'text';
    input.type = showing ? 'password' : 'text';
    button.textContent = showing ? 'Show' : 'Hide';
    button.setAttribute('aria-label', showing ? 'Show password' : 'Hide password');
    button.setAttribute('aria-pressed', String(!showing));
  });


  $('#showSignIn')?.addEventListener('click', () => { setAuthMode('signin'); say(''); });
  $('#resendConfirmationBtn')?.addEventListener('click', async () => {
    if (!supabase) return say('Email confirmation is not configured.');
    const email = $('#signInEmail')?.value.trim();
    if (!email) return say('Enter your email address first, then choose resend confirmation.');
    const button = $('#resendConfirmationBtn');
    if (button) button.disabled = true;
    try {
      say('Sending a new confirmation email…');
      const { error } = await supabase.auth.resend({ type: 'signup', email, options: { emailRedirectTo: window.location.origin + '/?auth=confirmed' } });
      say(error ? 'Could not resend confirmation: ' + error.message : 'A new confirmation email has been sent. Open the latest message and use its confirmation link.');
    } catch {
      say('Connection interrupted. The confirmation email request was not confirmed. Wait before retrying.');
    } finally {
      if (button) button.disabled = false;
    }
  });

  ['signInEmail','signInPassword'].forEach(id => document.getElementById(id)?.addEventListener('input', clearSignInFieldErrors));
  signInForm?.addEventListener('submit', async e => {
    e.preventDefault();
    if (!supabase) return say('Authentication is not configured. Please try again later.');
    const emailInput = $('#signInEmail');
    const passwordInput = $('#signInPassword');
    const email = (emailInput?.value || '').normalize('NFKC').replace(/[\u200B-\u200D\uFEFF]/g, '').trim().toLowerCase();
    if (emailInput) emailInput.value = email;
    const password = passwordInput?.value || '';
    if (!email) { say('Email is missing. Enter your email address.'); emailInput?.focus(); return; }
    clearSignInFieldErrors();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      markSignInField(emailInput, '✕ Invalid email format. Example: name@gmail.com');
      say('Email address format is invalid. The email field is highlighted in red.');
      emailInput?.focus();
      return;
    }
    if (!password) {
      markSignInField(passwordInput, '✕ Password is required.');
      say('Password is missing. The password field is highlighted in red.');
      passwordInput?.focus();
      return;
    }
    const submit = signInForm.querySelector('button[type="submit"]');
    if (submit) submit.disabled = true;
    try {
      say('Checking your sign-in details…');
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        const code = String(error.code || '').toLowerCase();
        const message = String(error.message || '').toLowerCase();
        if (code === 'invalid_credentials' || message.includes('invalid login credentials')) {
          markSignInField(emailInput, '✕ Email or password may be incorrect.');
          markSignInField(passwordInput, '✕ Email or password may be incorrect.');
          return say('Sign-in failed. Supabase does not reveal which credential is wrong, so both fields are highlighted. Check the email and password.');
        }
        if (code === 'email_not_confirmed' || message.includes('email not confirmed')) return say('Your email address is not confirmed yet. Open the confirmation link sent to your inbox, then sign in again.');
        if (message.includes('too many requests') || message.includes('rate limit')) return say('Too many attempts. Please wait a while before trying again.');
        if (message.includes('fetch') || message.includes('network') || message.includes('timeout')) return say('Connection problem. Check your internet connection and try again.');
        return say('Sign-in could not be completed: ' + error.message);
      }
      showSession(data.user);
      say('Welcome back. You are signed in.');
      closeAuth();
    } catch {
      say('Connection interrupted. Sign-in was not completed. Check your connection and try again.');
    } finally {
      if (submit) submit.disabled = false;
    }
  });

  signUpForm?.addEventListener('submit', async e => {
    e.preventDefault();
    if (!supabase) return say('Account registration is not configured. Please try again later.');
    const email = $('#signUpEmail').value.trim();
    const password = $('#signUpPassword').value;
    const fullName = $('#signUpName').value.trim();
    const accountType = $('#signUpType').value;
    if (!validateName() || !validateEmail() || !validatePassword()) return say('Please correct the highlighted fields before creating your account.');
    const submit = signUpForm.querySelector('button[type="submit"]');
    if (submit) submit.disabled = true;
    try {
      say('Creating your account…');
      const { data, error } = await supabase.auth.signUp({
        email, password, options: { data: { full_name: fullName, account_type: accountType }, emailRedirectTo: window.location.origin + '/?auth=confirmed' }
      });
      if (error) return say(error.message);
      if (data.user && data.session) {
        showSession(data.user);
        say('Account created successfully.');
        closeAuth();
      } else {
        setAuthMode('signin');
        $('#signInEmail').value = email;
        say('Account created. Check your email and confirm your address, then sign in here.');
      }
    } catch {
      say('Connection interrupted. Account creation was not confirmed. Check your email before retrying to avoid creating a duplicate account.');
    } finally {
      if (submit) submit.disabled = false;
    }
  });

  signOutBtn?.addEventListener('click', async () => {
    if (!supabase) return say('Authentication is not configured.');
    signOutBtn.disabled = true;
    try {
      const { error } = await supabase.auth.signOut();
      say(error ? error.message : 'You have signed out.');
      if (!error) { showSession(null); setAuthMode('signin'); if (signInForm) signInForm.reset(); if (signUpForm) signUpForm.reset(); }
    } catch {
      say('Connection interrupted. Sign-out could not be confirmed. Check your session before retrying.');
    } finally {
      signOutBtn.disabled = false;
    }
  });

  $('#dashboardAddCompany')?.addEventListener('click', () => {
    if (!currentUser) { openAuth(); return; }
    openCompanyDialog();
  });
  $('#addCompanyBtn')?.addEventListener('click', () => {
    if (!currentUser) { openAuth(); say('Sign in or create an account before publishing a company profile.'); return; }
    openCompanyDialog();
  });

  $('#myProductsSearch')?.addEventListener('input', renderMyProducts);
  $('#myProductsCategory')?.addEventListener('change', renderMyProducts);
  $('#addProductBtn')?.addEventListener('click', async () => {
    if (!currentUser) { openAuth(); return; }
    if (!supabase) return say('Product management is not configured.');
    const button = $('#addProductBtn');
    if (button) button.disabled = true;
    try {
      const { data: companies, error } = await supabase.from('companies')
        .select('id,name').eq('owner_id', currentUser.id).order('name');
      if (error) { say('Could not load your companies: ' + error.message); return; }
      if (!companies?.length) { say('Create a company profile before adding products.'); return; }
      openProductDialog(null, companies);
    } catch {
      say('Connection interrupted. Your company profiles could not be checked, so product creation is unavailable right now.');
    } finally {
      if (button) button.disabled = false;
    }
  });
  $('#productCancel')?.addEventListener('click', () => {
    if (productDialog) productDialog.style.display = 'none';
    editingProductId = null;
    productForm?.reset();
  });
  productDialog?.addEventListener('click', event => {
    if (event.target === productDialog) {
      productDialog.style.display = 'none';
      editingProductId = null;
      productForm?.reset();
    }
  });
  $('#myProductsList')?.addEventListener('click', async event => {
    const button = event.target.closest('[data-product-action]');
    if (!button || !currentUser || !supabase) return;
    const productActionUserId = currentUser.id;
    const card = button.closest('[data-product-id]');
    const productId = card?.dataset.productId;
    if (!productId) return;
    if (button.dataset.productAction === 'delete' && !window.confirm('Delete this product? This action cannot be undone.')) return;
    button.disabled = true;
    try {
      const { data: companies, error: companyError } = await supabase.from('companies')
        .select('id,name').eq('owner_id', productActionUserId);
      if (currentUser?.id !== productActionUserId) return;
      if (companyError || !companies?.length) {
        say('Could not verify your company profiles. ' + (companyError?.message || ''));
        return;
      }
      const companyIds = companies.map(company => company.id);
      if (button.dataset.productAction === 'edit') {
        const { data, error } = await supabase.from('products')
          .select('id,company_id,name,description,category,price,currency')
          .eq('id', productId).in('company_id', companyIds).single();
        if (currentUser?.id !== productActionUserId) return;
        if (error || !data) {
          say('Could not open this product: ' + (error?.message || 'Product not found.'));
          return;
        }
        openProductDialog(data, companies);
      } else if (button.dataset.productAction === 'delete') {
        const { data, error } = await supabase.from('products').delete()
          .eq('id', productId).in('company_id', companyIds).select('id').maybeSingle();
        if (currentUser?.id !== productActionUserId) return;
        if (error || !data) {
          say('Could not confirm product deletion: ' + (error?.message || 'Product not found or access denied.'));
          return;
        }
        await loadMyProducts();
        say('Product deleted.');
      }
    } catch {
      if (currentUser?.id !== productActionUserId) return;
      say('Connection interrupted. The product action was not confirmed. Refresh your product list before retrying.');
    } finally {
      button.disabled = false;
    }
  });
  productForm?.addEventListener('submit', async event => {
    event.preventDefault();
    if (!currentUser || !supabase) { openAuth(); return; }
    const productUserId = currentUser.id;
    const submit = $('#productSubmit');
    const feedback = $('#productMessage');
    const companyId = $('#productCompany').value;
    const rawPrice = $('#productPrice').value.trim();
    const price = rawPrice === '' ? null : Number(rawPrice);
    if (price !== null && (!Number.isFinite(price) || price < 0)) {
      feedback.textContent = 'Enter a valid non-negative price, or leave it blank.';
      return;
    }
    const payload = {
      company_id: companyId,
      name: $('#productName').value.trim(),
      category: $('#productCategory').value.trim() || null,
      description: $('#productDescription').value.trim() || null,
      price,
      currency: price === null ? null : $('#productCurrency').value
    };
    submit.disabled = true;
    feedback.textContent = editingProductId ? 'Saving product changes…' : 'Adding product…';
    try {
      const { data: ownedCompany, error: ownerError } = await supabase.from('companies')
        .select('id').eq('id', companyId).eq('owner_id', productUserId).maybeSingle();
      if (currentUser?.id !== productUserId) return;
      if (ownerError || !ownedCompany) {
        feedback.textContent = 'Choose one of your own company profiles. ' + (ownerError?.message || '');
        return;
      }
      const result = editingProductId
        ? await supabase.from('products').update(payload).eq('id', editingProductId).select('id').maybeSingle()
        : await supabase.from('products').insert(payload).select('id').single();
      if (currentUser?.id !== productUserId) return;
      if (result.error || !result.data) {
        feedback.textContent = 'Could not save the product: ' + (result.error?.message || 'No saved record was confirmed.');
        return;
      }
      feedback.textContent = editingProductId ? 'Product updated successfully.' : 'Product added successfully.';
      editingProductId = null;
      productForm.reset();
      await loadMyProducts();
      setTimeout(() => { if (productDialog) productDialog.style.display = 'none'; }, 700);
    } catch {
      if (currentUser?.id !== productUserId) return;
      feedback.textContent = 'Connection interrupted. The product change was not confirmed as saved. Please check your product list before retrying.';
    } finally {
      submit.disabled = false;
    }
  });

  $('#companyCancel')?.addEventListener('click', () => {
    if (companyDialog) companyDialog.style.display = 'none';
    editingCompanyId = null;
    companyForm?.reset();
  });
  companyDialog?.addEventListener('click', e => {
    if (e.target === companyDialog) {
      companyDialog.style.display = 'none';
      editingCompanyId = null;
      companyForm?.reset();
    }
  });
  $('#myCompanyProfiles')?.addEventListener('click', async e => {
    const button = e.target.closest('[data-company-action]');
    if (!button || !currentUser || !supabase) return;
    const companyActionUserId = currentUser.id;
    const card = button.closest('[data-company-id]');
    const companyId = card?.dataset.companyId;
    if (!companyId) return;
    if (button.dataset.companyAction === 'delete' && !window.confirm('Delete this company profile? This action cannot be undone.')) return;
    button.disabled = true;
    try {
      if (button.dataset.companyAction === 'edit') {
        const { data, error } = await supabase.from('companies')
          .select('id,name,description,industry,country,city,website,contact_email,verification_status')
          .eq('id', companyId).eq('owner_id', companyActionUserId).single();
        if (currentUser?.id !== companyActionUserId) return;
        if (error || !data) {
          say('Could not open this company profile: ' + (error?.message || 'Profile not found.'));
          return;
        }
        openCompanyDialog(data);
      } else if (button.dataset.companyAction === 'delete') {
        const { data: deleted, error } = await supabase.from('companies').delete()
          .eq('id', companyId).eq('owner_id', companyActionUserId).select('id').maybeSingle();
        if (currentUser?.id !== companyActionUserId) return;
        if (error) {
          say('Could not delete company profile: ' + error.message);
          return;
        }
        if (!deleted) {
          say('This company profile was not found or you no longer have permission to delete it.');
          await loadMyCompanies();
          return;
        }
        await loadCompanies();
        await loadMyCompanies();
        say('Company profile deleted.');
      }
    } catch {
      if (currentUser?.id !== companyActionUserId) return;
      say('Connection interrupted. The company action was not confirmed. Refresh your company profiles before retrying.');
    } finally {
      button.disabled = false;
    }
  });
  companyForm?.addEventListener('submit', async e => {
    e.preventDefault();
    if (!currentUser || !supabase) { openAuth(); return; }
    const companyUserId = currentUser.id;
    const payload = {
      name: $('#companyName').value.trim(),
      industry: $('#companyIndustry').value.trim(),
      country: $('#companyCountry').value.trim(),
      city: $('#companyCity').value.trim(),
      website: $('#companyWebsite').value.trim() || null,
      contact_email: $('#companyEmail').value.trim() || null,
      description: $('#companyDescription').value.trim()
    };
    const status = $('#companyMessage');
    const saveButton = $('#companySubmit');
    const wasEditing = Boolean(editingCompanyId);
    saveButton.disabled = true;
    status.textContent = wasEditing ? 'Saving company profile changes…' : 'Publishing company profile…';
    try {
      const result = wasEditing
        ? await supabase.from('companies').update(payload).eq('id', editingCompanyId).eq('owner_id', companyUserId).select('id').maybeSingle()
        : await supabase.from('companies').insert({ ...payload, owner_id: companyUserId, verification_status: 'pending' }).select('id').single();
      if (currentUser?.id !== companyUserId) return;
      if (result.error) {
        status.textContent = 'Could not save company profile: ' + result.error.message;
        return;
      }
      if (!result.data) {
        status.textContent = 'The company profile was not found or you no longer have permission to edit it. Refresh your profiles and try again.';
        return;
      }
      status.textContent = wasEditing
        ? 'Company profile updated successfully. Verification status is unchanged.'
        : 'Company profile submitted. It is awaiting verification.';
      editingCompanyId = null;
      companyForm.reset();
      await loadCompanies();
      await loadMyCompanies();
      setTimeout(() => { if (companyDialog) companyDialog.style.display = 'none'; }, 900);
    } catch {
      if (currentUser?.id !== companyUserId) return;
      status.textContent = 'Connection interrupted. The company profile change was not confirmed. Check your profiles before retrying.';
    } finally {
      saveButton.disabled = false;
    }
  });
}
// Refresh currency-formatted values whenever the visitor changes the interface locale.
window.addEventListener('kaveso-language-changed', () => {
  loadPricingPlans();
  if (currentUser) {
    renderMyProducts();
    loadPromotionDashboard();
  }
});

// Signal that the module's account click handlers were installed successfully.
window.__KAVESO_AUTH_MODULE_READY__ = true;
