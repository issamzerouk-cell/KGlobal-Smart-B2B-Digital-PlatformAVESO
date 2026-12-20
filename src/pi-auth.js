const button = document.getElementById('piLoginBtn');
const status = document.getElementById('piAuthMessage');

function setStatus(message) {
  if (status) status.textContent = message;
}

function incompletePaymentFound(payment) {
  console.info('Pi reported an incomplete payment:', payment?.identifier || 'unknown');
}

// Pi.init is asynchronous. Authentication must wait until it has completed.
const piInitialization = (async () => {
  if (!window.Pi) {
    setStatus('Pi SDK did not load. Please reopen KAVESO in Pi Browser and try again.');
    return false;
  }

  try {
    await window.Pi.init({ version: '2.0', sandbox: true });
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
    if (!ready || !window.Pi) {
      throw new Error('Pi SDK is not ready. Reopen this app in Pi Browser and try again.');
    }

    setStatus('Waiting for Pi sign-in approval…');
    const auth = await window.Pi.authenticate(['username'], incompletePaymentFound);
    if (!auth?.accessToken) throw new Error('Pi did not return an access token.');

    setStatus('Verifying your Pi identity securely…');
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
