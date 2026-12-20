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
let authMode = 'signin';
const companyDialog = $('#companyDialog');
const companyForm = $('#companyForm');
let currentUser = null;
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
    if (data.session) showPasswordRecovery();
    else {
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
  const { data, error } = await supabase.from('kaveso_notifications')
    .select('id,type,title,message,related_table,related_id,is_read,created_at')
    .order('created_at', { ascending: false }).limit(50);
  if (error) {
    list.innerHTML = '<p class="my-company-empty">Notifications are not available yet. Apply the notifications SQL migration.</p>';
    badge.textContent = '!';
    return;
  }
  notificationRows = data || [];
  const unread = notificationRows.filter(row => !row.is_read).length;
  badge.textContent = String(unread);
  badge.style.display = unread ? 'inline-grid' : 'none';
  list.innerHTML = notificationRows.map(row => '<article class="my-company-item" style="' + (row.is_read ? 'opacity:.72' : 'border-left:4px solid #8174ff') + '"><div class="my-company-top"><strong>' + safe(row.title) + '</strong><span class="my-company-status">' + (row.is_read ? 'Read' : 'New') + '</span></div><p>' + safe(row.message) + '</p><p class="muted">' + safe(new Date(row.created_at).toLocaleString()) + '</p>' + (!row.is_read ? '<button type="button" data-notification-read="' + safe(row.id) + '">Mark as read</button>' : '') + '</article>').join('') || '<p class="my-company-empty">You have no notifications yet.</p>';
}
$('#notificationList')?.addEventListener('click', async event => {
  const button = event.target.closest('[data-notification-read]');
  if (!button || !currentUser || !supabase) return;
  button.disabled = true;
  const { error } = await supabase.from('kaveso_notifications').update({ is_read: true })
    .eq('id', button.dataset.notificationRead).eq('recipient_user_id', currentUser.id);
  if (error) { button.disabled = false; say('Could not mark notification as read: ' + error.message); return; }
  await loadNotifications();
});
$('#notificationMarkAllRead')?.addEventListener('click', async () => {
  if (!currentUser || !supabase) return;
  const { error } = await supabase.from('kaveso_notifications').update({ is_read: true })
    .eq('recipient_user_id', currentUser.id).eq('is_read', false);
  if (error) { say('Could not update notifications: ' + error.message); return; }
  await loadNotifications();
});

function showSession(user) {
  currentUser = user || null;
  if (!accountBtn) return;
  const signedIn = Boolean(user);
  const isPiUser = user?.app_metadata?.provider === 'pi' || user?.app_metadata?.pi_uid;
  const piUsername = user?.user_metadata?.pi_username || '';
  accountBtn.textContent = signedIn
    ? (isPiUser ? (piUsername ? '@' + piUsername : 'Pi account') : (user.email || 'My account'))
    : 'Sign in / Register';
  if (signInForm) signInForm.hidden = signedIn || authMode === 'signup';
  if (signUpForm) signUpForm.hidden = signedIn || authMode !== 'signup';
  if (signOutBtn) signOutBtn.hidden = !signedIn;
  const dashboard = $('#userDashboard');
  if (dashboard) dashboard.style.display = signedIn ? 'block' : 'none';
  const identity = $('#dashboardIdentity');
  if (identity && signedIn) {
    const fullName = user.user_metadata?.full_name || 'KAVESO member';
    identity.textContent = fullName + (isPiUser ? ' · Pi Network' : ' · ' + (user.email || ''));
  }
  if (authDescription && signedIn) authDescription.textContent = 'You are signed in. Your KAVESO account is active.';
  if (signedIn) {
    const notificationBadge = $('#notificationUnreadCount');
    if (notificationBadge) notificationBadge.hidden = false;
    if (notificationRefreshTimer) clearInterval(notificationRefreshTimer);
    notificationRefreshTimer = setInterval(loadNotifications, 45000);
    say('Signed in as ' + (isPiUser ? (piUsername ? '@' + piUsername : 'Pi Network') : user.email));
    if (configured) { loadMyCompanies(); loadTradeInquiries(); loadMyProducts(); loadPromotionDashboard(); loadOwnerCompanyReviews(); loadNotifications(); loadSubscriptionRequests(); }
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
    setAuthMode('signin');
  }
  if (configured) { loadPricingPlans(); if (!signedIn) loadPromotionDashboard(); }
}
function safe(value) {
  return String(value || '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
}
async function loadPricingPlans() {
  if (!supabase) return;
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
      const amount = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }).format(Number(plan.price_usd));
      const durationLabel = ({ yearly: 'year', two_years: '2 years', three_years: '3 years', monthly: 'month', custom: 'custom term', free: 'free' })[plan.billing_interval] || plan.billing_interval;
      target.textContent = amount + ' USD / ' + durationLabel;
    }
  });

  const panel = $('#ownerPricingPanel');
  const list = $('#ownerPricingList');
  if (!panel || !list) return;
  panel.hidden = true;
  if (!currentUser) return;
  const { data: ownerRow, error: ownerError } = await supabase.from('kaveso_app_owner')
    .select('owner_user_id').eq('singleton', true).maybeSingle();
  if (ownerError || !ownerRow || ownerRow.owner_user_id !== currentUser.id) return;
  panel.hidden = false;
  const editable = (plans || []).filter(plan => ['business','professional','enterprise'].includes(plan.plan_code));
  list.innerHTML = editable.map(plan => `
    <div class="owner-price-row" data-owner-plan="${safe(plan.id)}" style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding:13px;border-bottom:1px solid #e8ebf5">
      <label style="font-weight:700;min-width:130px" for="owner-price-${safe(plan.plan_code)}">${safe(plan.display_name)}</label>
      <div style="display:flex;align-items:center;gap:8px;flex:1;min-width:190px">
        <input id="owner-price-${safe(plan.plan_code)}" data-owner-price type="number" min="0" step="0.01" value="${plan.price_usd === null ? '' : safe(plan.price_usd)}" placeholder="USD per year" style="width:100%;max-width:170px;padding:10px;border:1px solid #dfe3ee;border-radius:8px">
        <span>USD · term set by plan</span>
        <button type="button" data-save-plan-price style="border:0;border-radius:8px;padding:10px 13px;background:#6d60e8;color:#fff;font-weight:700;cursor:pointer">Save</button>
      </div>
    </div>`).join('') || '<p class="my-company-empty">No paid plans are available.</p>';
}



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
    const location = [company.city, company.country].filter(Boolean).join(', ');
    const isOwnCompany = company.owner_id === currentUser.id;
    const ownNotice = isOwnCompany ? '<p class="my-company-empty">Owner\'s own company profile: self-verification is disabled.</p>' : '';
    const disabled = isOwnCompany ? ' disabled aria-disabled="true"' : '';
    return '<article class="my-company-item" data-review-company="' + safe(company.id) + '" data-review-owner="' + safe(company.owner_id) + '">' +
      '<div class="my-company-top"><strong>' + safe(company.name) + '</strong><span class="my-company-status ' + safe(status) + '">' + safe(status) + '</span></div>' +
      '<p>' + safe(company.industry || 'Unspecified sector') + (location ? ' · ' + safe(location) : '') + '</p>' +
      '<p>' + safe(company.contact_email || 'No business email supplied') + '</p>' +
      (company.website ? '<p><a href="' + safe(safeHttpUrl(company.website)) + '" target="_blank" rel="noopener noreferrer">Open website ↗</a></p>' : '') +
      (company.description ? '<p>' + safe(company.description) + '</p>' : '') + ownNotice +
      '<div class="my-company-actions"><button type="button" data-review-status="verified"' + disabled + '>Approve / verify</button><button type="button" class="delete" data-review-status="rejected"' + disabled + '>Reject / request changes</button><button type="button" data-review-status="pending"' + disabled + '>Return to pending</button></div></article>';
  }).join('');
}

