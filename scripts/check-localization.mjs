import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const backend = readFileSync(new URL('../src/backend.js', import.meta.url), 'utf8');
const requiredLocales = ['en', 'ar', 'fr', 'es', 'de', 'pt', 'zh', 'tr', 'it', 'ru', 'ja'];

assert.match(html, /const languageCatalog\s*=\s*\{/, 'Language catalog is missing');
const catalogStart = html.indexOf('const languageCatalog');
const catalogEnd = html.indexOf('const languageStatus', catalogStart);
const catalog = html.slice(catalogStart, catalogEnd);
for (const locale of requiredLocales) {
  const declaration = locale === 'en'
    ? /\ben\s*:\s*\{name:/
    : new RegExp('\\b' + locale + '\\s*:\\s*\\{name:');
  assert.match(catalog, declaration, `Missing language catalog: ${locale}`);
  if (locale !== 'en') {
    const start = catalog.search(declaration);
    const nextLocale = requiredLocales.slice(requiredLocales.indexOf(locale) + 1).map(code => {
      const match = catalog.slice(start + 1).search(new RegExp('\\b' + code + '\\s*:\\s*\\{name:'));
      return match < 0 ? -1 : start + 1 + match;
    }).filter(position => position >= 0).sort((a, b) => a - b)[0] ?? catalog.length;
    const localeBlock = catalog.slice(start, nextLocale);
    assert.ok(localeBlock.includes("'Search':"), `Search translation missing for ${locale}`);
    assert.ok(localeBlock.includes("'Notifications':"), `Notifications translation missing for ${locale}`);
  }
}
assert.match(html, /MutationObserver/, 'Dynamic translation observer is missing');
assert.match(html, /characterData:\s*true/, 'Dynamic text-node observation is missing');
assert.match(html, /attributeFilter:\s*\[['"]placeholder['"]/, 'Dynamic form-attribute observation is missing');
assert.match(html, /kaveso-language/, 'Language preference persistence is missing');
assert.match(backend, /function formatMoney\(/, 'Locale-aware currency formatter is missing');
assert.match(backend, /function formatDate\(/, 'Locale-aware date formatter is missing');

console.log(`KAVESO localization checks passed for ${requiredLocales.length} locales.`);
