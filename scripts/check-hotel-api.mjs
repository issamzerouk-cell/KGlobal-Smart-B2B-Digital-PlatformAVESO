import assert from 'node:assert/strict';
import handler from '../api/nearby-hotels.js';

function responseRecorder() {
  return {
    statusCode: 0,
    headers: {},
    body: '',
    setHeader(name, value) { this.headers[name] = value; },
    end(value) { this.body = value; }
  };
}

const originalFetch = globalThis.fetch;
try {
  // Health endpoint must respond without depending on external map providers.
  const health = responseRecorder();
  await handler({ method: 'GET', query: { health: '1' } }, health);
  assert.equal(health.statusCode, 200);
  assert.equal(JSON.parse(health.body).service, 'KAVESO nearby hotels');

  // Reject unsupported methods and empty searches before making network requests.
  const method = responseRecorder();
  await handler({ method: 'POST', query: {} }, method);
  assert.equal(method.statusCode, 405);

  const missing = responseRecorder();
  await handler({ method: 'GET', query: {} }, missing);
  assert.equal(missing.statusCode, 400);

  // Valid coordinates must bypass geocoding and return normalized map data.
  let requestedUrl = '';
  globalThis.fetch = async (url) => {
    requestedUrl = String(url);
    return {
      ok: true,
      status: 200,
      async json() { return { elements: [{ type: 'node', id: 1, lat: 36.2, lon: 5.4, tags: { name: 'Test Hotel', tourism: 'hotel' } }] }; }
    };
  };
  const lookup = responseRecorder();
  await handler({ method: 'GET', query: { q: 'Sétif, Algeria', lat: '36.19', lon: '5.41' } }, lookup);
  assert.equal(lookup.statusCode, 200);
  assert.match(requestedUrl, /overpass-api\.de/);
  const payload = JSON.parse(lookup.body);
  assert.equal(payload.place.lat, 36.19);
  assert.equal(payload.elements.length, 1);
  assert.match(lookup.headers['Cache-Control'], /s-maxage=1800/);

  console.log('KAVESO nearby hotel API behavior checks passed.');
} finally {
  globalThis.fetch = originalFetch;
}