async function loadOwnerAuditLog() {
  const target = $('#ownerAuditLogList');
  if (!target || !supabase || !currentUser) return;
  target.innerHTML = '<p class="my-company-empty">Loading owner activity…</p>';
  const { data: ownerRow, error: ownerError } = await supabase.from('kaveso_app_owner')
    .select('owner_user_id').eq('singleton', true).maybeSingle();
  if (ownerError || !ownerRow || ownerRow.owner_user_id !== currentUser.id) return;
  const { data: rows, error } = await supabase.from('kaveso_owner_audit_log')
    .select('company_name,old_status,new_status,actor_user_id,changed_at')
    .order('changed_at', { ascending: false }).limit(100);
  if (error) {
    target.innerHTML = '<p class="my-company-empty">Activity log is not available yet. Apply the owner audit-log SQL migration. ' + safe(error.message) + '</p>';
    return;
  }
  target.innerHTML = (rows || []).map(row => {
    const when = row.changed_at ? new Date(row.changed_at).toLocaleString() : 'Time unavailable';
    const previous = row.old_status || 'unset';
    return '<article class="my-company-item"><div class="my-company-top"><strong>' + safe(row.company_name) + '</strong><span class="my-company-status">' + safe(row.new_status) + '</span></div><p>Status changed: ' + safe(previous) + ' → ' + safe(row.new_status) + '</p><p>' + safe(when) + '</p></article>';
  }).join('') || '<p class="my-company-empty">No company review activity has been recorded yet.</p>';
}

async function loadOwnerCompanyReviews() {
  const panel = $('#ownerCompanyReviewPanel');
  const list = $('#ownerCompanyReviewList');
  if (!panel || !list || !supabase || !currentUser) return;
  panel.hidden = true;
  const { data: ownerRow, error: ownerError } = await supabase.from('kaveso_app_owner')
    .select('owner_user_id').eq('singleton', true).maybeSingle();
  if (ownerError || !ownerRow || ownerRow.owner_user_id !== currentUser.id) return;
  panel.hidden = false;
  list.innerHTML = '<p class="my-company-empty">Loading company verification queue…</p>';
  const { data: rows, error } = await supabase.from('companies')
    .select('id,name,industry,country,city,website,contact_email,description,verification_status,created_at,owner_id')
    .order('created_at', { ascending: false }).limit(200);
  if (error) {
    list.innerHTML = '<p class="my-company-empty">Could not load the review queue. Details: ' + safe(error.message) + '</p>';
    return;
  }
  kavesoReviewRows = rows || [];
  renderOwnerCompanyReviewQueue();
  await loadOwnerAuditLog();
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
  target.innerHTML = pageRows.map(row => '<article class="my-company-item" data-promotion-id="' + safe(row.id) + '"><div class="my-company-top"><strong>' + safe(row.company_name) + ' · ' + safe(row.service_code.replaceAll('_',' ')) + '</strong><span class="my-company-status">' + safe(row.request_status) + '</span></div><p>' + safe(row.details) + '</p><p>Customer ID: ' + safe(row.user_id) + ' · Created: ' + safe(new Date(row.created_at).toLocaleDateString()) + '</p><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:10px"><label>Quote USD <input data-quote type="number" min="0" step="0.01" value="' + (row.quoted_amount_usd == null ? '' : safe(row.quoted_amount_usd)) + '" style="width:110px;padding:8px;border:1px solid #dfe3ee;border-radius:7px"></label><label>Status <select data-request-status style="padding:8px;border:1px solid #dfe3ee;border-radius:7px"><option value="pending" ' + (row.request_status==='pending'?'selected':'') + '>Pending</option><option value="approved" ' + (row.request_status==='approved'?'selected':'') + '>Approved</option><option value="rejected" ' + (row.request_status==='rejected'?'selected':'') + '>Rejected</option><option value="completed" ' + (row.request_status==='completed'?'selected':'') + '>Completed</option></select></label><label>Payment <select data-payment-status style="padding:8px;border:1px solid #dfe3ee;border-radius:7px"><option value="unpaid" ' + (row.payment_status==='unpaid'?'selected':'') + '>Unpaid</option><option value="paid" ' + (row.payment_status==='paid'?'selected':'') + '>Paid</option><option value="refunded" ' + (row.payment_status==='refunded'?'selected':'') + '>Refunded</option></select></label><button type="button" data-save-promotion style="border:0;border-radius:8px;padding:9px 12px;background:#6d60e8;color:#fff;font-weight:700">Save</button></div></article>').join('') || '<p class="my-company-empty">No requests match this filter.</p>';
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
    return '<article class="my-company-item" style="border:1px solid #e7e7f3;border-radius:14px;padding:16px;margin:10px 0"><div class="my-company-top"><strong>' + safe(row.company_name) + ' · ' + safe(String(row.service_code || '').replaceAll('_',' ')) + '</strong><span class="my-company-status" style="color:' + (statusColor[status] || '#555') + '">' + safe(statusLabel[status] || status) + '</span></div><p style="white-space:pre-wrap">' + safe(brief) + '</p>' + (market ? '<p><strong>Target market:</strong> ' + safe(market) + '</p>' : '') + (goal ? '<p><strong>Campaign goal:</strong> ' + safe(goal) + '</p>' : '') + '<div style="height:7px;background:#ececf5;border-radius:9px;overflow:hidden;margin:12px 0"><div style="height:100%;width:' + progress + '%;background:linear-gradient(90deg,#7565e8,#4e42b7);border-radius:9px"></div></div><p><strong>Request #</strong> ' + safe(String(row.id).slice(0,8).toUpperCase()) + ' · <strong>Submitted:</strong> ' + safe(row.created_at ? new Date(row.created_at).toLocaleDateString() : '—') + '</p><p><strong>Quotation:</strong> ' + (row.quoted_amount_usd == null ? 'Awaiting KAVESO review' : safe(row.quoted_amount_usd) + ' USD') + ' · <strong>Payment:</strong> ' + safe(row.payment_status || 'unpaid') + '</p><p class="muted">' + (status === 'pending' ? 'The KAVESO team is reviewing your request.' : status === 'approved' ? 'Your request has been approved. Check the quotation and payment status with the KAVESO team.' : status === 'completed' ? 'This service request has been marked completed.' : 'The team has not approved this request. Contact KAVESO for clarification.') + '</p></article>';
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
  const { data: ownRows, error: ownError } = await supabase.from('promotion_requests')
    .select('id,service_code,company_name,details,quoted_amount_usd,request_status,payment_status,created_at')
    .eq('user_id', currentUser.id).order('created_at', { ascending: false }).limit(30);
  if (ownTarget) {
    if (ownError) ownTarget.innerHTML = '<p class="my-company-empty">Could not load your service requests: ' + safe(ownError.message) + '</p>';
    else renderMyPromotionRequests(ownRows || []);
  }
  const { data: ownerRow } = await supabase.from('kaveso_app_owner')
    .select('owner_user_id').eq('singleton', true).maybeSingle();
  if (!ownerRow || ownerRow.owner_user_id !== currentUser.id || !ownerTarget) return;
  const { data: allRows, error } = await supabase.from('promotion_requests')
    .select('id,user_id,service_code,company_name,details,quoted_amount_usd,request_status,payment_status,created_at')
    .order('created_at', { ascending: false }).limit(200);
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
  if (summary) summary.innerHTML = '<article class="dash-card"><b>Confirmed revenue · latest 200 requests</b><span>' + new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(revenue) + ' · marked paid in KAVESO</span></article><article class="dash-card"><b>Open requests</b><span>' + open + '</span></article><article class="dash-card"><b>Pending review</b><span>' + pending + '</span></article><article class="dash-card"><b>Completed</b><span>' + completed + '</span></article>';
  renderOwnerPromotionRequests();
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
  const nextStatus = button.dataset.reviewStatus;
  if (!['pending','verified','rejected'].includes(nextStatus)) return;
  if (card.dataset.reviewOwner === currentUser.id) {
    say('You cannot review or verify your own company profile.');
    return;
  }
  const companyId = card.dataset.reviewCompany;
  button.disabled = true;
  const { data, error } = await supabase.from('companies')
    .update({ verification_status: nextStatus }).eq('id', companyId)
    .select('id,verification_status').maybeSingle();
  button.disabled = false;
  if (error || !data) {
    say('Company review was not saved. Apply the company-review SQL migration first. ' + (error?.message || 'No updated record was returned.'));
    return;
  }
  say('Company status updated to ' + nextStatus + '.');
  await loadOwnerCompanyReviews();
  await loadCompanies();
});

