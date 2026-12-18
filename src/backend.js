import { createClient } from '@supabase/supabase-js';

// Set these two public values in Vercel Project Settings > Environment Variables.
// Never put a Supabase service_role/secret key in browser code.
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || '';
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || '';
const configured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
const supabase = configured ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

const backdrop = document.querySelector('#authBackdrop');
const message = document.querySelector('#authMessage');
const form = document.querySelector('#authForm');
const accountBtn = document.querySelector('#accountBtn');
const signInBtn = document.querySelector('#signInBtn');
const signUpBtn = document.querySelector('#signUpBtn');
const signOutBtn = document.querySelector('#signOutBtn');

function say(text) { message.textContent = text; }
function openAuth() { backdrop.style.display = 'flex'; }
function closeAuth() { backdrop.style.display = 'none'; }
accountBtn?.addEventListener('click', openAuth);
document.querySelector('#authClose')?.addEventListener('click', closeAuth);
backdrop?.addEventListener('click', e => { if (e.target === backdrop) closeAuth(); });

function showSession(user) {
  if (!user) {
    accountBtn.textContent = 'Sign in / Register';
    signOutBtn.hidden = true;
    signInBtn.hidden = false;
    signUpBtn.hidden = false;
    return;
  }
  accountBtn.textContent = user.email || 'My account';
  signOutBtn.hidden = false;
  signInBtn.hidden = true;
  signUpBtn.hidden = true;
  say('Signed in as ' + user.email);
}
async function ensureProfile(user, fullName, accountType) {
  const { error } = await supabase.from('profiles').upsert({
    id: user.id, full_name: fullName || '', account_type: accountType || 'individual'
  }, { onConflict: 'id' });
  if (error) throw error;
}
if (!configured) {
  say('Backend not connected yet. Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in Vercel to activate accounts and database.');
  accountBtn?.addEventListener('click', () => say('Database setup is required before registration can work.'));
} else {
  supabase.auth.getSession().then(({ data }) => showSession(data.session?.user));
  supabase.auth.onAuthStateChange((_event, session) => showSession(session?.user));
  signInBtn?.addEventListener('click', async e => {
    e.preventDefault();
    const email = document.querySelector('#authEmail').value.trim();
    const password = document.querySelector('#authPassword').value;
    say('Signing in…');
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return say(error.message);
    showSession(data.user); say('Welcome back. You are signed in.');
  });
  signUpBtn?.addEventListener('click', async () => {
    const email = document.querySelector('#authEmail').value.trim();
    const password = document.querySelector('#authPassword').value;
    const fullName = document.querySelector('#fullName').value.trim();
    const accountType = document.querySelector('#accountType').value;
    if (!email || password.length < 8) return say('Enter a valid email and a password with at least 8 characters.');
    say('Creating your account…');
    const { data, error } = await supabase.auth.signUp({
      email, password, options: { data: { full_name: fullName, account_type: accountType } }
    });
    if (error) return say(error.message);
    if (data.user && data.session) {
      try { await ensureProfile(data.user, fullName, accountType); } catch (err) { return say(err.message); }
      showSession(data.user); say('Account created successfully.');
    } else {
      say('Check your email to confirm your account, then sign in.');
    }
  });
  signOutBtn?.addEventListener('click', async () => {
    const { error } = await supabase.auth.signOut();
    say(error ? error.message : 'You have signed out.');
    if (!error) showSession(null);
  });
}
