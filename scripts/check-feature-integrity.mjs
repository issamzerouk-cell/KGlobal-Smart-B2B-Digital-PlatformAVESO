import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { findCuratedHotels } from '../src/hotel-directory.js';

const htmlDocument = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const languageScript = readFileSync(new URL('../public/js/language.js', import.meta.url), 'utf8');
const directoryScript = readFileSync(new URL('../public/js/directory.js', import.meta.url), 'utf8');
// Keep the original static-page checks while also inspecting code moved out of index.html.
const html = htmlDocument + '\n' + languageScript + '\n' + directoryScript;
const hotels = readFileSync(new URL('../src/nearby-hotels.js', import.meta.url), 'utf8');
const hotelApi = readFileSync(new URL('../api/nearby-hotels.js', import.meta.url), 'utf8');

function check(name, condition, detail) {
  assert.ok(condition, '[KAVESO feature guard] ' + name + ': ' + detail);
  console.log('✓ ' + name);
}

const baseStyles = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8');
check('dedicated base stylesheet', /<link rel="stylesheet" href="\/src\/styles\.css">/.test(html) && baseStyles.length > 60000, 'base and responsive styles must load from the dedicated stylesheet');
check('no duplicate head style payload', !/<style>[\s\S]{10000,}<\/style>/.test(html.slice(0, html.indexOf('</head>'))), 'large base style blocks must not be embedded in the document head');