$('#ownerPricingList')?.addEventListener('click', async event => {
  const button = event.target.closest('[data-save-plan-price]');
  if (!button || !currentUser || !supabase) return;
  const row = button.closest('[data-owner-plan]');
  const input = row?.querySelector('[data-owner-price]');
  const feedback = $('#ownerPricingMessage');
  const planId = row?.dataset.ownerPlan;
  const raw = input?.value.trim();
  const price = raw === '' ? null : Number(raw);
  if (!planId || price === null || !Number.isFinite(price) || price < 0) {
    if (feedback) feedback.textContent = 'Enter a valid annual USD price (zero or greater).';
    return;
  }
  button.disabled = true;
  if (feedback) feedback.textContent = 'Saving the new price securely…';
  const { data, error } = await supabase.from('subscription_plans')
    .update({ price_usd: price, billing_interval: ({ business: 'yearly', professional: 'two_years', enterprise: 'three_years' })[row.querySelector('[data-owner-price]')?.id.replace('owner-price-', '')] || 'yearly', updated_at: new Date().toISOString() })
    .eq('id', planId).select('id').maybeSingle();
  button.disabled = false;
  if (error || !data) {
    if (feedback) feedback.textContent = 'Price was not changed: ' + (error?.message || 'The owner permission or database migration is not active.');
    return;
  }
  if (feedback) feedback.textContent = 'Price updated successfully.';
  await loadPricingPlans();
});

function safeHttpUrl(value) {
  try {
    const url = new URL(String(value || ''));
    return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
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
  const { data: company, error } = await supabase.from('companies')
    .select('id,name,verification_status').eq('id', companyId).eq('verification_status', 'verified').maybeSingle();
  if (error || !company) { say('This company is not currently available as a verified KAVESO member.'); return; }
  const { data: ownCompany, error: ownError } = await supabase.from('companies')
    .select('id').eq('id', companyId).eq('owner_id', currentUser.id).maybeSingle();
  if (ownError) { say('Could not validate the recipient company: ' + ownError.message); return; }
  if (ownCompany) { say('You cannot send a business inquiry to your own company.'); return; }
  activeInquiryCompanyId = company.id;
  $('#tradeInquiryCompanyName').textContent = 'To: ' + company.name;
  $('#tradeInquiryFeedback').textContent = '';
  inquiryForm?.reset();
  $('#tradeInquiryCompanyName').textContent = 'To: ' + company.name;
  if (inquiryDialog) inquiryDialog.style.display = 'flex';
});
inquiryForm?.addEventListener('submit', async event => {
  event.preventDefault();
  if (!currentUser || !activeInquiryCompanyId || !supabase) { say('Sign in and select a verified company first.'); return; }
  const submit = $('#tradeInquirySubmit');
  const feedback = $('#tradeInquiryFeedback');
  const subject = $('#tradeInquirySubject').value.trim();
  const inquiryMessage = $('#tradeInquiryMessage').value.trim();
  if (!subject || !inquiryMessage) { feedback.textContent = 'Enter both a subject and a message.'; return; }
  submit.disabled = true;
  feedback.textContent = 'Sending your business request…';
  const { data, error } = await supabase.from('trade_inquiries').insert({
    sender_id: currentUser.id, company_id: activeInquiryCompanyId,
    subject, message: inquiryMessage, status: 'new'
  }).select('id').single();
  submit.disabled = false;
  if (error) { feedback.textContent = 'Could not send the request: ' + error.message; return; }
  if (!data?.id) { feedback.textContent = 'The database did not confirm the request. Please try again.'; return; }
  feedback.textContent = 'Your request was sent successfully.';
  activeInquiryCompanyId = null;
  await loadTradeInquiries();
  setTimeout(() => { if (inquiryDialog) inquiryDialog.style.display = 'none'; }, 1000);
});

