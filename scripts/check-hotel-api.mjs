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
  assert.match(requestedUrl, /overpass[^/]*\/api\/interpreter/);
  const payload = JSON.parse(lookup.body);
  assert.equal(payload.place.lat, 36.19);
  assert.equal(payload.elements.length, 1);
  assert.match(lookup.headers['Cache-Control'], /s-maxage=1800/);


  // City-only searches must geocode first, then query the nearby-hotel provider.
  const geocodeCalls = [];
  globalThis.fetch = async (url) => {
    geocodeCalls.push(String(url));
    if (String(url).includes('nominatim.openstreetmap.org')) {
      return { ok: true, async json() { return [{ lat: '25.2048', lon: '55.2708', display_name: 'Dubai, United Arab Emirates' }]; } };
    }
    if (String(url).includes('overpass-api.de')) {
      return { ok: true, async json() { return { elements: [{ type: 'node', id: 2, lat: 25.205, lon: 55.271, tags: { name: 'Business District Hotel', tourism: 'hotel' } }] }; } };
    }
    throw new Error('Unexpected provider URL: ' + url);
  };
  const cityLookup = responseRecorder();
  await handler({ method: 'GET', query: { q: 'Dubai, United Arab Emirates' } }, cityLookup);
  assert.equal(cityLookup.statusCode, 200);
  assert.equal(JSON.parse(cityLookup.body).place.display, 'Dubai, United Arab Emirates');
  assert.ok(geocodeCalls.some(url => url.includes('nominatim.openstreetmap.org')));
  assert.ok(geocodeCalls.some(url => url.includes('overpass-api.de')));

  // If Nominatim returns no match, Photon is used before reporting a missing city.
  const photonCalls = [];
  globalThis.fetch = async (url) => {
    photonCalls.push(String(url));
    if (String(url).includes('nominatim.openstreetmap.org')) return { ok: true, async json() { return []; } };
    if (String(url).includes('photon.komoot.io')) {
      return { ok: true, async json() { return { features: [{ geometry: { coordinates: [55.27, 25.20] }, properties: { name: 'Dubai' } }] }; } };
    }
    if (String(url).includes('overpass-api.de')) return { ok: true, async json() { return { elements: [] }; } };
    throw new Error('Unexpected provider URL: ' + url);
  };
  const photonLookup = responseRecorder();
  await handler({ method: 'GET', query: { q: 'Dubai' } }, photonLookup);
  assert.equal(photonLookup.statusCode, 200);
  assert.equal(JSON.parse(photonLookup.body).place.lat, 25.2);
  assert.ok(photonCalls.some(url => url.includes('photon.komoot.io')));

  // A failed primary Overpass endpoint must fall through to the secondary provider.
  const providerCalls = [];
  globalThis.fetch = async (url) => {
    providerCalls.push(String(url));
    if (String(url).includes('overpass-api.de')) return { ok: false, status: 503 };
    if (String(url).includes('overpass.kumi.systems')) {
      return { ok: true, async json() { return { elements: [{ type: 'node', id: 3, lat: 1, lon: 2, tags: { name: 'Fallback Hotel', tourism: 'hotel' } }] }; } };
    }
    throw new Error('Unexpected provider URL: ' + url);
  };
  const fallbackLookup = responseRecorder();
  await handler({ method: 'GET', query: { q: 'Test City', lat: '1', lon: '2' } }, fallbackLookup);
  assert.equal(fallbackLookup.statusCode, 200);
  assert.equal(JSON.parse(fallbackLookup.body).elements[0].tags.name, 'Fallback Hotel');
  assert.ok(providerCalls.some(url => url.includes('overpass.kumi.systems')));

  // An empty but healthy mirror must not hide hotels found by another mirror.
  const emptyMirrorCalls = [];
  globalThis.fetch = async (url) => {
    const endpoint = String(url);
    emptyMirrorCalls.push(endpoint);
    if (endpoint.includes('overpass-api.de')) {
      return { ok: true, async json() { return { elements: [] }; } };
    }
    if (endpoint.includes('overpass.kumi.systems')) {
      return { ok: true, async json() { return { elements: [{ type: 'node', id: 4, lat: 1, lon: 2, tags: { name: 'Second Mirror Hotel', tourism: 'hotel' } }] }; } };
    }
    if (endpoint.includes('overpass.nchc.org.tw')) {
      return { ok: true, async json() { return { elements: [] }; } };
    }
    throw new Error('Unexpected provider URL: ' + endpoint);
  };
  const emptyMirrorLookup = responseRecorder();
  await handler({ method: 'GET', query: { q: 'Test City', lat: '1', lon: '2' } }, emptyMirrorLookup);
  assert.equal(emptyMirrorLookup.statusCode, 200);
  assert.equal(JSON.parse(emptyMirrorLookup.body).elements[0].tags.name, 'Second Mirror Hotel');
  assert.ok(emptyMirrorCalls.some(url => url.includes('overpass.nchc.org.tw')));

  // Out-of-range coordinates must be discarded and the text location geocoded safely.
  const invalidCoordinateCalls = [];
  globalThis.fetch = async (url) => {
    const endpoint = String(url);
    invalidCoordinateCalls.push(endpoint);
    if (endpoint.includes('nominatim.openstreetmap.org')) {
      return { ok: true, async json() { return [{ lat: '36.2', lon: '5.4', display_name: 'Sétif, Algeria' }]; } };
    }
    if (endpoint.includes('overpass-api.de')) {
      assert.match(decodeURIComponent(endpoint.includes('?data=') ? endpoint.split('?data=')[1] : ''), /around:10000,36\.2,5\.4/);
      return { ok: true, async json() { return { elements: [] }; } };
    }
    return { ok: true, async json() { return { elements: [] }; } };
  };
  const invalidCoordinates = responseRecorder();
  await handler({ method: 'GET', query: { q: 'Sétif, Algeria', lat: '95', lon: '181' } }, invalidCoordinates);
  assert.equal(invalidCoordinates.statusCode, 200);
  assert.equal(JSON.parse(invalidCoordinates.body).place.lat, 36.2);
  assert.ok(invalidCoordinateCalls.some(url => url.includes('nominatim.openstreetmap.org')));

  // If every Overpass mirror fails, return a controlled 502 rather than a false empty hotel list.
  globalThis.fetch = async () => ({ ok: false, status: 503, async json() { return {}; } });
  const providersUnavailable = responseRecorder();
  await handler({ method: 'GET', query: { q: 'Dubai, United Arab Emirates', lat: '25.2', lon: '55.27' } }, providersUnavailable);
  assert.equal(providersUnavailable.statusCode, 502);
  assert.match(JSON.parse(providersUnavailable.body).error, /temporarily unavailable/);

  // All geocoders failing must return a controlled error, not an unhandled exception.
  globalThis.fetch = async () => ({ ok: false, status: 503, async json() { return []; } });
  const unresolved = responseRecorder();
  await handler({ method: 'GET', query: { q: 'Unknown Place' } }, unresolved);
  assert.equal(unresolved.statusCode, 404);
  assert.match(JSON.parse(unresolved.body).error, /Location could not be resolved/);

  console.log('KAVESO nearby hotel API behavior checks passed.');
} finally {
  globalThis.fetch = originalFetch;
}
