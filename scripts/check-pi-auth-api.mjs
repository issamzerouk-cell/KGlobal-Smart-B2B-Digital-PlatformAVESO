import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import handler from '../api/auth/pi-session.js';

function responseRecorder() {
  return {
    statusCode: 0, headers: {}, body: null,
    setHeader(name, value) { this.headers[name] = value; },
    status(code) { this.statusCode = code; return this; },
    json(value) { this.body = value; return this; }
  };
}

const names = ['SUPABASE_URL','VITE_SUPABASE_URL','SUPABASE_ANON_KEY','VITE_SUPABASE_ANON_KEY','SUPABASE_SERVICE_ROLE_KEY','KAVESO_PI_AUTH_SECRET'];
const previous = Object.fromEntries(names.map(name => [name, process.env[name]]));
try {
  for (const name of names) delete process.env[name];

  const health = responseRecorder();
  await handler({ method: 'GET', query: { health: '1' }, headers: {} }, health);
  assert.equal(health.statusCode, 200);
  assert.equal(health.body.status, 'configuration_required');
  assert.deepEqual(health.body.checks, { supabaseUrl: false, anonKey: false, serviceRoleKey: false, sessionSecret: false });

  const method = responseRecorder();
  await handler({ method: 'GET', query: {}, headers: {} }, method);
  assert.equal(method.statusCode, 405);
  assert.equal(method.headers.Allow, 'POST');

  const missing = responseRecorder();
  await handler({ method: 'POST', headers: {} }, missing);
  assert.equal(missing.statusCode, 400);

  const unconfigured = responseRecorder();
  await handler({ method: 'POST', headers: { authorization: 'Bearer ' + 'x'.repeat(40) } }, unconfigured);
  assert.equal(unconfigured.statusCode, 503);
  assert.match(unconfigured.body.error, /not configured/i);

  const source = readFileSync(new URL('../api/auth/pi-session.js', import.meta.url), 'utf8');
  assert.match(source, /AbortSignal\.timeout\(12000\)/, 'Pi identity verification must have a bounded network timeout');
  assert.match(source, /Cache-Control', 'no-store'/, 'Pi auth responses must not be cached');
  assert.ok(source.includes("req.query?.health === '1'"), 'Pi auth API must expose a safe configuration health check');

  console.log('KAVESO Pi authentication API checks passed.');
} finally {
  for (const name of names) {
    if (previous[name] === undefined) delete process.env[name];
    else process.env[name] = previous[name];
  }
}