$('#promotionRequestForm')?.addEventListener('submit', async event => {
  event.preventDefault();
  if (!currentUser) { openAuth(); say('Sign in to request a commercial service.'); return; }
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
    user_id: currentUser.id,
    service_code: $('#promotionService').value,
    company_name: $('#promotionCompany').value.trim(),
    details: briefParts.join('\n\n')
  };
  if (payload.company_name.length < 2 || payload.details.length < 5) { feedback.textContent = 'Please provide a company name and service details.'; return; }
  button.disabled = true; feedback.textContent = 'Sending your request…';
  const { data, error } = await supabase.from('promotion_requests').insert(payload).select('id').single();
  button.disabled = false;
  if (error || !data?.id) { feedback.textContent = 'Could not submit request: ' + (error?.message || 'No saved request was confirmed. Apply the database migration first.'); return; }
  feedback.textContent = 'Request received. KAVESO will review it and provide a quote. No payment has been taken.';
  $('#promotionDetails').value = '';
  await loadPromotionDashboard();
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
  const card = button.closest('[data-promotion-id]');
  const id = card?.dataset.promotionId;
  const quoteRaw = card?.querySelector('[data-quote]')?.value.trim();
  const quote = quoteRaw === '' ? null : Number(quoteRaw);
  if (!id || (quote !== null && (!Number.isFinite(quote) || quote < 0))) { say('Enter a valid non-negative USD quote.'); return; }
  button.disabled = true;
  const { data, error } = await supabase.from('promotion_requests').update({
    quoted_amount_usd: quote,
    request_status: card.querySelector('[data-request-status]').value,
    payment_status: card.querySelector('[data-payment-status]').value,
    updated_at: new Date().toISOString()
  }).eq('id', id).select('id').maybeSingle();
  button.disabled = false;
  if (error || !data) { say('Could not update request: ' + (error?.message || 'Owner permission or migration is missing.')); return; }
  say('Commercial request updated.');
  await loadPromotionDashboard();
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
  target.innerHTML = '<p class="my-company-empty">Loading your company profiles…</p>';
  const { data, error } = await supabase.from('companies')
    .select('id,name,description,industry,country,city,website,contact_email,verification_status,created_at')
    .eq('owner_id', currentUser.id)
    .order('created_at', { ascending: false });
  if (error) {
    renderMyCompanies([], 'Could not load your company profiles: ' + error.message);
    return;
  }
  renderMyCompanies(data || []);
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
      : safe(product.price) + ' ' + safe(product.currency || 'USD');
    return '<article class="my-company-item" data-product-id="' + safe(product.id) + '"><div class="my-company-top"><strong>' + safe(product.name) + '</strong><span class="my-company-status">' + safe(product.category || 'Uncategorized') + '</span></div><p>' + safe(myProductCompanyNames[product.company_id] || 'Your company') + ' · ' + price + '</p>' + (product.description ? '<p class="my-company-description">' + safe(product.description) + '</p>' : '') + '<div class="my-company-actions"><button type="button" data-product-action="edit">Edit product</button><button type="button" class="delete" data-product-action="delete">Delete</button></div></article>';
  }).join('');
}
async function loadMyProducts() {
  const target = $('#myProductsList');
  const addButton = $('#addProductBtn');
  if (!target || !supabase || !currentUser) return;
  target.innerHTML = '<p class="my-company-empty">Loading your products…</p>';
  const { data: companies, error: companyError } = await supabase.from('companies')
    .select('id,name').eq('owner_id', currentUser.id).order('name');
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
    const date = item.created_at ? new Date(item.created_at).toLocaleDateString() : '';
    const actions = item.received && item.status !== 'closed'
      ? '<div class="inquiry-actions">' + (item.status === 'new' ? '<button type="button" data-inquiry-action="in_progress" data-inquiry-id="' + safe(item.id) + '">Mark in progress</button>' : '') + '<button type="button" data-inquiry-action="closed" data-inquiry-id="' + safe(item.id) + '">Close request</button></div>'
      : '';
    return '<article class="inquiry-item"><div class="inquiry-item-head"><strong>' + safe(item.subject) + '</strong><span>' + safe(status) + '</span></div><p class="inquiry-company">' + safe(company) + (date ? ' · ' + safe(date) : '') + '</p><p class="inquiry-message">' + safe(item.message) + '</p>' + actions + '</article>';
  }).join('');
}
$('#receivedTradeInquiries')?.addEventListener('click', async event => {
  const button = event.target.closest('[data-inquiry-action][data-inquiry-id]');
  if (!button || !currentUser) return;
  const nextStatus = button.dataset.inquiryAction;
  if (!['in_progress', 'closed'].includes(nextStatus)) return;
  button.disabled = true;
  const { data, error } = await supabase.from('trade_inquiries')
    .update({ status: nextStatus }).eq('id', button.dataset.inquiryId)
    .select('id').maybeSingle();
  if (error) {
    button.disabled = false;
    say('Could not update this request: ' + error.message);
    return;
  }
  if (!data) {
    button.disabled = false;
    say('This request could not be updated. Check that your company owns it and the database migration is applied.');
    return;
  }
  say(nextStatus === 'closed' ? 'Request marked as closed.' : 'Request marked as in progress.');
  await loadTradeInquiries();
});
async function loadTradeInquiries() {
  const sentTarget = $('#sentTradeInquiries');
  const receivedTarget = $('#receivedTradeInquiries');
  if (!supabase || !currentUser || (!sentTarget && !receivedTarget)) return;
  if (sentTarget) sentTarget.innerHTML = '<p class="my-company-empty">Loading sent requests…</p>';
  if (receivedTarget) receivedTarget.innerHTML = '<p class="my-company-empty">Loading received requests…</p>';
  const [sentResult, ownedResult] = await Promise.all([
    supabase.from('trade_inquiries')
      .select('id,company_id,subject,message,status,created_at')
      .eq('sender_id', currentUser.id).order('created_at', { ascending: false }).limit(100),
    supabase.from('companies').select('id,name').eq('owner_id', currentUser.id)
  ]);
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
  let sentCompanyNames = { ...ownedNames };
  if (externalIds.length) {
    const { data: recipientCompanies, error: recipientError } = await supabase.from('companies')
      .select('id,name').in('id', externalIds);
    if (!recipientError) (recipientCompanies || []).forEach(company => { sentCompanyNames[company.id] = company.name; });
  }
  if (!sentResult.error) renderInquiryList(sentTarget, sentRows, 'You have not sent any business requests yet.', sentCompanyNames);
  if (!ownedIds.length) {
    if (receivedTarget) renderInquiryList(receivedTarget, [], 'Add a KAVESO company profile to receive business requests.');
    return;
  }
  const { data: receivedRows, error: receivedError } = await supabase.from('trade_inquiries')
    .select('id,company_id,subject,message,status,created_at')
    .in('company_id', ownedIds).order('created_at', { ascending: false }).limit(100);
  if (receivedError) {
    if (receivedTarget) receivedTarget.innerHTML = '<p class="my-company-empty">Could not load received requests: ' + safe(receivedError.message) + '</p>';
    return;
  }
  renderInquiryList(receivedTarget, (receivedRows || []).map(row => ({ ...row, received: true })), 'No business requests have been received yet.', ownedNames);
}

