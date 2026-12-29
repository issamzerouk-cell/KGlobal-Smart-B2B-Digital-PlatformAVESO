const button = document.getElementById('piLoginBtn');
const status = document.getElementById('piAuthMessage');

function setStatus(message) {
  if (status) status.textContent = message;
}

function incompletePaymentFound(payment) {
  const identifier = typeof payment?.identifier === 'string' ? payment.identifier : '';
  if (identifier) window.__KAVESO_INCOMPLETE_PI_PAYMENT__ = { identifier };
}

window.addEventListener('kaveso-pi-session-result', (event) => {
  const result = event.detail || {};
  if (!result.ok) {
    setStatus(result.message || 'Pi was verified, but KAVESO could not complete sign-in.');
    if (button) button.disabled = false;
    return;
  }
  const username = result.username || 'Pioneer';
  setStatus('Successfully signed in to KAVESO with Pi: @' + username + '.');
  if (button) {
    button.textContent = 'Signed in: @' + username;
    button.disabled = true;
  }
});

const piSandbox = import.meta.env.VITE_PI_SANDBOX === 'true' ? true : import.meta.env.VITE_PI_SANDBOX === 'false' ? false : import.meta.env.MODE !== 'production';
const piInitialization = (async () => {
  for (let attempt = 0; attempt < 40 && !window.Pi; attempt += 1) {
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  if (!window.Pi) {
    setStatus('Pi SDK did not load. Open KAVESO directly in Pi Browser and refresh.');
    return false;
  }
  try {
    await window.Pi.init({ version: '2.0', sandbox: piSandbox });
    window.__KAVESO_PI_INITIALIZED__ = true;
    setStatus('Pi SDK ready. You can now continue with Pi.');
    return true;
  } catch (error) {
    console.error('KAVESO Pi SDK initialization failed:', error);
    setStatus('Pi SDK could not initialize: ' + (error?.message || 'Unknown error'));
    return false;
  }
})();

button?.addEventListener('click', async () => {
  button.disabled = true;
  setStatus('Preparing secure Pi connection…');
  try {
    const ready = await piInitialization;
    if (!ready || !window.Pi) throw new Error('Pi SDK is not ready. Reopen KAVESO in Pi Browser and try again.');
    setStatus('Checking KAVESO secure sign-in configuration…');
    const healthResponse = await fetch('/api/auth/pi-session?health=1', { headers: { Accept: 'application/json' } });
    const health = await healthResponse.json().catch(() => ({}));
    if (!healthResponse.ok || !health.checks) throw new Error('KAVESO sign-in service could not be reached. Please try again later.');
    const missing = Object.entries(health.checks).filter(([, ready]) => !ready).map(([name]) => name);
    if (missing.length) throw new Error('KAVESO Pi sign-in setup is incomplete on the server: ' + missing.join(', ') + '. The app administrator must complete the Vercel Production environment settings and redeploy.');
    setStatus('Waiting for Pi sign-in approval…');
    const auth = await window.Pi.authenticate(['username', 'payments'], incompletePaymentFound);
    if (!auth?.accessToken) throw new Error('Pi did not return an access token.');
    setStatus('Verifying your Pi identity securely…');
    const response = await fetch('/api/auth/pi-session', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + auth.accessToken, Accept: 'application/json' }
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result.verified) throw new Error(result.error || 'Pi identity verification failed.');
    if (!result.session?.access_token || !result.session?.refresh_token) throw new Error('The server verified Pi, but did not return a KAVESO session.');
    setStatus('Pi verified. Activating your secure KAVESO account…');
    window.dispatchEvent(new CustomEvent('kaveso-pi-session', {
      detail: { access_token: result.session.access_token, refresh_token: result.session.refresh_token, username: result.username }
    }));
  } catch (error) {
    console.error('KAVESO Pi authentication:', error);
    setStatus(error?.message || 'Pi sign-in was cancelled or could not be completed.');
    button.disabled = false;
  }
});
