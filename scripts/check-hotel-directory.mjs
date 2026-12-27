import assert from 'node:assert/strict';
import { curatedHotels, findCuratedHotels } from '../src/hotel-directory.js';

assert.equal(curatedHotels.length, 47, 'The curated hotel catalogue must contain exactly 47 source-referenced records, including the five newly added Algeria hotel records.');

const ids = curatedHotels.map(hotel => hotel.id);
assert.equal(new Set(ids).size, ids.length, 'Hotel IDs must be unique.');

for (const hotel of curatedHotels) {
  assert.ok(hotel.name && hotel.city && hotel.country && hotel.address, 'Every hotel needs a name, city, country and address: ' + hotel.id);
  assert.ok(/^https:\/\//i.test(hotel.website), 'Every hotel needs an HTTPS website: ' + hotel.id);
  assert.ok(/^https:\/\//i.test(hotel.source), 'Every hotel needs an HTTPS provenance link: ' + hotel.id);
}

for (const city of ['Dubai','Singapore','London','Shanghai','Shenzhen','Guangzhou','Beijing','New York','Paris','Tokyo','Seattle','Hong Kong','Mumbai','Seoul','Zurich','Boston','Frankfurt','Riyadh','Doha','Toronto','Sydney','Abu Dhabi','Sétif','El Eulma','Annaba','Algiers','Constantine']) {
  assert.ok(findCuratedHotels(city).length > 0, 'Expected hotel lookup for ' + city);
}


assert.equal(findCuratedHotels('Singapore').length, 4, 'Singapore must expose four source-referenced central business-district hotels.');
assert.equal(findCuratedHotels('London').length, 3, 'London must expose three source-referenced City and Canary Wharf business-district hotels.');
assert.equal(findCuratedHotels('Frankfurt').length, 2, 'Frankfurt must expose two source-referenced business-district hotels.');
assert.equal(findCuratedHotels('DIFC, Dubai').length, 3, 'DIFC searches must resolve Dubai business-district hotels.');
assert.equal(findCuratedHotels('Samsung Electronics, Dubai, United Arab Emirates').length, 3, 'Company-card searches containing a business name and Dubai location must still resolve city hotels.');
assert.equal(findCuratedHotels('Apple Inc, Singapore, Singapore').length, 4, 'Company-card searches containing a business name and Singapore location must still resolve city hotels.');
assert.equal(findCuratedHotels('Canary Wharf').length, 3, 'Canary Wharf searches must resolve London business-district hotels.');
assert.equal(findCuratedHotels('Marina Bay').length, 4, 'Marina Bay searches must resolve Singapore business-district hotels.');
assert.equal(findCuratedHotels('Lujiazui').length, 4, 'Lujiazui searches must resolve Shanghai financial-district hotels.');
assert.equal(findCuratedHotels('Futian').length, 2, 'Futian searches must resolve Shenzhen business-district hotels.');
assert.equal(findCuratedHotels('Tianhe').length, 2, 'Tianhe searches must resolve Guangzhou business-district hotels.');
assert.equal(findCuratedHotels('KAFD').length, 1, 'KAFD searches must resolve Riyadh financial-district hotels.');

assert.equal(findCuratedHotels('Shenzhen').length, 2, 'Shenzhen must expose both source-referenced Futian and Nanshan business-district hotels.');
assert.equal(findCuratedHotels('Guangzhou').length, 2, 'Guangzhou must expose two source-referenced Tianhe / Zhujiang New Town business-district hotels.');

assert.equal(findCuratedHotels('Sydney').length, 3, 'Sydney must expose all three source-referenced business-hub hotels.');
assert.equal(findCuratedHotels('Abu Dhabi').length, 2, 'Abu Dhabi must expose two ADGM / Al Maryah business-district hotels.');
assert.equal(findCuratedHotels('Tokyo').length, 2, 'Tokyo must expose both source-referenced business-hub hotels.');
assert.equal(findCuratedHotels('Annaba').length, 2, 'Annaba must expose the two official city-centre business hotels.');
assert.equal(findCuratedHotels('عنابة').length, 2, 'Arabic Annaba searches must resolve both hotels.');
assert.equal(findCuratedHotels('Sheraton Annaba Hotel').length, 1, 'Direct hotel-name searches must return only the matching hotel.');
assert.equal(findCuratedHotels('Hôtel Seybouse International').length, 1, 'Accented direct hotel-name searches must resolve one matching record.');
assert.equal(findCuratedHotels('عَنَّابَة').length, 2, 'Arabic searches with diacritics must resolve Annaba hotels.');
assert.equal(findCuratedHotels('Boulevard Victor Hugo, 123').length, 1, 'A sufficiently specific hotel address search must resolve its matching record.');
assert.equal(findCuratedHotels('Algiers').length, 2, 'Algiers must expose the two source-referenced business and airport hotels.');
assert.equal(findCuratedHotels('الجزائر').length, 2, 'Arabic Algiers searches must resolve both hotels.');
assert.equal(findCuratedHotels('Constantine').length, 1, 'Constantine must expose its source-referenced Marriott business hotel.');
assert.equal(findCuratedHotels('قسنطينة').length, 1, 'Arabic Constantine searches must resolve its hotel.');
assert.ok(findCuratedHotels('Annaba').some(hotel => hotel.source.includes('marriott.com')), 'Annaba results must retain the official Sheraton source.');
assert.ok(findCuratedHotels('Annaba').some(hotel => hotel.source.includes('hotel-seybouse.dz')), 'Annaba results must retain the official Seybouse source.');
assert.equal(findCuratedHotels('Sétif').length, 1, 'Sétif must retain exactly one curated hotel.');
assert.equal(findCuratedHotels('El Eulma').length, 1, 'El Eulma must retain exactly one curated hotel.');

console.log('KAVESO curated hotel directory integrity checks passed (' + curatedHotels.length + ' records across 27 city lookups).');