let liveCompanies = [];
let publicCompanies = PUBLIC_COMPANIES;
function renderDirectory() {
  // Directory rendering is handled by the exact-name selection UI in index.html.
  // Keep this function as a no-op so asynchronous backend refreshes cannot clear selected results.
}
async function loadCompanies() {
  if (!supabase) { renderDirectory(); return; }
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
}
// Render the bundled public directory immediately; do not wait for Supabase auth/network.
renderDirectory();

if (!configured) {
  renderDirectory();
  const unavailableMessage = 'KAVESO account services are unavailable because the public Supabase URL or publishable key was not included in this build. Please check the Preview environment variables and redeploy.';
  say(unavailableMessage);
  accountBtn?.addEventListener('click', () => {
    setAuthMode('signin');
    openAuth();
    say(unavailableMessage);
  });
  $('#showSignUp')?.addEventListener('click', () => {
    setAuthMode('signup');
    say(unavailableMessage);
  });
  $('#showSignIn')?.addEventListener('click', () => {
    setAuthMode('signin');
    say(unavailableMessage);
  });
  signInForm?.addEventListener('submit', event => {
    event.preventDefault();
    say(unavailableMessage);
  });
  signUpForm?.addEventListener('submit', event => {
    event.preventDefault();
    say(unavailableMessage);
  });
  $('#resendConfirmationBtn')?.addEventListener('click', () => say(unavailableMessage));
  $('#forgotPasswordBtn')?.addEventListener('click', () => say(unavailableMessage));
  window.addEventListener('kaveso-pi-session', () => {
    say(unavailableMessage);
    window.dispatchEvent(new CustomEvent('kaveso-pi-session-result', {
      detail: { ok: false, message: unavailableMessage }
    }));
  });
  $('#addCompanyBtn')?.addEventListener('click', () => {
    openAuth();
    say(unavailableMessage);
  });
} else {
  readAuthReturn();
  supabase.auth.getSession().then(({ data }) => {
    showSession(data.session?.user);
    loadCompanies();
  });
  supabase.auth.onAuthStateChange((event, session) => {
    showSession(session?.user);
    if (event === 'PASSWORD_RECOVERY' || (recoveryRequested && session)) {
      showPasswordRecovery();
    } else if (event === 'SIGNED_IN' && session?.user?.email_confirmed_at && !recoveryRequested) {
      say('Your email is confirmed. You are signed in successfully.');
    }
  });

  // Accept a short-lived session only from the same-origin Pi backend flow.
  window.addEventListener('kaveso-pi-session', async (event) => {
    const session = event.detail || {};
    if (!session.access_token || !session.refresh_token) {
      say('Pi sign-in did not return a complete KAVESO session.');
      return;
    }
    const { data, error } = await supabase.auth.setSession({
      access_token: session.access_token,
      refresh_token: session.refresh_token
    });
    if (error || !data.session) {
      console.error('KAVESO could not store the Pi session:', error?.message || 'No session returned');
      say('Pi identity was verified, but KAVESO could not save the account session. Please try again.');
      window.dispatchEvent(new CustomEvent('kaveso-pi-session-result', {
        detail: { ok: false, message: 'Could not start the KAVESO session.' }
      }));
      return;
    }
    closeAuth();
    window.dispatchEvent(new CustomEvent('kaveso-pi-session-result', {
      detail: { ok: true, username: session.username || '' }
    }));
  });

  $('#showSignUp')?.addEventListener('click', () => { setAuthMode('signup'); say(''); });
  $('#forgotPasswordBtn')?.addEventListener('click', async () => {
    const emailInput = $('#signInEmail');
    const email = (emailInput?.value || '').normalize('NFKC').replace(/[\u200B-\u200D\uFEFF]/g, '').trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      say('Enter your valid account email above first.');
      emailInput?.focus();
      return;
    }
    say('Sending a secure password-reset link…');
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin + '/?auth=recovery'
    });
    say(error
      ? 'Could not send the reset email: ' + error.message
      : 'If an account exists for this address, a password-reset link has been sent. Check your inbox and spam folder.');
  });
  $('#passwordResetForm')?.addEventListener('submit', async event => {
    event.preventDefault();
    const password = $('#newResetPassword')?.value || '';
    const confirm = $('#confirmResetPassword')?.value || '';
    if (password.length < 8) return say('Use at least 8 characters for your new password.');
    if (password !== confirm) return say('The two passwords do not match.');
    const submit = $('#passwordResetForm button[type="submit"]');
    if (submit) submit.disabled = true;
    say('Updating your password securely…');
    const { error } = await supabase.auth.updateUser({ password });
    if (submit) submit.disabled = false;
    if (error) return say('Could not update password: ' + error.message);
    recoveryRequested = false;
    $('#passwordResetForm').hidden = true;
    if (signInForm) signInForm.hidden = false;
    $('#newResetPassword').value = '';
    $('#confirmResetPassword').value = '';
    await supabase.auth.signOut();
    showSession(null);
    openAuth();
    say('Your password has been changed successfully. Sign in using your new password.');
    if (window.history?.replaceState) window.history.replaceState({}, document.title, window.location.pathname);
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
    const email = $('#signInEmail')?.value.trim();
    if (!email) return say('Enter your email address first, then choose resend confirmation.');
    say('Sending a new confirmation email…');
    const { error } = await supabase.auth.resend({ type: 'signup', email, options: { emailRedirectTo: window.location.origin + '/?auth=confirmed' } });
    say(error ? 'Could not resend confirmation: ' + error.message : 'A new confirmation email has been sent. Open the latest message and use its confirmation link.');
  });

  ['signInEmail','signInPassword'].forEach(id => document.getElementById(id)?.addEventListener('input', clearSignInFieldErrors));
  signInForm?.addEventListener('submit', async e => {
    e.preventDefault();
    const emailInput = $('#signInEmail');
    const passwordInput = $('#signInPassword');
    const email = (emailInput?.value || '').normalize('NFKC').replace(/[\u200B-\u200D\uFEFF]/g, '').trim().toLowerCase();
    if (emailInput) emailInput.value = email;
    const password = passwordInput?.value || '';

    // Give clear local feedback before contacting Supabase.
    if (!email) {
      say('Email is missing. Enter your email address.');
      emailInput?.focus();
      return;
    }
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
      if (code === 'email_not_confirmed' || message.includes('email not confirmed')) {
        return say('Your email address is not confirmed yet. Open the confirmation link sent to your inbox, then sign in again.');
      }
      if (message.includes('too many requests') || message.includes('rate limit')) {
        return say('Too many attempts. Please wait a while before trying again.');
      }
      if (message.includes('fetch') || message.includes('network') || message.includes('timeout')) {
        return say('Connection problem. Check your internet connection and try again.');
      }
      return say('Sign-in could not be completed: ' + error.message);
    }
    showSession(data.user);
    say('Welcome back. You are signed in.');
    closeAuth();
  });

  signUpForm?.addEventListener('submit', async e => {
    e.preventDefault();
    const email = $('#signUpEmail').value.trim();
    const password = $('#signUpPassword').value;
    const fullName = $('#signUpName').value.trim();
    const accountType = $('#signUpType').value;
    if (!validateName() || !validateEmail() || !validatePassword()) return say('Please correct the highlighted fields before creating your account.');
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
  });

  signOutBtn?.addEventListener('click', async () => {
    const { error } = await supabase.auth.signOut();
    say(error ? error.message : 'You have signed out.');
    if (!error) { showSession(null); setAuthMode('signin'); if (signInForm) signInForm.reset(); if (signUpForm) signUpForm.reset(); }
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
    const { data: companies, error } = await supabase.from('companies')
      .select('id,name').eq('owner_id', currentUser.id).order('name');
    if (error) { say('Could not load your companies: ' + error.message); return; }
    if (!companies?.length) { say('Create a company profile before adding products.'); return; }
    openProductDialog(null, companies);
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
    if (!button || !currentUser) return;
    const card = button.closest('[data-product-id]');
    const productId = card?.dataset.productId;
    if (!productId) return;
    const { data: companies, error: companyError } = await supabase.from('companies')
      .select('id,name').eq('owner_id', currentUser.id);
    if (companyError || !companies?.length) { say('Could not verify your company profiles.'); return; }
    const companyIds = companies.map(company => company.id);
    if (button.dataset.productAction === 'edit') {
      const { data, error } = await supabase.from('products')
        .select('id,company_id,name,description,category,price,currency')
        .eq('id', productId).in('company_id', companyIds).single();
      if (error || !data) { say('Could not open this product: ' + (error?.message || 'Product not found.')); return; }
      openProductDialog(data, companies);
    } else if (button.dataset.productAction === 'delete') {
      if (!window.confirm('Delete this product? This action cannot be undone.')) return;
      button.disabled = true;
      const { data, error } = await supabase.from('products').delete()
        .eq('id', productId).in('company_id', companyIds).select('id').maybeSingle();
      if (error || !data) {
        button.disabled = false;
        say('Could not confirm product deletion: ' + (error?.message || 'Product not found or access denied.'));
        return;
      }
      await loadMyProducts();
      say('Product deleted.');
    }
  });
  productForm?.addEventListener('submit', async event => {
    event.preventDefault();
    if (!currentUser) { openAuth(); return; }
    const companyId = $('#productCompany').value;
    const { data: ownedCompany, error: ownerError } = await supabase.from('companies')
      .select('id').eq('id', companyId).eq('owner_id', currentUser.id).maybeSingle();
    if (ownerError || !ownedCompany) { $('#productMessage').textContent = 'Choose one of your own company profiles.'; return; }
    const rawPrice = $('#productPrice').value.trim();
    const price = rawPrice === '' ? null : Number(rawPrice);
    if (price !== null && (!Number.isFinite(price) || price < 0)) {
      $('#productMessage').textContent = 'Enter a valid non-negative price, or leave it blank.';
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
    const submit = $('#productSubmit');
    const feedback = $('#productMessage');
    submit.disabled = true;
    feedback.textContent = editingProductId ? 'Saving product changes…' : 'Adding product…';
    const result = editingProductId
      ? await supabase.from('products').update(payload).eq('id', editingProductId).select('id').maybeSingle()
      : await supabase.from('products').insert(payload).select('id').single();
    submit.disabled = false;
    if (result.error || !result.data) {
      feedback.textContent = 'Could not save the product: ' + (result.error?.message || 'No saved record was confirmed.');
      return;
    }
    feedback.textContent = editingProductId ? 'Product updated successfully.' : 'Product added successfully.';
    editingProductId = null;
    productForm.reset();
    await loadMyProducts();
    setTimeout(() => { if (productDialog) productDialog.style.display = 'none'; }, 700);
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
    if (!button || !currentUser) return;
    const card = button.closest('[data-company-id]');
    const companyId = card?.dataset.companyId;
    if (!companyId) return;
    if (button.dataset.companyAction === 'edit') {
      const { data, error } = await supabase.from('companies')
        .select('id,name,description,industry,country,city,website,contact_email,verification_status')
        .eq('id', companyId).eq('owner_id', currentUser.id).single();
      if (error || !data) { say('Could not open this company profile: ' + (error?.message || 'Profile not found.')); return; }
      openCompanyDialog(data);
    }
    if (button.dataset.companyAction === 'delete') {
      if (!window.confirm('Delete this company profile? This action cannot be undone.')) return;
      button.disabled = true;
      const { data: deleted, error } = await supabase.from('companies').delete()
        .eq('id', companyId).eq('owner_id', currentUser.id).select('id').maybeSingle();
      if (error) { button.disabled = false; say('Could not delete company profile: ' + error.message); return; }
      if (!deleted) { button.disabled = false; say('This company profile was not found or you no longer have permission to delete it.'); await loadMyCompanies(); return; }
      await loadCompanies();
      await loadMyCompanies();
      say('Company profile deleted.');
    }
  });
  companyForm?.addEventListener('submit', async e => {
    e.preventDefault();
    if (!currentUser) { openAuth(); return; }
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
    saveButton.disabled = true;
    status.textContent = editingCompanyId ? 'Saving company profile changes…' : 'Publishing company profile…';
    const result = editingCompanyId
      ? await supabase.from('companies').update(payload).eq('id', editingCompanyId).eq('owner_id', currentUser.id).select('id').maybeSingle()
      : await supabase.from('companies').insert({ ...payload, owner_id: currentUser.id, verification_status: 'pending' }).select('id').single();
    saveButton.disabled = false;
    if (result.error) { status.textContent = 'Could not save company profile: ' + result.error.message; return; }
    if (!result.data) { status.textContent = 'The company profile was not found or you no longer have permission to edit it. Refresh your profiles and try again.'; return; }
    status.textContent = editingCompanyId
      ? 'Company profile updated successfully. Verification status is unchanged.'
      : 'Company profile submitted. It is awaiting verification.';
    editingCompanyId = null;
    companyForm.reset();
    await loadCompanies();
    await loadMyCompanies();
    setTimeout(() => { if (companyDialog) companyDialog.style.display = 'none'; }, 900);
  });
}


