import assert from 'node:assert/strict';
import { curatedHotels, findCuratedHotels } from '../src/hotel-directory.js';

assert.equal(curatedHotels.length, 38, 'The curated hotel catalogue must contain exactly 38 source-referenced records after the verified Guangzhou expansion.');

const ids = curatedHotels.map(hotel => hotel.id);
assert.equal(new Set(ids).size, ids.length, 'Hotel IDs must be unique.');

for (const hotel of curatedHotels) {
  assert.ok(hotel.name && hotel.city && hotel.country && hotel.address, 'Every hotel needs a name, city, country and address: ' + hotel.id);
  assert.ok(/^https:\/\//i.test(hotel.website), 'Every hotel needs an HTTPS website: ' + hotel.id);
  assert.ok(/^https:\/\//i.test(hotel.source), 'Every hotel needs an HTTPS provenance link: ' + hotel.id);
}

for (const city of ['Dubai','Singapore','London','Shanghai','Shenzhen','Guangzhou','Beijing','New York','Paris','Tokyo','Seattle','Hong Kong','Mumbai','Seoul','Zurich','Boston','Frankfurt','Riyadh','Doha','Toronto','Sydney','Abu Dhabi','Sétif','El Eulma']) {
  assert.ok(findCuratedHotels(city).length > 0, 'Expected hotel lookup for ' + city);
}


assert.equal(findCuratedHotels('Shenzhen').length, 2, 'Shenzhen must expose both source-referenced Futian and Nanshan business-district hotels.');
assert.equal(findCuratedHotels('Guangzhou').length, 2, 'Guangzhou must expose two source-referenced Tianhe / Zhujiang New Town business-district hotels.');

assert.equal(findCuratedHotels('Sydney').length, 3, 'Sydney must expose all three source-referenced business-hub hotels.');
assert.equal(findCuratedHotels('Abu Dhabi').length, 2, 'Abu Dhabi must expose two ADGM / Al Maryah business-district hotels.');
assert.equal(findCuratedHotels('Tokyo').length, 2, 'Tokyo must expose both source-referenced business-hub hotels.');
assert.equal(findCuratedHotels('Sétif').length, 1, 'Sétif must retain exactly one curated hotel.');
assert.equal(findCuratedHotels('El Eulma').length, 1, 'El Eulma must retain exactly one curated hotel.');

console.log('KAVESO curated hotel directory integrity checks passed (' + curatedHotels.length + ' records across 24 city lookups).');
