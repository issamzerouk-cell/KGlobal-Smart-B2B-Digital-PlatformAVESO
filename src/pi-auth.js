const button = document.getElementById('piLoginBtn');
const status = document.getElementById('piAuthMessage');

function setStatus(message) {
  if (status) status.textContent = message;
}

function incompletePaymentFound(payment) {
  // Payment recovery will be implemented with the server-side payment workflow.
  console.info('Pi reported an incomplete payment:', payment?.identifier || 'unknown');
}

if (window.Pi && !window.__KAVESO_PI_INITIALIZED__) {
  try {
    window.Pi.init({ version: '2.0', sandbox: true });
    window.__KAVESO_PI_INITIALIZED__ = true;
  } catch (error) {
    console.error('Pi SDK initialization failed:', error);
  }
}

button?.addEventListener('click', async () => {
  if (!window.Pi) {
    setStatus('Open KAVESO inside Pi Browser to use Pi sign-in.');
    return;
  }

  button.disabled = true;
  setStatus('Connecting securely to Pi…');

  try {
    const auth = await window.Pi.authenticate(['username'], incompletePaymentFound);
    if (!auth?.accessToken) throw new Error('Pi did not return an access token.');

    setStatus('Verifying your Pi identity…');
    const response = await fetch('/api/auth/verify', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${auth.accessToken}`,
        Accept: 'application/json'
      }
    });

    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result.verified) {
      throw new Error(result.error || 'Pi identity verification failed.');
    }

    setStatus(`Pi identity verified: @${result.username}. This is an integration test; KAVESO account data is not yet connected.`);
    button.textContent = `Verified: @${result.username}`;
  } catch (error) {
    console.error('KAVESO Pi authentication:', error);
    setStatus(error?.message || 'Pi sign-in was cancelled or could not be completed.');
    button.disabled = false;
  }
});