/* Paid-plan requests are stored as pending requests; no payment is processed here. */
let selectedSubscriptionPlanCode = null;
const subscriptionRequestDialog = $('#subscriptionRequestDialog');
const subscriptionRequestForm = $('#subscriptionRequestForm');
const subscriptionRequestCompany = $('#subscriptionRequestCompany');
const subscriptionRequestMessage = $('#subscriptionRequestMessage');

function closeSubscriptionRequestDialog() {
  if (subscriptionRequestDialog) subscriptionRequestDialog.style.display = 'none';
}
$('#subscriptionRequestCancel')?.addEventListener('click', closeSubscriptionRequestDialog);
subscriptionRequestDialog?.addEventListener('click', event => {
  if (event.target === subscriptionRequestDialog) closeSubscriptionRequestDialog();
});

document.querySelectorAll('[data-subscribe-plan]').forEach(button => {
  button.addEventListener('click', async () => {
    selectedSubscriptionPlanCode = button.dataset.subscribePlan;
    if (!['business', 'professional', 'enterprise'].includes(selectedSubscriptionPlanCode)) return;
    if (!supabase || !configured) {
      say('KAVESO database connection is required before a plan request can be sent.');
      return;
    }
    if (!currentUser) {
      say('Sign in with Pi before requesting a paid plan, then select the plan again.');
      openAuth();
      return;
    }
    const title = $('#subscriptionRequestTitle');
    const description = $('#subscriptionRequestPlan');
    const send = $('#subscriptionRequestSubmit');
    if (title) title.textContent = 'Request ' + selectedSubscriptionPlanCode.toUpperCase() + ' plan';
    if (description) description.textContent = 'Your request will be reviewed by the KAVESO team. No payment is taken now.';
    if (subscriptionRequestMessage) subscriptionRequestMessage.textContent = 'Loading your company profiles…';
    if (send) send.disabled = true;
    if (subscriptionRequestCompany) subscriptionRequestCompany.innerHTML = '<option value="">No company selected</option>';
    const [planResult, companyResult] = await Promise.all([
      supabase.from('subscription_plans')
        .select('id,display_name,is_active,price_usd,billing_interval')
        .eq('plan_code', selectedSubscriptionPlanCode).eq('is_active', true).maybeSingle(),
      supabase.from('companies').select('id,name').eq('owner_id', currentUser.id).order('name')
    ]);
    if (planResult.error || !planResult.data) {
      if (subscriptionRequestMessage) subscriptionRequestMessage.textContent = 'This plan is unavailable. Check that the monetization SQL migration is installed and the plan is active.';
      if (send) send.disabled = false;
      subscriptionRequestDialog.style.display = 'flex';
      return;
    }
    if (companyResult.error) {
      if (subscriptionRequestMessage) subscriptionRequestMessage.textContent = 'Could not load your company profiles: ' + companyResult.error.message;
      if (send) send.disabled = false;
      subscriptionRequestDialog.style.display = 'flex';
      return;
    }
    (companyResult.data || []).forEach(company => {
      const option = document.createElement('option');
      option.value = company.id;
      option.textContent = company.name;
      subscriptionRequestCompany?.appendChild(option);
    });
    if (description) {
      const term = ({free:'Free',monthly:'per month',yearly:'per year',two_years:'per 2 years',three_years:'per 3 years',custom:'custom term'})[planResult.data.billing_interval] || planResult.data.billing_interval;
      description.textContent = planResult.data.display_name + ' · ' +
        (planResult.data.price_usd == null ? 'Price confirmed by KAVESO team' :
          new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(Number(planResult.data.price_usd)) + ' ' + term) +
        '. Request only; no payment is collected now.';
    }
    if (subscriptionRequestMessage) subscriptionRequestMessage.textContent = '';
    if (send) send.disabled = false;
    subscriptionRequestDialog.style.display = 'flex';
  });
});

