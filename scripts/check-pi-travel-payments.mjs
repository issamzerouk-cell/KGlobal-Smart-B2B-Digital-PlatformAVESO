import assert from 'node:assert/strict';
import approve from '../api/payments/approve.js';
import complete from '../api/payments/complete.js';
import recover from '../api/payments/recover.js';

function recorder() {
  return {
    statusCode: 0, headers: {}, body: null,
    setHeader(name, value) { this.headers[name] = value; },
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; }
  };
}
const names = ['SUPABASE_URL','VITE_SUPABASE_URL','SUPABASE_ANON_KEY','VITE_SUPABASE_ANON_KEY','SUPABASE_SERVICE_ROLE_KEY','PI_API_KEY'];
const previous = Object.fromEntries(names.map(name => [name, process.env[name]]));
try {
  names.forEach(name => delete process.env[name]);
  for (const handler of [approve, complete, recover]) {
    const method = recorder();
    await handler({ method: 'GET', headers: {} }, method);
    assert.equal(method.statusCode, 405);
    assert.equal(method.headers.Allow, 'POST');
    const noAuth = recorder();
    await handler({ method: 'POST', headers: {}, body: {} }, noAuth);
    assert.equal(noAuth.statusCode, 400);
    const badPayment = recorder();
    await handler({ method: 'POST', headers: { authorization: 'Bearer ' + 'x'.repeat(40) }, body: { paymentId: 'payment-12345678', bookingRequestId: '12345678-1234-1234-1234-123456789012', txid: 'a'.repeat(64) } }, badPayment);
    assert.equal(badPayment.statusCode, 503);
    assert.equal(badPayment.headers['Cache-Control'], 'no-store');
  }
  console.log('KAVESO Pi travel payment endpoint checks passed.');
} finally {
  for (const name of names) {
    if (previous[name] === undefined) delete process.env[name];
    else process.env[name] = previous[name];
  }
}
