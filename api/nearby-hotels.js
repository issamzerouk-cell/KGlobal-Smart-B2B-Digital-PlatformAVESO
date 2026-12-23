// Same-origin hotel lookup proxy for KAVESO.
// Uses public OpenStreetMap services; cached at the Vercel edge to reduce repeat requests.
export const config = { maxDuration: 60 };

const USER_AGENT = "KAVESO-Hotel-Discovery/1.0";
const json = (res, status, body) => {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", status === 200 ? "public, s-maxage=1800, stale-while-revalidate=86400" : "no-store");
  res.end(JSON.stringify(body));
};
const validCoordinate = value => value !== undefined && value !== null && value !== "" && Number.isFinite(Number(value)) && Math.abs(Number(value)) <= 180;

export default async function handler(req, res) {
  if (req.method !== "GET") return json(res, 405, { error: "Method not allowed" });
  if (req.query?.health === "1") return json(res, 200, { status: "ok", service: "KAVESO nearby hotels", provider: "OpenStreetMap" });
  const query = String(req.query?.q || "").trim().slice(0, 200);
  if (!query) return json(res, 400, { error: "A company, city or address is required." });

  try {
    let lat = Number(req.query?.lat);
    let lon = Number(req.query?.lon);
    let display = query;

    if (!(validCoordinate(req.query?.lat) && validCoordinate(req.query?.lon) && Math.abs(lat) <= 90)) {
      const geoUrl = "https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=" + encodeURIComponent(query);
      let geoResponse = await fetch(geoUrl, {
        headers: { "User-Agent": USER_AGENT, "Accept": "application/json" },
        signal: AbortSignal.timeout(8000)
      });
      let matches = geoResponse.ok ? await geoResponse.json() : [];
      if (!Array.isArray(matches) || !matches.length) {
        const photonUrl = "https://photon.komoot.io/api/?limit=1&q=" + encodeURIComponent(query);
        const photonResponse = await fetch(photonUrl, {
          headers: { "User-Agent": USER_AGENT, "Accept": "application/json" },
          signal: AbortSignal.timeout(8000)
        });
        if (photonResponse.ok) {
          const photon = await photonResponse.json();
          const feature = photon.features?.[0];
          const coordinates = feature?.geometry?.coordinates;
          if (Array.isArray(coordinates) && coordinates.length >= 2) {
            matches = [{ lat: coordinates[1], lon: coordinates[0], display_name: feature.properties?.name || query }];
          }
        }
      }
      if (!Array.isArray(matches) || !matches.length) return json(res, 404, { error: "Location could not be resolved." });
      lat = Number(matches[0].lat);
      lon = Number(matches[0].lon);
      display = matches[0].display_name || query;
    }

    if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
      return json(res, 422, { error: "The resolved location is invalid." });
    }

    const radius = 10000;
    const overpassQuery = '[out:json][timeout:25];(nwr["tourism"~"hotel|hostel|guest_house|motel|apartment|resort|chalet|alpine_hut"](around:' + radius + ',' + lat + ',' + lon + ');nwr["accommodation"](around:' + radius + ',' + lat + ',' + lon + '););out center tags;';
    const endpoints = [
      "https://overpass-api.de/api/interpreter",
      "https://overpass.kumi.systems/api/interpreter",
      "https://overpass.nchc.org.tw/api/interpreter"
    ];
    // Query the public Overpass mirrors concurrently. Sequential retries could
    // exceed the browser timeout and make a working hotel search look empty.
    const mirrorResults = await Promise.allSettled(endpoints.map(async endpoint => {
      let response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8", "User-Agent": USER_AGENT, "Accept": "application/json" },
        body: "data=" + encodeURIComponent(overpassQuery),
        signal: AbortSignal.timeout(10000)
      });
      if (!response.ok) {
        response = await fetch(endpoint + "?data=" + encodeURIComponent(overpassQuery), {
          headers: { "User-Agent": USER_AGENT, "Accept": "application/json" },
          signal: AbortSignal.timeout(4000)
        });
      }
      if (!response.ok) throw new Error("Overpass HTTP " + response.status);
      const payload = await response.json();
      if (!Array.isArray(payload.elements)) throw new Error("Invalid Overpass response");
      return payload.elements;
    }));
    // Prefer a mirror that actually found accommodation. A fast but empty mirror
    // must not hide results available from another healthy mirror.
    const successful = mirrorResults.filter(result => result.status === "fulfilled");
    if (!successful.length) throw new Error("All hotel data providers are temporarily unavailable.");
    const elements = successful.find(result => result.value.length > 0)?.value || [];
    return json(res, 200, { place: { lat, lon, display }, elements, source: "OpenStreetMap" });
  } catch (error) {
    return json(res, 502, { error: "Nearby hotel data is temporarily unavailable.", detail: String(error?.message || error).slice(0, 180) });
  }
}