subscriptionRequestForm?.addEventListener('submit', async event => {
  event.preventDefault();
  if (!supabase || !currentUser || !selectedSubscriptionPlanCode) {
    if (subscriptionRequestMessage) subscriptionRequestMessage.textContent = 'Sign in and select a plan before sending a request.';
    return;
  }
  const send = $('#subscriptionRequestSubmit');
  if (send) send.disabled = true;
  if (subscriptionRequestMessage) subscriptionRequestMessage.textContent = 'Sending your request securely…';
  const [planResult, ownerCompanyResult] = await Promise.all([
    supabase.from('subscription_plans').select('id').eq('plan_code', selectedSubscriptionPlanCode).eq('is_active', true).maybeSingle(),
    subscriptionRequestCompany?.value
      ? supabase.from('companies').select('id').eq('id', subscriptionRequestCompany.value).eq('owner_id', currentUser.id).maybeSingle()
      : Promise.resolve({data:null,error:null})
  ]);
  if (planResult.error || !planResult.data) {
    if (subscriptionRequestMessage) subscriptionRequestMessage.textContent = 'The selected plan is no longer available. Please close this window and try again.';
    if (send) send.disabled = false;
    return;
  }
  if (ownerCompanyResult.error || (subscriptionRequestCompany?.value && !ownerCompanyResult.data)) {
    if (subscriptionRequestMessage) subscriptionRequestMessage.textContent = 'Please select one of your own company profiles.';
    if (send) send.disabled = false;
    return;
  }
  const payload = {
    user_id: currentUser.id,
    company_id: ownerCompanyResult.data?.id || null,
    plan_id: planResult.data.id,
    requested_payment_method: $('#subscriptionRequestPayment')?.value || 'pi_network_pending',
    user_note: ($('#subscriptionRequestNote')?.value || '').trim() || null
  };
  const { data, error } = await supabase.from('subscription_requests').insert(payload).select('id').single();
  if (error || !data) {
    if (subscriptionRequestMessage) subscriptionRequestMessage.textContent = 'Request was not saved: ' + (error?.message || 'No confirmation returned. Ensure the monetization migration is installed.');
    if (send) send.disabled = false;
    return;
  }
  if (subscriptionRequestMessage) subscriptionRequestMessage.textContent = 'Your plan request was received. Reference: ' + data.id + '. No payment has been taken.';
  if (send) send.disabled = false;
  subscriptionRequestForm.reset();
  selectedSubscriptionPlanCode = null;
  setTimeout(closeSubscriptionRequestDialog, 2200);
});


