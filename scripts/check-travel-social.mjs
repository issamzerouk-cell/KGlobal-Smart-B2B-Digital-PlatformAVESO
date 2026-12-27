import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const social = readFileSync(new URL('../src/travel-social.js', import.meta.url), 'utf8');
const backend = readFileSync(new URL('../src/backend.js', import.meta.url), 'utf8');
const hotels = readFileSync(new URL('../src/nearby-hotels.js', import.meta.url), 'utf8');
const translations = readFileSync(new URL('../public/js/language.js', import.meta.url), 'utf8');
const migration = readFileSync(new URL('../supabase/migrations/20261226_travel_social_pi_foundation.sql', import.meta.url), 'utf8');
const approve = readFileSync(new URL('../api/payments/approve.js', import.meta.url), 'utf8');
const complete = readFileSync(new URL('../api/payments/complete.js', import.meta.url), 'utf8');
const recover = readFileSync(new URL('../api/payments/recover.js', import.meta.url), 'utf8');

for (const id of ['travel-community','travelPostForm','travelTripForm','travelBookingForm','travelFeed','travelTripsList','travelBookingRequests','ownerTravelRequestsPanel','ownerTravelRequestsList']) {
  assert.ok(html.includes('id="' + id + '"'), 'Travel interface must contain #' + id);
}
assert.ok(html.includes('/src/travel-social.js'), 'Travel community module must be loaded');
for (const table of ['kaveso_travel_profiles','kaveso_travel_follows','kaveso_trips','kaveso_travel_posts','kaveso_travel_comments','kaveso_travel_likes','kaveso_travel_booking_requests','kaveso_pi_travel_payments']) {
  assert.ok(migration.includes('public.' + table), 'Travel migration must define ' + table);
}
for (const locale of ['ar','fr','es','de','pt','zh','tr','it','ru','ja']) {
  assert.ok(translations.includes('languageCatalog.' + locale + '.strings'), 'Missing translation catalog for ' + locale);
  assert.ok(translations.includes('Travel together. Discover more.'), 'Travel headline translation key must exist');
}
assert.ok(social.includes("from('kaveso_travel_posts')") && social.includes("from('kaveso_trips')"), 'Social feed and trip planner must use Supabase');
assert.ok(social.includes("from('kaveso_travel_booking_requests')"), 'Hotel inquiry form must save requests');
assert.ok(social.includes('Choose a hotel before sending your request.'), 'Hotel requests must require a selected hotel');
assert.ok(social.includes('guests < 1 || guests > 30'), 'Hotel requests must validate guest count');
assert.ok(social.includes('finally {\n      button.disabled = false;\n    }'), 'Hotel request submit button must recover after network errors');
assert.ok(hotels.includes('data-hotel-request') && social.includes("closest('[data-hotel-request]')"), 'Hotel search results must link to the request form');
assert.ok(social.includes('window.Pi.createPayment'), 'Quoted hotel requests must use Pi SDK checkout');
assert.ok(social.includes("fetch('/api/payments/approve'") && social.includes("fetch('/api/payments/complete'"), 'Pi checkout must use server approval and completion');
assert.ok(!social.includes('.innerHTML'), 'User-generated travel content must not be inserted with innerHTML');
assert.ok(approve.includes('payment.user_uid !== session.piUid'), 'Payment approval must bind Pi payment to verified user');
assert.ok(approve.includes('request.quoted_amount') && approve.includes('request.quoted_currency'), 'Payment approval must validate supplier quote on server');
assert.ok(complete.includes('transaction_verified') && complete.includes('developer_completed'), 'Payment completion must require Pi server and blockchain verification');
assert.ok(complete.includes("payment_status: 'paid'"), 'Travel request can be marked paid only after verified Pi completion');
assert.ok(complete.includes('bookingError || !booking'), 'Pi completion must fail safely when the hotel request status cannot be synchronized');
assert.ok(complete.includes('record.status === \'completed\' && record.txid === txid'), 'Pi completion retries must reconcile the hotel request without charging again');
assert.ok(approve.includes('bookingError || !booking'), 'Pi approval must not report success when the hotel request status update fails');
assert.ok(recover.includes('transaction_verified') && recover.includes('developer_completed'), 'Incomplete payments must be recovered only after Pi verification');
assert.ok(migration.includes('KAVESO owner manages travel quotes'), 'Only the designated KAVESO owner can manage hotel quotes');
assert.ok(backend.includes('loadOwnerTravelRequests') && backend.includes('data-save-travel-quote'), 'Owner must have a working supplier quote desk');
console.log('KAVESO travel and social integrity checks passed.');
