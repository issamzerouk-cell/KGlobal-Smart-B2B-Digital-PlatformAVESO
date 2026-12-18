import { createClient } from '@supabase/supabase-js';

// Only public browser keys belong here. Never expose a service_role key.
const url = import.meta.env.VITE_SUPABASE_URL || '';
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';
const configured = Boolean(url && anonKey);
const supabase = configured ? createClient(url, anonKey) : null;

const $ = (selector) => document.querySelector(selector);
const backdrop = $('#authBackdrop');
const message = $('#authMessage');
const form = $('#authForm');
const accountBtn = $('#accountBtn');
const signInBtn = $('#signInBtn');
const signUpBtn = $('#signUpBtn');
const signOutBtn = $('#signOutBtn');
const modeToggle = $('#authModeToggle');
const authDescription = $('#authDescription');
const authFields = ['#authEmail', '#authPassword', '#fullName', '#accountType'].map($);
let authMode = 'signin';
const companyDialog = $('#companyDialog');
const companyForm = $('#companyForm');
let currentUser = null;

function say(text) { if (message) message.textContent = text; }
function openAuth() { if (backdrop) backdrop.style.display = 'flex'; }
function closeAuth() { if (backdrop) backdrop.style.display = 'none'; }
accountBtn?.addEventListener('click', openAuth);
$('#authClose')?.addEventListener('click', closeAuth);
backdrop?.addEventListener('click', e => { if (e.target === backdrop) closeAuth(); });

function setAuthMode(mode) {
  authMode = mode;
  const registering = mode === 'signup';
  if (signInBtn) signInBtn.hidden = registering;
  if (signUpBtn) signUpBtn.hidden = !registering;
  if (modeToggle) {
    modeToggle.hidden = false;
    modeToggle.textContent = registering ? 'Already have an account? Sign in' : 'New to KAVESO? Create an account';
  }
  if (authFields[2]) authFields[2].hidden = !registering;
  if (authFields[3]) authFields[3].hidden = !registering;
  if (authDescription) authDescription.textContent = registering
    ? 'Create your KAVESO account to join the global business network.'
    : 'Sign in to continue to your KAVESO business workspace.';
  if (signOutBtn) signOutBtn.hidden = true;
}
function showSession(user) {
  currentUser = user || null;
  if (!accountBtn) return;
  const signedIn = Boolean(user);
  accountBtn.textContent = signedIn ? (user.email || 'My account') : 'Sign in / Register';
  authFields.forEach(field => { if (field) field.hidden = signedIn; });
  if (signInBtn) signInBtn.hidden = signedIn || authMode === 'signup';
  if (signUpBtn) signUpBtn.hidden = signedIn || authMode !== 'signup';
  if (modeToggle) modeToggle.hidden = signedIn;
  if (signOutBtn) signOutBtn.hidden = !signedIn;
  if (authDescription && signedIn) authDescription.textContent = 'You are signed in. Your KAVESO account is active.';
  if (signedIn) say('Signed in as ' + user.email);
  else setAuthMode('signin');
}

function safe(value) {
  return String(value || '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
}
function renderLiveCompanies(rows) {
  const cards = $('#cards');
  if (!cards || !rows?.length) return;
  cards.innerHTML = rows.map(company => `
    <article class="card">
      <div class="icon">▦</div>
      <div class="type">${safe(company.industry || 'Business')} · KAVESO member</div>
      <h3>${safe(company.name)}</h3>
      <p>${safe(company.description || 'Company profile on the KAVESO business network.')}</p>
      <div class="place">⌖ ${safe([company.city, company.country].filter(Boolean).join(', '))}</div>
      ${company.website ? '<a href="' + safe(company.website) + '" target="_blank" rel="noopener noreferrer">Company website ↗</a>' : ''}
      <span class="tag">Member profile</span>
    </article>`).join('');
}
async function loadCompanies() {
  if (!supabase) return;
  const { data, error } = await supabase.from('companies')
    .select('id,name,description,industry,country,city,website,verification_status')
    .order('created_at', { ascending: false }).limit(60);
  if (error) { console.warn('KAVESO company directory:', error.message); return; }
  renderLiveCompanies(data || []);
}

if (!configured) {
  say('Backend not connected yet. Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in Vercel to activate accounts and company profiles.');
  accountBtn?.addEventListener('click', () => say('Connect the Supabase project before account registration can work.'));
  $('#addCompanyBtn')?.addEventListener('click', openAuth);
} else {
  supabase.auth.getSession().then(({ data }) => {
    showSession(data.session?.user);
    loadCompanies();
  });
  supabase.auth.onAuthStateChange((_event, session) => showSession(session?.user));

  modeToggle?.addEventListener('click', () => {
    setAuthMode(authMode === 'signin' ? 'signup' : 'signin');
    say('');
  });

  signInBtn?.addEventListener('click', async e => {
    e.preventDefault();
    const email = $('#authEmail').value.trim();
    const password = $('#authPassword').value;
    say('Signing in…');
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return say(error.message);
    showSession(data.user);
    say('Welcome back. You are signed in.');
    closeAuth();
  });

  signUpBtn?.addEventListener('click', async () => {
    const email = $('#authEmail').value.trim();
    const password = $('#authPassword').value;
    const fullName = $('#fullName').value.trim();
    const accountType = $('#accountType').value;
    if (!email || password.length < 8) return say('Enter a valid email and a password with at least 8 characters.');
    say('Creating your account…');
    const { data, error } = await supabase.auth.signUp({
      email, password, options: { data: { full_name: fullName, account_type: accountType } }
    });
    if (error) return say(error.message);
    if (data.user && data.session) {
      showSession(data.user);
      say('Account created successfully.');
      closeAuth();
    } else {
      setAuthMode('signin');
      say('Account created. Check your email and confirm your address, then sign in here.');
    }
  });

  signOutBtn?.addEventListener('click', async () => {
    const { error } = await supabase.auth.signOut();
    say(error ? error.message : 'You have signed out.');
    if (!error) { showSession(null); setAuthMode('signin'); }
  });

  $('#addCompanyBtn')?.addEventListener('click', () => {
    if (!currentUser) { openAuth(); say('Sign in or create an account before publishing a company profile.'); return; }
    if (companyDialog) companyDialog.style.display = 'flex';
  });
  $('#companyCancel')?.addEventListener('click', () => { if (companyDialog) companyDialog.style.display = 'none'; });
  companyDialog?.addEventListener('click', e => { if (e.target === companyDialog) companyDialog.style.display = 'none'; });
  companyForm?.addEventListener('submit', async e => {
    e.preventDefault();
    if (!currentUser) { openAuth(); return; }
    const payload = {
      owner_id: currentUser.id,
      name: $('#companyName').value.trim(),
      industry: $('#companyIndustry').value.trim(),
      country: $('#companyCountry').value.trim(),
      city: $('#companyCity').value.trim(),
      website: $('#companyWebsite').value.trim() || null,
      contact_email: $('#companyEmail').value.trim() || null,
      description: $('#companyDescription').value.trim(),
      verification_status: 'pending'
    };
    const status = $('#companyMessage');
    status.textContent = 'Publishing company profile…';
    const { error } = await supabase.from('companies').insert(payload);
    if (error) { status.textContent = error.message; return; }
    status.textContent = 'Company profile submitted. It is awaiting verification.';
    companyForm.reset();
    await loadCompanies();
    setTimeout(() => { if (companyDialog) companyDialog.style.display = 'none'; }, 1000);
  });
}