async function loadSubscriptionRequests() {
  const ownTarget = $('#mySubscriptionRequests');
  const ownerPanel = $('#ownerSubscriptionRequestPanel');
  const ownerTarget = $('#ownerSubscriptionRequests');
  if (!supabase || !currentUser) {
    if (ownTarget) ownTarget.innerHTML = '<p class="my-company-empty">Sign in to view your plan requests.</p>';
    if (ownerPanel) ownerPanel.hidden = true;
    return;
  }
  if (ownTarget) ownTarget.innerHTML = '<p class="my-company-empty">Loading your plan requests…</p>';
  const ownResult = await supabase.from('subscription_requests')
    .select('id,plan_id,status,requested_payment_method,user_note,created_at')
    .eq('user_id', currentUser.id).order('created_at', { ascending: false }).limit(50);
  if (ownResult.error) {
    if (ownTarget) ownTarget.innerHTML = '<p class="my-company-empty">Plan requests are unavailable. Apply the subscription SQL migrations first. ' + safe(ownResult.error.message) + '</p>';
  } else {
    const rows = ownResult.data || [];
    const planIds = [...new Set(rows.map(row => row.plan_id))];
    let planNames = {};
    if (planIds.length) {
      const { data: plans } = await supabase.from('subscription_plans')
        .select('id,display_name,plan_code').in('id', planIds);
      planNames = Object.fromEntries((plans || []).map(plan => [plan.id, plan.display_name || plan.plan_code]));
    }
    if (ownTarget) ownTarget.innerHTML = rows.map(row => {
      const status = ({pending:'Under review',under_review:'Under review',approved:'Approved',rejected:'Not approved',cancelled:'Cancelled'})[row.status] || row.status;
      const method = row.requested_payment_method === 'pi_network_pending' ? 'Pi Network requested' : 'USD requested';
      return '<article class="my-company-item"><div class="my-company-top"><strong>' + safe(planNames[row.plan_id] || 'KAVESO plan') + '</strong><span class="my-company-status">' + safe(status) + '</span></div><p>' + safe(method) + ' · ' + safe(new Date(row.created_at).toLocaleDateString()) + '</p>' + (row.user_note ? '<p>' + safe(row.user_note) + '</p>' : '') + '</article>';
    }).join('') || '<p class="my-company-empty">You have not requested a paid plan yet.</p>';
  }

  if (!ownerPanel || !ownerTarget) return;
  ownerPanel.hidden = true;
  const { data: ownerRow, error: ownerError } = await supabase.from('kaveso_app_owner')
    .select('owner_user_id').eq('singleton', true).maybeSingle();
  if (ownerError || !ownerRow || ownerRow.owner_user_id !== currentUser.id) return;
  ownerPanel.hidden = false;
  ownerTarget.innerHTML = '<p class="my-company-empty">Loading subscription requests…</p>';
  const { data: allRows, error } = await supabase.from('subscription_requests')
    .select('id,user_id,company_id,plan_id,status,requested_payment_method,user_note,created_at')
    .order('created_at', { ascending: false }).limit(200);
  if (error) {
    ownerTarget.innerHTML = '<p class="my-company-empty">Could not load requests. Apply the owner-review SQL migration. ' + safe(error.message) + '</p>';
    return;
  }
  const rows = allRows || [];
  const ids = [...new Set(rows.map(row => row.plan_id))];
  const { data: plans } = ids.length
    ? await supabase.from('subscription_plans').select('id,display_name,plan_code').in('id', ids)
    : {data:[]};
  const names = Object.fromEntries((plans || []).map(plan => [plan.id, plan.display_name || plan.plan_code]));
  ownerTarget.innerHTML = rows.map(row => {
    const status = row.status || 'pending';
    const method = row.requested_payment_method === 'pi_network_pending' ? 'Pi Network' : 'USD';
    return '<article class="my-company-item" data-subscription-request-id="' + safe(row.id) + '"><div class="my-company-top"><strong>' + safe(names[row.plan_id] || 'KAVESO plan') + '</strong><span class="my-company-status">' + safe(status.replaceAll('_',' ')) + '</span></div><p>Account: ' + safe(row.user_id) + ' · Payment preference: ' + safe(method) + '</p><p>Request: ' + safe(row.id) + ' · ' + safe(new Date(row.created_at).toLocaleString()) + '</p>' + (row.user_note ? '<p>' + safe(row.user_note) + '</p>' : '') + '<div class="my-company-actions"><select data-subscription-status aria-label="Subscription request status"><option value="pending" disabled ' + (status==='pending'?'selected':'') + '>Pending</option><option value="under_review" ' + (status==='under_review'?'selected':'') + '>Under review</option><option value="approved" ' + (status==='approved'?'selected':'') + '>Approved</option><option value="rejected" ' + (status==='rejected'?'selected':'') + '>Rejected</option><option value="cancelled" ' + (status==='cancelled'?'selected':'') + '>Cancelled</option></select><button type="button" data-save-subscription-status>Save status</button></div></article>';
  }).join('') || '<p class="my-company-empty">No subscription requests have been received.</p>';
}
$('#ownerSubscriptionRequests')?.addEventListener('click', async event => {
  const button = event.target.closest('[data-save-subscription-status]');
  if (!button || !currentUser || !supabase) return;
  const card = button.closest('[data-subscription-request-id]');
  const status = card?.querySelector('[data-subscription-status]')?.value;
  if (!card || !['under_review','approved','rejected','cancelled'].includes(status)) return;
  button.disabled = true;
  const { data, error } = await supabase.from('subscription_requests')
    .update({ status }).eq('id', card.dataset.subscriptionRequestId).select('id').maybeSingle();
  button.disabled = false;
  if (error || !data) {
    say('Could not update subscription request. Check owner access and apply the subscription owner-review migration. ' + (error?.message || ''));
    return;
  }
  say('Subscription request status updated. This does not confirm payment.');
  await loadSubscriptionRequests();
});
