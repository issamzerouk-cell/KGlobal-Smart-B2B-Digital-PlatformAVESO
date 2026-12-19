import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const backend = readFileSync(new URL('../src/backend.js', import.meta.url), 'utf8');
const requiredLocales = ['en', 'ar', 'fr', 'es', 'de', 'pt', 'zh', 'tr', 'it', 'ru', 'ja'];

for (const locale of requiredLocales) {
  assert.match(html, new RegExp('languageCatalog\\.' + locale + '\\s*='), `Missing language catalog: ${locale}`);
}
assert.match(html, /MutationObserver/, 'Dynamic translation observer is missing');
assert.match(html, /characterData:\s*true/, 'Dynamic text-node observation is missing');
assert.match(html, /attributeFilter:\s*\[['"]placeholder['"]/, 'Dynamic form-attribute observation is missing');
assert.match(html, /kaveso-language/, 'Language preference persistence is missing');
assert.match(backend, /function formatMoney\(/, 'Locale-aware currency formatter is missing');
assert.match(backend, /function formatDate\(/, 'Locale-aware date formatter is missing');

const expectedTranslationTerms = ['Search', 'Sign in', 'Notifications'];
for (const locale of requiredLocales.filter(code => code !== 'en')) {
  const catalogStart = html.indexOf(`languageCatalog.${locale}=`);
  const catalogEnd = html.indexOf(';', catalogStart);
  const catalog = html.slice(catalogStart, catalogEnd < 0 ? catalogStart + 12000 : catalogEnd);
  const extensionStart = html.indexOf(`Object.assign(languageCatalog.${locale}.strings,`);
  const extensionEnd = extensionStart < 0 ? -1 : html.indexOf(');', extensionStart);
  const extension = extensionEnd < 0 ? '' : html.slice(extensionStart, extensionEnd + 2);
  const combined = catalog + extension + html.slice(html.indexOf('const languageSelect'));
  for (const term of expectedTranslationTerms) {
    assert.ok(combined.includes(term), `Missing expected source term "${term}" for locale ${locale}`);
  }
}

console.log(`KAVESO localization checks passed for ${requiredLocales.length} locales.`);
