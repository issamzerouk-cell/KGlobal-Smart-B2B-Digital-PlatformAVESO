import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const backend = readFileSync(new URL('../src/backend.js', import.meta.url), 'utf8');
const requiredLocales = ['en', 'ar', 'fr', 'es', 'de', 'pt', 'zh', 'tr', 'it', 'ru', 'ja'];

assert.match(html, /const languageCatalog\s*=\s*\{/, 'Language catalog is missing');
for (const locale of requiredLocales) {
  const patterns = locale === 'en'
    ? [/\ben\s*:\s*\{name:/]
    : [new RegExp('(?:^|\\n)\\s*' + locale + '\\s*:\\s*\\{name:'), new RegExp('languageCatalog\\.' + locale + '=\\{name:')];
  let match = null;
  for (const pattern of patterns) {
    match = pattern.exec(html);
    if (match) break;
  }
  assert.ok(match, `Missing language catalog: ${locale}`);
  if (locale !== 'en') assert.ok(html.includes(`Object.assign(languageCatalog.${locale}.strings,`), `Missing extended translations: ${locale}`);
}
assert.ok(html.includes("'Search':") && html.includes("'Notifications':"), 'Core translation keys are missing');
assert.match(html, /MutationObserver/, 'Dynamic translation observer is missing');
assert.match(html, /characterData:\s*true/, 'Dynamic text-node observation is missing');
assert.match(html, /attributeFilter:\s*\[['"]placeholder['"]/, 'Dynamic form-attribute observation is missing');
assert.match(html, /kaveso-language/, 'Language preference persistence is missing');
assert.match(backend, /function formatMoney\(/, 'Locale-aware currency formatter is missing');
assert.match(backend, /function formatDate\(/, 'Locale-aware date formatter is missing');
assert.ok(backend.includes('recoveryRequested = false;') && backend.includes('if (resetForm) resetForm.hidden = true;'), 'Authentication mode must close the password recovery form');
assert.match(backend, /readAuthReturn\(\)\.catch\(/, 'Authentication callback failures must be handled without an unhandled rejection');
assert.match(backend, /Could not process this authentication link/, 'Authentication callback fallback message is missing');
assert.ok(backend.includes('!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)'), 'Password recovery must enforce letter and number requirements');

const ids = [...html.matchAll(/\bid\s*=\s*["']([^"']+)["']/g)].map(match => match[1]);
assert.equal(new Set(ids).size, ids.length, 'Duplicate HTML id attributes found');
const idSet = new Set(ids);
const internalTargets = [...html.matchAll(/\bhref\s*=\s*["']#([^"']+)["']/g)].map(match => match[1]).filter(Boolean);
const missingTargets = internalTargets.filter(target => !idSet.has(target));
assert.deepEqual(missingTargets, [], 'Internal navigation links point to missing elements');


console.log(`KAVESO localization checks passed for ${requiredLocales.length} locales.`);
