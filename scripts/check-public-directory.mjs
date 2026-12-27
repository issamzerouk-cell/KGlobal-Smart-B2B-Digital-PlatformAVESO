import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const migration = readFileSync(new URL('../supabase/migrations/20261222_public_directory.sql', import.meta.url), 'utf8');
const backend = readFileSync(new URL('../src/backend.js', import.meta.url), 'utf8');
const seed = readFileSync(new URL('../supabase/public-directory-seed.sql', import.meta.url), 'utf8');
const directoryUi = readFileSync(new URL('../public/js/directory.js', import.meta.url), 'utf8');

function check(name, condition) {
  assert.ok(condition, '[KAVESO directory guard] ' + name);
  console.log('✓ ' + name);
}

check('versioned public directory table', /create table if not exists public\.public_directory/i.test(migration));
for (const column of ['name text not null', 'industry text not null', 'country text not null', 'website text', 'source_url text not null unique', 'tags text[]', 'is_active boolean']) {
  check('directory column: ' + column, migration.toLowerCase().includes(column));
}
check('full-text index', /public_directory_name_idx[\s\S]*?using gin \(to_tsvector/i.test(migration));
check('public read-only policy', /for select to anon, authenticated using \(is_active = true\)/i.test(migration));
check('public write permissions revoked', /revoke insert, update, delete, truncate, references, trigger[\s\S]*?from anon, authenticated/i.test(migration));
check('repeat-safe seed upsert', /on conflict \(source_url\) do update/i.test(migration));
check('starter seed stays aligned', /insert into public\.public_directory/i.test(seed) && /on conflict \(source_url\) do update/i.test(seed));
check('backend reads public directory', /from\('public_directory'\)[\s\S]*?\.eq\('is_active', true\)/i.test(backend));
check('bundled fallback remains available', /publicCompanies = PUBLIC_COMPANIES/i.test(backend));
check('hotel lookup defaults to company city and country, not company name', /const companyFallback=company\?\[company\[4\],company\[2\]\]\.filter\(Boolean\)\.join\(', '\):selectedCompany/.test(directoryUi));

console.log('KAVESO public directory checks passed.');
