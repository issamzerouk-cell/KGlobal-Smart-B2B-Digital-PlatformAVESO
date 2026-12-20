const button = document.getElementById('piLoginBtn');
const status = document.getElementById('piAuthMessage');

function setStatus(message) {
  if (status) status.textContent = message;
}

function incompletePaymentFound(payment) {
  console.info('Pi reported an incomplete payment:', payment?.identifier || 'unknown');
}

window.addEventListener('kaveso-pi-session-result', (event) => {
  const result = event.detail || {};
  if (!result.ok) {
    setStatus(result.message || 'Pi was verified, but KAVESO could not complete sign-in.');
    if (button) button.disabled = false;
    return;
  }
  const username = result.username || 'Pioneer';
  setStatus(`Successfully signed in to KAVESO with Pi: @${username}.`);
  if (button) {
    button.textContent = `Signed in: @${username}`;
    button.disabled = true;
  }
});

// The Pi Browser may expose the SDK shortly after the page module starts.
// Wait briefly for the SDK object before initializing it.
const piInitialization = (async () => {
  for (let attempt = 0; attempt < 40 && !window.Pi; attempt += 1) {
    await new Promise(resolve => setTimeout(resolve, 250));
  }

  if (!window.Pi) {
    setStatus('Pi SDK did not load. Open this Preview link directly in Pi Browser, then refresh.');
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

    setStatus('Verifying your Pi identity and creating your KAVESO session…');
    const response = await fetch('/api/auth/pi-session', {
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
    if (!result.session?.access_token || !result.session?.refresh_token) {
      throw new Error('The server verified Pi, but did not return a KAVESO session.');
    }

    setStatus('Pi verified. Activating your secure KAVESO account…');
    window.dispatchEvent(new CustomEvent('kaveso-pi-session', {
      detail: {
        access_token: result.session.access_token,
        refresh_token: result.session.refresh_token,
        username: result.username
      }
    }));
  } catch (error) {
    console.error('KAVESO Pi authentication:', error);
    setStatus(error?.message || 'Pi sign-in was cancelled or could not be completed.');
    button.disabled = false;
  }
});