// Language selector: all eleven supported languages must remain in the page.
const languageSelect = html.match(/<select\b[^>]*id=["']languageSelect["'][^>]*>([\s\S]*?)<\/select>/i);
assert.ok(languageSelect, '[KAVESO feature guard] Language selector #languageSelect is missing.');
const languageOptions = [...languageSelect[1].matchAll(/<option\b[^>]*value=["']([a-z]{2})["']/gi)].map(match => match[1]);
check('11 language options', languageOptions.length === 11, 'expected 11, found ' + languageOptions.length);
check('language change handler', /languageSelect\.addEventListener\(['"]change['"]/.test(html), 'native language selector must call the translation flow');
check('language selector visible styles', /select#languageSelect\{[^}]*display:block!important/s.test(baseStyles), 'mobile/desktop selector visibility rule is missing from the extracted base stylesheet');

// Directory: preserve the main discovery surface and generated company cards.
for (const id of ['directory', 'kind', 'countryFilter', 'search', 'directorySearchBtn', 'cards']) {
  check('directory element #' + id, html.includes('id="' + id + '"'), 'required element #' + id + ' is missing');
}
check('company information action', /data-company-info/.test(html), 'company cards must retain a company information link');
check('nearby hotels action on each company card', /data-nearby-hotels=/.test(directoryScript) && /data-city=/.test(directoryScript) && /data-country=/.test(directoryScript), 'hotel search must be available beside company information and map actions, using the company headquarters location');
check('company hotel lookup uses headquarters location', hotels.includes('const query=standalone?company:(city?') && hotels.includes('[city,country].filter(Boolean).join(\", \"'), 'company hotel search must prioritize its saved city/location rather than geocoding the company name');

 // Account and authentication UI: guard the actual forms and their handlers.
 for (const id of ['authBackdrop','accountBtn','piLoginBtn','signInForm','signUpForm','passwordResetForm','signOutBtn','forgotPasswordBtn']) {
   check('authentication element #' + id, html.includes('id="' + id + '"'), 'required authentication control #' + id + ' is missing');
 }
 const backend = readFileSync(new URL('../src/backend.js', import.meta.url), 'utf8');
 const piAuth = readFileSync(new URL('../src/pi-auth.js', import.meta.url), 'utf8');
 check('email sign-in handler', backend.includes("signInForm?.addEventListener('submit'") && backend.includes('supabase.auth.signInWithPassword'), 'email sign-in form must submit through Supabase Auth');
 check('account registration handler', backend.includes("signUpForm?.addEventListener('submit'") && backend.includes('supabase.auth.signUp'), 'registration form must create a Supabase account');
 check('password recovery handler', /forgotPasswordBtn.*addEventListener/.test(backend) && /resetPasswordForEmail/.test(backend), 'password recovery must request a secure Supabase email link');
 check('password update handler', backend.includes("passwordResetForm')?.addEventListener('submit'") && backend.includes('supabase.auth.updateUser({ password })'), 'password recovery must allow a verified session to set a new password');
 check('session restoration', /supabase\.auth\.getSession/.test(backend) && /supabase\.auth\.onAuthStateChange/.test(backend), 'existing sessions must be restored and auth state changes observed');
 check('sign-out handler', /signOutBtn.*addEventListener/.test(backend) && /supabase\.auth\.signOut/.test(backend), 'sign-out control must call Supabase Auth');
 check('Pi verified-session bridge', /kaveso-pi-session/.test(backend) && /supabase\.auth\.setSession/.test(backend), 'Pi sessions must be activated only after server verification');
 check('Pi sign-in server preflight', /api\/auth\/pi-session\?health=1/.test(piAuth) && /health\.checks/.test(piAuth), 'Pi sign-in must verify server configuration before opening the approval flow');
 check('public-only browser Supabase key', /Only public browser keys belong here/.test(backend) && !/SUPABASE_SERVICE_ROLE_KEY/.test(backend), 'service-role credentials must never be included in browser backend code');

check('company location action', /data-company-map/.test(html) && /directionsUrl/.test(html), 'company cards must retain company location links');
const expandedTechnologyCompanies = ['Apple Inc.','Google','Meta Platforms','NVIDIA','Intel','AMD','Huawei','Sony Group','LG Electronics','Qualcomm','Cisco'];
for (const company of expandedTechnologyCompanies) {
  check('global technology company: ' + company, directoryScript.includes('["' + company + '","Technology"'), 'new global technology company must remain searchable in the public directory');
  check('official website: ' + company, directoryScript.includes('"' + company + '":"https://'), 'company card must retain its official website destination');
  check('headquarters hotel lookup: ' + company, directoryScript.includes("'" + company + "':"), 'nearby hotel search must retain a company headquarters location');
}
check('visible alphabetical sector directory', html.includes('id="sectorCompanyList"') && /sectorCompanyList\.innerHTML/.test(directoryScript) && /sector-company-item/.test(baseStyles), 'sector choice must render an always-visible A–Z company list outside the autocomplete popup');
check('sector directory click selection', /sectorCompanyList\.querySelectorAll\('\[data-sector-company-index\]'\)/.test(directoryScript), 'selecting a listed company must open its company card');
check('sector directory follows filters', /if\(activeSector\)showSectorCompanySuggestions\(\)/.test(directoryScript), 'industry and country filters must refresh the visible sector list');
check('alphabetical sector listing', /const all=companies\.filter\(c=>canonicalSector\(c\[1\]\)===activeSector[\s\S]*?\.sort\(\(a,b\)=>a\[0\]\.localeCompare\(b\[0\],undefined,\{sensitivity:'base'\}\)\)/.test(directoryScript) && /shown\.map\(\(c,i\)=>'<button type=\"button\" class=\"directory-suggestion\" data-sector-company-index=/.test(directoryScript), 'sector selection must immediately show the complete matching company list in ascending A–Z order');
check('metal specialization', /Metals & Steel/.test(html) && /'Metals & Steel':\['metal'/.test(html), 'metal and steel companies must be discoverable by specialization');
check('company-card hotel action', /data-nearby-hotels=/.test(directoryScript) && /data-city=/.test(directoryScript) && /data-country=/.test(directoryScript), 'each company card must expose one nearby-hotels action beside its company information and location actions');
check('standalone hotel search input', html.includes('id="hotelLocationSearch"'), 'dedicated hotel search input is missing');
check('standalone hotel search button', html.includes('id="searchNearbyHotelsBtn"'), 'dedicated hotel search button is missing');

// Hotel search and shopping-mall directory integrity.
check('same-origin hotel data endpoint', /\/api\/nearby-hotels\?/.test(hotels) && /export default async function handler/.test(hotelApi), 'browser module and Vercel API endpoint must be connected');
check('hotel API caching and provider fallback', /s-maxage=1800/.test(hotelApi) && /overpass-api\.de/.test(hotelApi) && /nominatim\.openstreetmap\.org/.test(hotelApi), 'server endpoint must cache responses and retain geocoding/map-data fallbacks');
check('hotel API health route', /health === "1"/.test(hotelApi) && /KAVESO nearby hotels/.test(hotelApi), 'the deployed hotel endpoint must expose a lightweight health check');
check('hotel module loaded', /src=["']\/src\/nearby-hotels\.js["']/.test(html), 'nearby-hotels module must be loaded by the page');
check('hotel click handler', /addEventListener\(['"]click['"]/.test(hotels) && /data-nearby-hotels/.test(hotels), 'hotel buttons must have an active click handler');

const extraLabelBlock = hotels.match(/const extraLabels = \{([\s\S]*?)\n\};/);
const extraLocales = extraLabelBlock ? [...extraLabelBlock[1].matchAll(/^\s{2}([a-z]{2}):\{/gm)].map(match => match[1]) : [];
check('hotel fallback labels cover all 11 languages', ['en','ar','fr','es','de','pt','zh','tr','it','ru','ja'].every(locale => extraLocales.includes(locale)) && extraLocales.length === 11, 'map, mall and directory fallback labels must be translated in every supported language');
check('hotel fallback labels use localized helper', /const extra = key => \(extraLabels\[getLang\(\)\] \|\| extraLabels\.en\)\[key\]/.test(hotels), 'fallback labels must follow the selected KAVESO language');
check('hotel fallback labels are not hardcoded in result markup', !hotels.includes('Google Maps — hotels near this location ↗') && !hotels.includes('Shopping mall:') && !hotels.includes('KAVESO directory listings</strong>'), 'result markup must use localized labels rather than English-only strings');

check('company location geocoding', /nominatim\.openstreetmap\.org/.test(hotels), 'company name/country must be geocoded to coordinates');
check('nearby hotel lookup', /overpass-api\.de/.test(hotels) && /tourism/.test(hotels), 'nearby hotels must be queried from map data');
check('hotel map links', /openstreetmap\.org\/\?mlat=/.test(hotels), 'hotel results must include map links');
check('empty hotel results fallback', hotels.includes('if(!hotels.length)') && hotels.includes('google.com/maps/search'), 'a valid but empty map response must still offer an external hotel search');

const hotelDirectory = readFileSync(new URL('../src/hotel-directory.js', import.meta.url), 'utf8');
check('curated hotel directory module is connected', /findCuratedHotels/.test(hotels) && /hotel-directory\.js/.test(hotels), 'hotel lookup must load the curated fallback directory');
check('single Sétif hotel record', (hotelDirectory.match(/id:"[^"]+-setif"/g) || []).length === 1 && hotelDirectory.includes('park-mall-hotel-setif'), 'Park Mall must be the only Sétif record');
check('Dubai DIFC business hotel records', ['four-seasons-difc-dubai','waldorf-astoria-difc-dubai','ritz-carlton-difc-dubai'].every(id => hotelDirectory.includes('id:"' + id + '"')), 'three official DIFC hotel records must be available');
check('Singapore CBD hotel records', ['raffles-singapore','mandarin-oriental-singapore','westin-singapore','jw-marriott-singapore-south-beach'].every(id => hotelDirectory.includes('id:"' + id + '"')), 'four official central Singapore hotel records must be available');
check('London City business hotel records', ['yotel-london-city','leonardo-royal-london-city','london-marriott-canary-wharf'].every(id => hotelDirectory.includes('id:"' + id + '"')), 'three source-backed London City and Canary Wharf business hotel records must be available');
check('global business-hub hotel matching', /cityTokens[\s\S]*?dubai[\s\S]*?singapore/.test(hotelDirectory), 'curated directory must return matching records for Dubai and Singapore queries');
check('source provenance on global hotel records', /source:"https:\/\//.test(hotelDirectory) && /four-seasons-difc-dubai[\s\S]*?source:"https:\/\//.test(hotelDirectory), 'global hotel entries must retain source URLs');
check('Dubai hotel lookup returns curated results', findCuratedHotels('Dubai, United Arab Emirates').length === 3, 'Dubai searches must return the three DIFC hotels in-app');
check('Singapore hotel lookup returns curated results', findCuratedHotels('Singapore').length === 4, 'Singapore searches must return four central business district hotels in-app');
check('London hotel lookup returns curated results', findCuratedHotels('London, United Kingdom').length === 3, 'London searches must return three City and Canary Wharf business hotels in-app');
check('Sétif hotel lookup remains intact', findCuratedHotels('Sétif, Algeria').length === 1, 'Sétif must contain only Park Mall Hotel');
check('single El Eulma hotel record', (hotelDirectory.match(/id:"[^"]+-el-eulma"/g) || []).length === 1 && hotelDirectory.includes('almanara-hotel-el-eulma'), 'exactly one El Eulma hotel must be listed');
check('China hotel records', ['andaz-xintiandi-shanghai','alila-shanghai','hyatt-on-the-bund-shanghai','grand-hyatt-shanghai','park-hyatt-beijing','grand-hyatt-beijing'].every(id => hotelDirectory.includes('id:"' + id + '"')), 'Shanghai and Beijing hotels must be listed');
check('United States hotel records', hotelDirectory.includes('hyatt-grand-central-new-york'), 'New York business hotel must be listed');
check('Europe and Japan hotel records', hotelDirectory.includes('hyatt-regency-paris-etoile') && hotelDirectory.includes('hyatt-regency-tokyo'), 'Paris and Tokyo records must be listed');
check('China city lookups', findCuratedHotels('Shanghai, China').length === 4 && findCuratedHotels('Beijing, China').length === 2, 'China city searches must return matching curated hotels');
check('Shenzhen business hub hotel records', ['four-seasons-shenzhen','shenzhen-marriott-nanshan'].every(id => hotelDirectory.includes('id:"' + id + '"')), 'Shenzhen Futian and Nanshan must have source-backed business-district hotel entries');
check('Shenzhen city lookup', findCuratedHotels('Shenzhen, China').length === 2, 'Shenzhen searches must return both curated business-district hotels');
check('Guangzhou CBD hotel records', ['four-seasons-guangzhou','guangzhou-marriott-tianhe'].every(id => hotelDirectory.includes('id:"' + id + '"')), 'Guangzhou Zhujiang New Town and Tianhe must have source-backed hotel entries');
check('Guangzhou city lookup', findCuratedHotels('Guangzhou, China').length === 2, 'Guangzhou searches must return both curated business-district hotels');
check('New York, Paris and Tokyo lookups', findCuratedHotels('New York, USA').length === 1 && findCuratedHotels('Paris, France').length === 1 && findCuratedHotels('Tokyo, Japan').length === 2, 'US, Europe and Japan city searches must return matching records');
check('major commercial hub hotel records', ['hyatt-regency-seattle','conrad-hong-kong','trident-bandra-kurla-mumbai','grand-intercontinental-seoul-parnas','zurich-marriott-hotel','fairmont-copley-plaza-boston'].every(id => hotelDirectory.includes('id:"' + id + '"')), 'Seattle, Hong Kong, Mumbai, Seoul, Zurich and Boston must have source-backed hotel entries');
check('commercial hub city lookups', ['Seattle','Hong Kong','Mumbai','Seoul','Zurich','Boston'].every(city => findCuratedHotels(city).length === 1), 'commercial hub searches must return their curated hotel records in-app');
check('Abu Dhabi financial district hotels', findCuratedHotels('Abu Dhabi, UAE').length === 2, 'Abu Dhabi Global Market / Al Maryah Island must return both official hotel entries');
check('honest curated hotel source note', hotels.includes('Hotels in the KAVESO global business directory') && hotels.includes('Directory entries link to hotel, operator or destination references.'), 'hotel listings must not claim every source is a hotel-owned page');
check('curated hotels render on live lookup failure', /renderCuratedHotels\(panel, query\)/.test(hotels), 'the in-app results panel must show curated records when live providers fail');
check('curated city results render before network lookup', /const curatedVisibleImmediately=renderCuratedHotels\(panel, query\);[\s\S]*?(?:fetch|fetchWithTimeout)\("\/api\/nearby-hotels\?"/.test(hotels), 'known city listings must appear in the results panel without waiting for external map services');
check('live results preserve curated directory records', /filter\(h=>!findCuratedHotels\(query\)\.some\(curated=>curated\.name\.toLocaleLowerCase\(\)\.trim\(\)===h\.name\.toLocaleLowerCase\(\)\.trim\(\)\)\)/.test(hotels) && /nearby-curated-additions/.test(hotels), 'live map results must not replace source-backed KAVESO hotel records');
check('shopping mall directory module', /shopping-malls\.js/.test(hotels), 'nearby hotel search must load the mall directory');
const malls = readFileSync(new URL('../src/shopping-malls.js', import.meta.url), 'utf8');
check('Park Mall Sétif seed', /park-mall-setif/.test(malls), 'the verified Park Mall Sétif record must be present');
check('mall coordinates used for hotel search', /findShoppingMall\(query\)/.test(hotels) && /matchedMall\.lat/.test(hotels), 'known mall coordinates must take precedence over generic geocoding');

// The hotel search must sit immediately after the company result surfaces, not inside cards or filters.
const cardsPosition = html.indexOf('id="cards"');
const savedPosition = html.indexOf('id="savedCompanyPanel"');
const smartPosition = html.indexOf('id="smartDiscoveryResults"');
const hotelGroupPosition = html.indexOf('id="hotelSearchGroup"');
const filtersPosition = html.indexOf('class="filters directory-controls"');
check('hotel search follows company results', cardsPosition >= 0 && savedPosition > cardsPosition && smartPosition > savedPosition && hotelGroupPosition > smartPosition && filtersPosition > hotelGroupPosition, 'hotel search must follow cards, saved companies and smart results, before directory filters');
check('hotel search starts hidden until a company or specialization is chosen', /const shouldShow=Boolean\(selectedCompany\|\|activeSubcategory\);[\s\S]*?hotelSearchGroup\.hidden=!shouldShow/.test(html), 'hotel search must appear after a company or specialization selection');
check('Alibaba hotel search uses headquarters city', /hotelCompanyLocations=\{[\s\S]*?'Alibaba Group':'Hangzhou, China'/.test(html), 'Alibaba Group hotel lookup must use Hangzhou rather than only the country');
check('company selection reveals and pre-fills the external hotel search', /data-select-company[\s\S]*?selectedCompany=hotelCompanyButton\.dataset\.selectCompany[\s\S]*?draw\(\)[\s\S]*?hotelLocationInput\?\.focus/.test(html), 'selecting a company must reveal and focus the separate hotel search');
check('hotel actions are not duplicated within company cards', /data-company-map href=/.test(directoryScript) && /data-nearby-hotels="'\+esc\(c\[0\]\)/.test(directoryScript) && /company-location-actions[\s\S]*?data-nearby-hotels/.test(directoryScript), 'each generated company card must render one nearby-hotels button in the same action row as company location; company information is optional when no official website is known');
check('company headquarters lookup map', /hotelCompanyLocations=\{[\s\S]*?Microsoft':'Redmond, United States'[\s\S]*?Siemens':'Munich, Germany'[\s\S]*?Alibaba Group':'Hangzhou, China'[\s\S]*?Amazon':'Seattle, United States'/.test(html), 'selected company must resolve to its configured headquarters or principal hub');
check('company hotel search uses mapped city before country', /hotelLocationInput\.value=knownLocation\|\|companyFallback/.test(html) && /const companyFallback=company\?\[company\[4\],company\[2\]\]\.filter\(Boolean\)\.join\(', '\):selectedCompany/.test(html), 'company lookup must prefer a configured headquarters and otherwise use the company city and country');
const companyBlock = html.match(/let companies=\[([\s\S]*?)\n \];/);
const locationBlock = html.match(/const hotelCompanyLocations=\{([\s\S]*?)\n  \};/);
const companyNames = companyBlock ? [...companyBlock[1].matchAll(/^\s*\["([^"]+)"/gm)].map(match => match[1]) : [];
const mappedCompanyNames = locationBlock ? [...locationBlock[1].matchAll(/'([^']+)':/g)].map(match => match[1]) : [];
check('all public companies have a hotel location hint', companyNames.length > 0 && companyNames.every(name => mappedCompanyNames.includes(name)), 'every company card must resolve to a city/country hint for nearby hotel search');
check('hotel search panel receives results in place', /data-hotel-results hidden aria-live="polite"/.test(html) && /querySelector\("\[data-hotel-results\]"\)/.test(hotels), 'hotel results must render in the dedicated result panel');
check('hotel endpoint health response is machine-readable', /health === "1"[\s\S]*?status: "ok"[\s\S]*?service: "KAVESO nearby hotels"/.test(hotelApi), 'health route must identify the live hotel service');

check('Frankfurt commercial hotel lookup', findCuratedHotels('Frankfurt, Germany').length === 2, 'Frankfurt must return both Sofitel Frankfurt Opera and Frankfurt Marriott Hotel listings');
check('Riyadh financial district hotel lookup', findCuratedHotels('Riyadh, Saudi Arabia').length === 1, 'Riyadh must return the KAFD hotel listing');
check('Doha West Bay hotel lookup', findCuratedHotels('Doha, Qatar').length === 1, 'Doha must return the West Bay hotel listing');
check('Toronto commercial hotel lookup', findCuratedHotels('Toronto, Canada').length === 1, 'Toronto must return the Kimpton Saint George listing');
check('hotel result panel supports accessible live updates', /aria-live",\s*"polite"/.test(hotels) && /data-hotel-results/.test(hotels), 'hotel search results must update in an accessible in-page panel');
check('hotel result panel exposes direct map fallbacks', /Google Maps — hotels near this location/.test(hotels) && /openstreetmap\.org\/search\?query=/.test(hotels), 'visitors must retain map search links if hotel APIs return no records');
check('hotel records are not falsely labelled verified', !hotels.includes('KAVESO verified directory listings'), 'source-linked directory records must not be presented as independently verified properties');
check('hotel search handles keyboard submission', /hotelLocationSearch[\s\S]*?event\.key === "Enter"[\s\S]*?searchNearbyHotelsBtn/.test(hotels), 'pressing Enter in the hotel location field must submit the search');
console.log('KAVESO feature integrity checks passed.');
