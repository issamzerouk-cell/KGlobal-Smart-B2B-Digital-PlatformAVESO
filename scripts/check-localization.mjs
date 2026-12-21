import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const workflow = readFileSync(new URL('../.github/workflows/build.yml', import.meta.url), 'utf8');
const packageJson = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
for (const [name, version] of Object.entries({ '@vitejs/plugin-react': '6.3.1', 'vite': '8.4.4', 'react': '19.3.1', 'react-dom': '19.3.1', 'lucide-react': '1.94.0', '@supabase/supabase-js': '2.120.1' })) {
  assert.equal(packageJson.dependencies[name], version, `Direct dependency ${name} must remain pinned to the CI-verified version`);
}
assert.match(workflow, /actions\/checkout@v5/, 'Checkout action must use a Node.js 24-compatible release');
assert.match(workflow, /actions\/setup-node@v6/, 'Setup Node action must use a Node.js 24-compatible release');
const backend = readFileSync(new URL('../src/backend.js', import.meta.url), 'utf8');

const viteConfig = readFileSync(new URL('../vite.config.js', import.meta.url), 'utf8');
const piAuth = readFileSync(new URL('../src/pi-auth.js', import.meta.url), 'utf8');
const piSession = readFileSync(new URL('../api/auth/pi-session.js', import.meta.url), 'utf8');
const piIdentityMigration = readFileSync(new URL('../supabase/migrations/20261220_pi_identity_links.sql', import.meta.url), 'utf8');
const subscriptionOwnerMigration = readFileSync(new URL('../supabase/migrations/20261220_subscription_request_owner.sql', import.meta.url), 'utf8');
const hasSearchableLanguagePicker = /id="languageToggle"/.test(html) && /id="languagePanel"/.test(html);
const hasNativeLanguageSelect = /<select\\b[^>]*id="languageSelect"/.test(html);
assert.ok(hasSearchableLanguagePicker || hasNativeLanguageSelect, 'A searchable language picker or native language selector must be present');
if (hasSearchableLanguagePicker) {
  assert.doesNotMatch(html, /\\.language-picker\\s*,\\s*\\.language-toggle\\s*,\\s*\\.language-panel\\s*,\\s*\\.language-options\\s*,\\s*\\.language-option\\s*,\\s*\\.language-empty\\s*\\{\\s*display\\s*:\\s*none\\s*!important/i, 'Language picker controls must not be globally hidden');
  assert.match(html, /\\.language-picker\\s*\\{\\s*display\\s*:\\s*block\\s*!important/i, 'Searchable language picker must remain visible');
}
if (hasNativeLanguageSelect) {
  for (const [code, name] of [['en', 'English'], ['ar', 'العربية'], ['fr', 'Français'], ['es', 'Español'], ['de', 'Deutsch'], ['pt', 'Português'], ['zh', '简体中文'], ['tr', 'Türkçe'], ['it', 'Italiano'], ['ru', 'Русский'], ['ja', '日本語']]) {
    assert.match(html, new RegExp('<option\\s+value="' + code + '">' + name.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\\\assert.match(html, /id="languageToggle"/, 'Searchable language picker toggle is missing');
assert.match(html, /id="languagePanel"/, 'Searchable language picker panel is missing');
assert.doesNotMatch(html, /\.language-picker\s*,\s*\.language-toggle\s*,\s*\.language-panel\s*,\s*\.language-options\s*,\s*\.language-option\s*,\s*\.language-empty\s*\{\s*display\s*:\s*none\s*!important/i, 'Language picker controls must not be globally hidden');
assert.match(html, /\.language-picker\s*\{\s*display\s*:\s*block\s*!important/i, 'Searchable language picker must remain visible');') + '<\\/option>'), `Native language selector is missing ${code}`);
  }
}
assert.match(html, /id="piLoginBtn"/, 'Pi sign-in button is missing from the account dialog');
assert.match(html, /src="\/src\/pi-auth.js"/, 'Pi authentication module is not loaded');
assert.match(backend, /kaveso-language-changed/, 'Locale-sensitive dashboards must refresh after a language change');
assert.match(backend, /kaveso-pi-session/, 'Backend must accept only the verified Pi session event');
assert.match(piAuth, /window\.Pi\.authenticate/, 'Pi SDK authentication handler is missing');
assert.match(piSession, /https:\/\/api\.minepi\.com\/v2\/me/, 'Server must verify the Pi identity with the official API');
assert.match(viteConfig, /process\.env\.SUPABASE_URL/, 'Vite must read Vercel-injected Supabase URL variables');
assert.match(viteConfig, /process\.env\.SUPABASE_ANON_KEY/, 'Vite must read Vercel-injected public anon-key variables');
assert.match(piIdentityMigration, /enable row level security/i, 'Pi identity mapping must have RLS enabled');
assert.match(subscriptionOwnerMigration, /public\.is_kaveso_app_owner\(\)/, 'Subscription request review must be restricted to the registered KAVESO owner');
assert.match(subscriptionOwnerMigration, /grant select, update \(status\) on public\.subscription_requests to authenticated/i, 'Authenticated users must only receive the intended subscription status update grant');

const ownerMigration = readFileSync(new URL('../supabase/migrations/20261219_company_review_admin.sql', import.meta.url), 'utf8');
const notificationMigration = readFileSync(new URL('../supabase/migrations/20261219_kaveso_notifications.sql', import.meta.url), 'utf8');
const auditMigration = readFileSync(new URL('../supabase/migrations/20261219_owner_audit_log.sql', import.meta.url), 'utf8');
const ownerSetupMigration = readFileSync(new URL('../supabase/dual-currency-payments-migration.sql', import.meta.url), 'utf8');
const ownerLinkScript = readFileSync(new URL('../supabase/operations/link_kaveso_owner.sql', import.meta.url), 'utf8');
const publicDirectorySeed = readFileSync(new URL('../supabase/public-directory-seed.sql', import.meta.url), 'utf8');
const releaseReadinessSql = readFileSync(new URL('../supabase/operations/check_release_readiness.sql', import.meta.url), 'utf8');
const monetizationMigration = readFileSync(new URL('../supabase/monetization-plans-migration.sql', import.meta.url), 'utf8');
const revenueMigration = readFileSync(new URL('../supabase/revenue-channels-migration.sql', import.meta.url), 'utf8');
const revenueSetupGuide = readFileSync(new URL('../supabase/REVENUE_SETUP.md', import.meta.url), 'utf8');
const baseSchema = readFileSync(new URL('../supabase/schema.sql', import.meta.url), 'utf8');
const companyManagementMigration = readFileSync(new URL('../supabase/company-management-migration.sql', import.meta.url), 'utf8');
const requiredLocales = ['en', 'ar', 'fr', 'es', 'de', 'pt', 'zh', 'tr', 'it', 'ru', 'ja'];

for (const table of ['profiles', 'companies', 'products', 'trade_inquiries']) {
  assert.ok(companyManagementMigration.includes(`alter table public.${table} enable row level security;`), `Company management migration must explicitly enable RLS on ${table}`);
}
assert.ok(companyManagementMigration.includes("to_regprocedure('public.is_kaveso_app_owner()')") && companyManagementMigration.includes("execute 'select public.is_kaveso_app_owner()' into is_app_owner;") && companyManagementMigration.includes('if not is_app_owner then'), 'Re-running company management migration must preserve owner-only verification authority when the owner helper exists');
assert.equal((companyManagementMigration.match(/create trigger protect_company_review_fields\n/g) || []).length, 1, 'Company management migration must create the review guard exactly once');
assert.ok(companyManagementMigration.includes('drop trigger if exists protect_company_review_fields_trigger on public.companies;') && companyManagementMigration.includes('create trigger protect_company_review_fields\n'), 'Company management migration must replace both legacy and owner-review trigger names to avoid duplicate guards');

assert.match(html, /id="accountBtn"[^>]*aria-controls="authBackdrop"/, 'Account entry button must be explicitly connected to the sign-in dialog');
assert.match(html, /id="signInForm"[^>]*onsubmit="return false;"/, 'Sign-in form must not fall back to a GET navigation when its handler is unavailable');
assert.match(html, /id="signUpForm"[^>]*onsubmit="return false;"/, 'Registration form must not fall back to a GET navigation when its handler is unavailable');
assert.match(html, /id="passwordResetForm"[^>]*onsubmit="return false;"/, 'Password-reset form must not fall back to a GET navigation when its handler is unavailable');
assert.match(backend, /kaveso_login_email/, 'Login email callback parameter must be restored');
assert.match(backend, /searchParams\.delete\('kaveso_login_email'\)/, 'Login email callback parameter must be removed from the address bar');
assert.ok(backend.includes(".from('profiles')") && backend.includes(".select('full_name')"), 'Signed-in dashboard must load the profile display name');
assert.ok(backend.includes('currentUser?.id !== user.id'), 'Profile lookup must ignore stale account responses');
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
assert.match(backend, /function safe\(value\)[\s\S]*?replace\(\/\[&<>\"'\]\/g/, 'Database and user-provided text must be HTML-escaped before rendering');
assert.match(backend, /function safeHttpUrl\(value\)[\s\S]*?if \(!\['http:', 'https:'\]\.includes\(url\.protocol\) \|\| url\.username \|\| url\.password\) return '';/, 'External links must reject unsafe protocols and credential-bearing URLs');
assert.ok(backend.includes("const website = safeHttpUrl(company.website);") && backend.includes("(website ? '<p><a href=\"' + safe(website)"), 'Owner review queue must hide invalid or unsafe company website links');
assert.ok(backend.includes('recoveryRequested = false;') && backend.includes('if (resetForm) resetForm.hidden = true;'), 'Authentication mode must close the password recovery form');
assert.match(backend, /if \(recovery\) \{[\s\S]*?if \(!supabase\) \{[\s\S]*?Password recovery is not available because account services are not configured/i, 'Recovery callbacks must fail safely when Supabase is not configured');
assert.match(backend, /await readAuthReturn\(\)[\s\S]*?const \{ data, error \} = await supabase\.auth\.getSession\(\)[\s\S]*?if \(error\) throw error[\s\S]*?We could not restore your sign-in session/i, 'Email callbacks must finish before the initial session read, and session failures must be handled');
assert.match(backend, /async function loadNotifications\(\) \{[\s\S]*?try \{[\s\S]*?kaveso_notifications[\s\S]*?\} catch \{[\s\S]*?Notifications could not be loaded/i, 'Notification refresh must handle interrupted network requests');
assert.match(backend, /const recipientUserId = currentUser\.id;[\s\S]*?\.eq\('recipient_user_id', recipientUserId\)[\s\S]*?if \(currentUser\?\.id !== recipientUserId\) return;/, 'A delayed notification response must not render after the signed-in account changes');
assert.match(backend, /async function loadMyCompanies\(\) \{[\s\S]*?const ownerUserId = currentUser\.id;[\s\S]*?\.eq\('owner_id', ownerUserId\)[\s\S]*?if \(currentUser\?\.id !== ownerUserId\) return;/, 'Company profile results must be discarded when the signed-in account changes');
assert.match(backend, /async function loadMyProducts\(\) \{[\s\S]*?const ownerUserId = currentUser\.id;[\s\S]*?if \(currentUser\?\.id !== ownerUserId\) return;[\s\S]*?if \(currentUser\?\.id !== ownerUserId\) return;/, 'Product loading must discard stale results across account switches');
assert.match(backend, /async function loadTradeInquiries\(\) \{[\s\S]*?const inquiryUserId = currentUser\.id;[\s\S]*?\.eq\('sender_id', inquiryUserId\)[\s\S]*?\.eq\('owner_id', inquiryUserId\)[\s\S]*?if \(currentUser\?\.id !== inquiryUserId\) return;[\s\S]*?if \(currentUser\?\.id !== inquiryUserId\) return;/, 'Trade inquiry sender and company ownership lookups must remain bound to the initiating account');
assert.match(backend, /async function loadPromotionDashboard\(\) \{[\s\S]*?const promotionUserId = currentUser\.id;[\s\S]*?\.eq\('user_id', promotionUserId\)[\s\S]*?if \(currentUser\?\.id !== promotionUserId\) return;[\s\S]*?if \(currentUser\?\.id !== promotionUserId\) return;/, 'Promotion request dashboards must discard stale results across account switches');
assert.match(backend, /async function loadOwnerCompanyReviews\(\) \{[\s\S]*?const reviewUserId = currentUser\.id;[\s\S]*?if \(currentUser\?\.id !== reviewUserId\) return;[\s\S]*?if \(ownerError \|\| !ownerRow \|\| ownerRow\.owner_user_id !== reviewUserId\) return;[\s\S]*?if \(currentUser\?\.id !== reviewUserId\) return;/, 'Owner verification queue must use its captured reviewer ID for both authorization and queue response checks');
assert.match(backend, /async function loadOwnerAuditLog\(\) \{[\s\S]*?const auditUserId = currentUser\.id;[\s\S]*?if \(currentUser\?\.id !== auditUserId\) return;[\s\S]*?ownerRow\.owner_user_id !== auditUserId[\s\S]*?if \(currentUser\?\.id !== auditUserId\) return;[\s\S]*?if \(currentUser\?\.id !== auditUserId\) return;/, 'Owner audit log must use a captured account ID across authorization, data retrieval and error handling');
assert.match(backend, /async function loadPromotionDashboard\(\) \{[\s\S]*?const promotionUserId = currentUser\.id;[\s\S]*?ownerPromotionRows = \[\];[\s\S]*?Owner access required\.[\s\S]*?if \(currentUser\?\.id !== promotionUserId\) return;[\s\S]*?if \(currentUser\?\.id !== promotionUserId\) return;[\s\S]*?if \(currentUser\?\.id !== promotionUserId\) return;/, 'Promotion dashboard must clear privileged owner data before authorization and bind every result to the same captured account ID');
assert.match(backend, /function showSession\(user\)[\s\S]*?const ownerReviewPanel = \$\('#ownerCompanyReviewPanel'\);[\s\S]*?ownerReviewPanel\.hidden = true;[\s\S]*?ownerPromotionRows = \[\];[\s\S]*?Owner access required\.[\s\S]*?ownerPricingPanel\.hidden = true;[\s\S]*?companyDialog\.style\.display = 'none';[\s\S]*?productDialog\.style\.display = 'none';[\s\S]*?inquiryDialog\.style\.display = 'none';[\s\S]*?activeInquiryCompanyId = null;/, 'Signing out must hide privileged panels, close account-specific dialogs and clear account-bound form state');
assert.match(backend, /let pricingUserId = null;[\s\S]*?pricingUserId = currentUser\.id;[\s\S]*?\.select\('owner_user_id'\)[\s\S]*?if \(currentUser\?\.id !== pricingUserId\) return;[\s\S]*?ownerRow\.owner_user_id !== pricingUserId[\s\S]*?if \(pricingUserId && currentUser\?\.id !== pricingUserId\) return;/, 'Owner pricing controls and errors must remain bound to the account that passed owner authorization');
assert.match(backend, /notificationList['"]\)\?\.addEventListener\('click', async event => \{[\s\S]*?try \{[\s\S]*?finally \{[\s\S]*?button\.disabled = false;/, 'Mark-as-read actions must recover from network failures and always re-enable the button');
assert.match(backend, /notificationList['"]\)\?\.addEventListener\('click'[\s\S]*?const notificationUserId = currentUser\.id;[\s\S]*?\.eq\('recipient_user_id', notificationUserId\)[\s\S]*?if \(currentUser\?\.id !== notificationUserId\) return;/, 'Single-notification read actions must be scoped to the initiating recipient session');
assert.match(backend, /notificationMarkAllRead['"]\)\?\.addEventListener\('click', async \(\) => \{[\s\S]*?try \{[\s\S]*?Connection interrupted\. Notifications could not be updated/i, 'Mark-all-read actions must handle rejected requests');
assert.match(backend, /notificationMarkAllRead['"]\)\?\.addEventListener[\s\S]*?const notificationUserId = currentUser\.id;[\s\S]*?\.eq\('recipient_user_id', notificationUserId\)[\s\S]*?if \(currentUser\?\.id !== notificationUserId\) return;/, 'Mark-all-read must be scoped to the initiating recipient session');
assert.match(backend, /async function loadTradeInquiries\(\) \{[\s\S]*?try \{[\s\S]*?Promise\.all\([\s\S]*?Connection interrupted\. Your business requests could not be loaded/i, 'Trade inquiry loading must handle rejected database/network requests');
assert.match(backend, /could not process this authentication link/i, 'Authentication callback fallback message is missing');
assert.match(backend, /if \(window\.history\?\.replaceState\) window\.history\.replaceState\(\{\}, document\.title, window\.location\.pathname\);\s*showPasswordRecovery\(\);/, 'Validated recovery tokens must be removed from the browser address before showing the reset form');
assert.match(ownerMigration, /create policy \"KAVESO owner can review all companies\"[\s\S]*?using \(public\.is_kaveso_app_owner\(\)\)/, 'Company review queue must be restricted to the registered KAVESO owner');
assert.match(ownerMigration, /new\.verification_status is distinct from old\.verification_status[\s\S]*?not public\.is_kaveso_app_owner\(\)/, 'Only the registered KAVESO owner may change verification status');
assert.match(notificationMigration, /alter table public\.kaveso_notifications enable row level security/i, 'Notifications must have row-level security enabled');
assert.match(notificationMigration, /using \(recipient_user_id = auth\.uid\(\)\)/, 'Notification reads must be restricted to their recipient');
assert.match(backend, /async function loadNotifications\(\)[\s\S]*?\.eq\('recipient_user_id', recipientUserId\)/, 'Notification reads must explicitly filter to the captured signed-in recipient as defense in depth');
assert.match(notificationMigration, /grant update \(is_read\) on public\.kaveso_notifications to authenticated/i, 'Users must only receive column-level permission to mark notifications as read');
assert.match(auditMigration, /using \(public\.is_kaveso_app_owner\(\)\)/, 'Owner audit log must be restricted to the registered owner');
assert.ok(backend.includes('!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)'), 'Password recovery must enforce letter and number requirements');

const ids = [...html.matchAll(/\bid\s*=\s*["']([^"']+)["']/g)].map(match => match[1]);
const labelForIds = new Set([...html.matchAll(/<label\b[^>]*\bfor=["']([^"']+)["']/gi)].map(match => match[1]));
const unnamedFields = [...html.matchAll(/<(?:input|textarea|select)\b[^>]*>/gi)].map(match => match[0]).filter(tag => {
  const id = tag.match(/\bid=["']([^"']+)["']/i)?.[1];
  return id && !labelForIds.has(id) && !/\baria-label\s*=/.test(tag);
});
assert.deepEqual(unnamedFields, [], 'Every static form field must have an associated label or accessible name');
assert.equal(new Set(ids).size, ids.length, 'Duplicate HTML id attributes found');
const idSet = new Set(ids);
const internalTargets = [...html.matchAll(/\bhref\s*=\s*["']#([^"']+)["']/g)].map(match => match[1]).filter(Boolean);
const missingTargets = internalTargets.filter(target => !idSet.has(target));
assert.deepEqual(missingTargets, [], 'Internal navigation links point to missing elements');



// Supabase browser configuration must use only the public URL and anon key.
assert.match(backend, /import\.meta\.env\.VITE_SUPABASE_URL/, 'Supabase URL must come from the public Vite environment');
assert.match(backend, /import\.meta\.env\.VITE_SUPABASE_ANON_KEY/, 'Browser Supabase client must use the public anon key');
assert.match(backend, /createClient\(url, anonKey\)/, 'Browser Supabase client must be initialized with the anon key, never an admin key');
assert.doesNotMatch(backend, /import\.meta\.env\.VITE_[A-Z0-9_]*(?:SERVICE_ROLE|SECRET|PRIVATE)/i, 'Service-role, secret or private keys must never be exposed through frontend environment variables');

console.log(`KAVESO localization checks passed for ${requiredLocales.length} locales.`);

assert.match(backend, /async function loadMyCompanies\(\) \{[\s\S]*?try \{[\s\S]*?\.from\('companies'\)[\s\S]*?catch \{[\s\S]*?Connection interrupted\. Your company profiles could not be loaded/i, 'My-company loading must handle rejected network/database requests');
assert.match(backend, /async function loadMyProducts\(\) \{[\s\S]*?try \{[\s\S]*?\.from\('companies'\)[\s\S]*?\.from\('products'\)[\s\S]*?catch \{[\s\S]*?Connection interrupted\. Your products could not be loaded/i, 'My-product loading must handle rejected company or product requests');

assert.match(backend, /async function loadOwnerCompanyReviews\(\) \{[\s\S]*?try \{[\s\S]*?\.from\('kaveso_app_owner'\)[\s\S]*?\.from\('companies'\)[\s\S]*?catch \{[\s\S]*?Connection interrupted\. The company review queue could not be loaded/i, 'Owner company review loading must handle rejected owner-check and queue requests');

assert.match(backend, /async function loadPromotionDashboard\(\) \{[\s\S]*?try \{[\s\S]*?\.from\('promotion_requests'\)[\s\S]*?\.from\('kaveso_app_owner'\)[\s\S]*?catch \{[\s\S]*?Connection interrupted\. Your service requests could not be loaded/i, 'Promotion dashboard must handle rejected customer, owner-check and owner-request calls');

assert.match(backend, /async function loadCompanies\(\) \{[\s\S]*?try \{[\s\S]*?\.from\('companies'\)[\s\S]*?\.from\('public_directory'\)[\s\S]*?catch \{[\s\S]*?publicCompanies = PUBLIC_COMPANIES;[\s\S]*?live company listings could not be refreshed/i, 'Public directory loading must fall back safely when database requests reject');

assert.match(backend, /async function loadOwnerAuditLog\(\) \{[\s\S]*?try \{[\s\S]*?\.from\('kaveso_app_owner'\)[\s\S]*?\.from\('kaveso_owner_audit_log'\)[\s\S]*?catch \{[\s\S]*?Connection interrupted\. Owner activity could not be loaded/i, 'Owner audit-log loading must handle rejected owner-check and audit queries');

assert.match(backend, /async function loadPricingPlans\(\) \{[\s\S]*?try \{[\s\S]*?\.from\('subscription_plans'\)[\s\S]*?\.from\('kaveso_app_owner'\)[\s\S]*?catch \{[\s\S]*?Subscription pricing could not be refreshed/i, 'Pricing loader must handle rejected plan and owner-registry requests');

assert.match(backend, /\[data-review-status\][\s\S]*?try \{[\s\S]*?\.from\('companies'\)[\s\S]*?Connection interrupted\. The company review could not be saved[\s\S]*?finally \{[\s\S]*?button\.disabled = false/i, 'Company review action must recover from rejected requests and always re-enable its button');
assert.match(backend, /\[data-review-status\][\s\S]*?const reviewActorId = currentUser\.id;[\s\S]*?if \(currentUser\?\.id !== reviewActorId\) return;/, 'Company review mutations must discard responses after the reviewing account changes');
assert.match(backend, /\[data-save-plan-price\][\s\S]*?try \{[\s\S]*?\.from\('subscription_plans'\)[\s\S]*?Connection interrupted\. The subscription price was not confirmed as saved[\s\S]*?finally \{[\s\S]*?button\.disabled = false/i, 'Plan price update must recover from rejected requests and always re-enable its button');
assert.match(backend, /\[data-save-plan-price\][\s\S]*?const pricingActorId = currentUser\.id;[\s\S]*?if \(currentUser\?\.id !== pricingActorId\) return;[\s\S]*?if \(currentUser\?\.id !== pricingActorId\) return;/, 'Subscription price mutations must remain bound to the account that initiated the owner action');

assert.match(backend, /kaveso-open-inquiry'[\s\S]*?try \{[\s\S]*?\.from\('companies'\)[\s\S]*?Connection interrupted\. The company could not be validated/i, 'Opening a trade inquiry must handle rejected company validation requests');
assert.match(backend, /kaveso-open-inquiry'[\s\S]*?const inquiryUserId = currentUser\.id;[\s\S]*?if \(currentUser\?\.id !== inquiryUserId\) return;[\s\S]*?\.eq\('owner_id', inquiryUserId\)[\s\S]*?if \(currentUser\?\.id !== inquiryUserId\) return;/, 'Inquiry recipient validation must remain bound to the initiating account');
assert.match(backend, /const senderUserId = currentUser\.id;[\s\S]*?if \(currentUser\?\.id !== senderUserId\)[\s\S]*?sender_id: senderUserId[\s\S]*?if \(currentUser\?\.id !== senderUserId\) return;[\s\S]*?if \(currentUser\?\.id !== senderUserId\) return;/, 'Inquiry submission must discard both stale database responses and failures after the account changes');
assert.match(backend, /tradeInquiryForm|inquiryForm\?\.addEventListener\('submit'[\s\S]*?try \{[\s\S]*?\.from\('trade_inquiries'\)[\s\S]*?Connection interrupted\. The request was not confirmed as sent[\s\S]*?finally \{[\s\S]*?submit\.disabled = false/i, 'Trade inquiry submission must recover from network errors and re-enable its submit button');

assert.match(backend, /promotionRequestForm[\s\S]*?try \{[\s\S]*?\.from\('promotion_requests'\)\.insert[\s\S]*?The service request was not confirmed as received[\s\S]*?finally \{[\s\S]*?button\.disabled = false/i, 'Promotion request submission must handle network errors and re-enable the submit button');
assert.match(backend, /promotionRequestForm[\s\S]*?const promotionSubmitUserId = currentUser\.id;[\s\S]*?user_id: promotionSubmitUserId[\s\S]*?if \(currentUser\?\.id !== promotionSubmitUserId\)[\s\S]*?if \(currentUser\?\.id !== promotionSubmitUserId\) return;[\s\S]*?if \(currentUser\?\.id !== promotionSubmitUserId\) return;/, 'Promotion request submission must remain bound to the account that initiated it, including the failure path');
assert.match(backend, /\[data-save-promotion\][\s\S]*?try \{[\s\S]*?\.from\('promotion_requests'\)\.update[\s\S]*?The promotion request update was not confirmed[\s\S]*?finally \{[\s\S]*?button\.disabled = false/i, 'Owner promotion updates must handle network errors and re-enable the action button');
assert.match(backend, /\[data-save-promotion\][\s\S]*?const promotionActorId = currentUser\.id;[\s\S]*?if \(currentUser\?\.id !== promotionActorId\) return;[\s\S]*?if \(currentUser\?\.id !== promotionActorId\) return;/, 'Owner promotion updates must discard stale responses and errors after the owner account changes');

assert.match(backend, /\[data-inquiry-action\]\[data-inquiry-id\][\s\S]*?try \{[\s\S]*?\.from\('trade_inquiries'\)\s*\.update[\s\S]*?business request status was not confirmed as updated[\s\S]*?finally \{[\s\S]*?button\.disabled = false/i, 'Received trade inquiry status updates must handle network errors and restore the action button');

assert.match(backend, /productForm\?\.addEventListener\('submit'[\s\S]*?try \{[\s\S]*?\.from\('companies'\)[\s\S]*?\.from\('products'\)[\s\S]*?product change was not confirmed as saved[\s\S]*?finally \{[\s\S]*?submit\.disabled = false/i, 'Product create/update must handle rejected ownership and save requests and restore the submit button');
assert.match(backend, /productForm\?\.addEventListener\('submit'[\s\S]*?const productUserId = currentUser\.id;[\s\S]*?\.eq\('owner_id', productUserId\)[\s\S]*?if \(currentUser\?\.id !== productUserId\) return;[\s\S]*?if \(currentUser\?\.id !== productUserId\) return;/, 'Product writes must be discarded if the active account changes during validation or saving');

assert.match(backend, /\$\('#myProductsList'\)\?\.addEventListener\('click', async event => \{[\s\S]*?try \{[\s\S]*?\.from\('companies'\)[\s\S]*?\.from\('products'\)[\s\S]*?Connection interrupted\. The product action was not confirmed[\s\S]*?finally \{[\s\S]*?button\.disabled = false/i, 'Product edit/delete actions must handle rejected requests and restore their buttons');
assert.match(backend, /\$\('#myProductsList'\)\?\.addEventListener\('click'[\s\S]*?const productActionUserId = currentUser\.id;[\s\S]*?\.eq\('owner_id', productActionUserId\)[\s\S]*?if \(currentUser\?\.id !== productActionUserId\) return;[\s\S]*?if \(currentUser\?\.id !== productActionUserId\) return;/, 'Product edit/delete actions must remain scoped to the initiating account through ownership and product queries');

assert.match(backend, /\$\('#myCompanyProfiles'\)\?\.addEventListener\('click', async e => \{[\s\S]*?try \{[\s\S]*?\.from\('companies'\)[\s\S]*?Connection interrupted\. The company action was not confirmed[\s\S]*?finally \{[\s\S]*?button\.disabled = false/i, 'Company edit/delete actions must handle rejected requests and restore their buttons');
assert.match(backend, /\$\('#myCompanyProfiles'\)\?\.addEventListener\('click'[\s\S]*?const companyActionUserId = currentUser\.id;[\s\S]*?\.eq\('owner_id', companyActionUserId\)[\s\S]*?if \(currentUser\?\.id !== companyActionUserId\) return;/, 'Company edit/delete actions must not expose stale records after account changes');
assert.match(backend, /companyForm\?\.addEventListener\('submit', async e => \{[\s\S]*?try \{[\s\S]*?\.from\('companies'\)[\s\S]*?company profile change was not confirmed[\s\S]*?finally \{[\s\S]*?saveButton\.disabled = false/i, 'Company create/update submission must handle network failures and restore its submit button');
assert.match(backend, /companyForm\?\.addEventListener\('submit'[\s\S]*?const companyUserId = currentUser\.id;[\s\S]*?owner_id: companyUserId[\s\S]*?if \(currentUser\?\.id !== companyUserId\) return;/, 'Company profile writes must remain bound to the account that initiated them');

assert.match(backend, /signInForm\?\.addEventListener\('submit'[\s\S]*?try \{[\s\S]*?signInWithPassword[\s\S]*?Connection interrupted\. Sign-in was not completed[\s\S]*?finally \{[\s\S]*?submit\.disabled = false/i, 'Sign-in must handle rejected authentication requests and restore its submit button');
assert.match(backend, /signUpForm\?\.addEventListener\('submit'[\s\S]*?try \{[\s\S]*?auth\.signUp[\s\S]*?Connection interrupted\. Account creation was not confirmed[\s\S]*?finally \{[\s\S]*?submit\.disabled = false/i, 'Sign-up must handle rejected authentication requests and restore its submit button');
assert.match(backend, /signOutBtn\?\.addEventListener\('click'[\s\S]*?try \{[\s\S]*?auth\.signOut[\s\S]*?Connection interrupted\. Sign-out could not be confirmed[\s\S]*?finally \{[\s\S]*?signOutBtn\.disabled = false/i, 'Sign-out must handle rejected authentication requests and restore its button');

assert.match(backend, /\$\('#addProductBtn'\)\?\.addEventListener\('click', async \(\) => \{[\s\S]*?try \{[\s\S]*?\.from\('companies'\)[\s\S]*?product creation is unavailable right now[\s\S]*?finally \{[\s\S]*?button\.disabled = false/i, 'Opening product creation must handle rejected company lookups and restore its button');

assert.match(backend, /passwordResetForm['"]\)\?\.addEventListener\('submit'[\s\S]*?try \{[\s\S]*?auth\.updateUser[\s\S]*?Connection interrupted\. The password change was not confirmed[\s\S]*?finally \{[\s\S]*?submit\.disabled = false/i, 'Password reset must handle rejected updates and restore its submit button');
assert.match(backend, /let signOutError = null;[\s\S]*?try \{\s*const result = await supabase\.auth\.signOut\(\);[\s\S]*?Your password was changed successfully, but sign-out could not be confirmed/i, 'Password reset must distinguish a successful password change from an interrupted sign-out');
assert.match(backend, /resendConfirmationBtn['"]\)\?\.addEventListener\('click', async \(\) => \{[\s\S]*?try \{[\s\S]*?auth\.resend[\s\S]*?Connection interrupted\. The confirmation email request was not confirmed[\s\S]*?finally \{[\s\S]*?button\.disabled = false/i, 'Resending confirmation email must handle rejected requests and restore its button');

assert.match(backend, /forgotPasswordBtn['"]\)\?\.addEventListener\('click', async \(\) => \{[\s\S]*?try \{[\s\S]*?resetPasswordForEmail[\s\S]*?Connection interrupted\. The password-reset email request was not confirmed[\s\S]*?finally \{[\s\S]*?button\.disabled = false/i, 'Password-reset email requests must handle network failures and restore their button');

assert.match(ownerSetupMigration, /alter table public\.kaveso_app_owner\s+add column if not exists email text/i, 'Owner registry migration must provide the email column used by owner linking');
assert.match(ownerLinkScript, /set owner_user_id = target_user_id,\s*email = target_email/i, 'Owner-link operation must update both owner identity fields');
assert.match(ownerLinkScript, /alter table public\.kaveso_app_owner\s+add column if not exists email text/i, 'Owner-link operation must repair the email column on previously migrated projects');
assert.match(ownerLinkScript, /where singleton = true/i, 'Owner-link operation must target only the singleton owner registry row');
assert.match(ownerLinkScript, /do \$kaveso\$[\s\S]*?end\s*\$kaveso\$;/i, 'Owner-link operation must use a valid bounded PostgreSQL block');
assert.match(ownerLinkScript, /matching_users <> 1/i, 'Owner-link operation must require exactly one matching Auth user');
assert.match(ownerLinkScript, /for update[\s\S]*?already linked to another account/i, 'Owner-link operation must prevent accidental replacement of an existing application owner');
assert.match(ownerMigration, /drop trigger if exists protect_company_review_fields on public\.companies[\s\S]*?drop trigger if exists protect_company_review_fields_trigger on public\.companies[\s\S]*?create trigger protect_company_review_fields_trigger/i, 'Company review migration must replace legacy trigger names and leave one protection trigger');

assert.ok(ownerMigration.includes('create policy "KAVESO owner can update company review status"') && ownerMigration.includes('for update\nto authenticated\nusing (public.is_kaveso_app_owner())\nwith check (public.is_kaveso_app_owner());'), 'Only the registered KAVESO owner may update company review status');
assert.ok(ownerMigration.includes('new.verification_status is distinct from old.verification_status') && ownerMigration.includes('and not public.is_kaveso_app_owner()'), 'Company review trigger must permit verification changes only for the registered KAVESO owner');
assert.ok(backend.includes('card.dataset.reviewOwner === reviewActorId') && backend.includes('You cannot review or verify your own company profile'), 'The owner review interface must prevent self-verification using the captured owner account');


assert.ok(baseSchema.includes('create policy "Profiles view own"') && baseSchema.includes('create policy "Profiles insert own"') && baseSchema.includes('create policy "Profiles update own"'), 'Profile reads, inserts and updates must have dedicated authenticated-user policies');
assert.ok(baseSchema.includes('using (auth.uid() = id)') && baseSchema.includes('with check (auth.uid() = id)'), 'Profile policies must bind both existing and resulting rows to the authenticated user');
assert.ok(baseSchema.includes('create policy "Public can view verified companies"') && baseSchema.includes('using (verification_status = \'verified\')'), 'Public company discovery must expose verified companies only');
assert.ok(baseSchema.includes('create policy "Owners create companies"') && baseSchema.includes('with check (auth.uid() = owner_id)'), 'Company creation must bind ownership to the authenticated user');
assert.ok(baseSchema.includes('create policy "Owners update companies"') && baseSchema.includes('using (auth.uid() = owner_id) with check (auth.uid() = owner_id)'), 'Company updates must preserve authenticated ownership');
assert.ok(baseSchema.includes('create policy "Company owners manage products"') && baseSchema.includes('c.owner_id = auth.uid()'), 'Product management must be restricted to the owning company account');

const inquirySecuritySql = baseSchema + companyManagementMigration;
assert.ok(inquirySecuritySql.includes('create policy "Users view own inquiries"') && inquirySecuritySql.includes('using (auth.uid() = sender_id)'), 'Trade inquiry senders must be restricted to reading their own requests');
assert.ok(inquirySecuritySql.includes('create policy "Company owners view received inquiries"') && inquirySecuritySql.includes('c.owner_id = auth.uid()'), 'Only the recipient company owner may read received trade inquiries');
assert.ok(inquirySecuritySql.includes('create policy "Company owners update received inquiries"') && inquirySecuritySql.includes('for update to authenticated'), 'Only authenticated recipient company owners may update inquiry status');
assert.ok(inquirySecuritySql.includes('new.sender_id is distinct from old.sender_id') && inquirySecuritySql.includes('new.company_id is distinct from old.company_id') && inquirySecuritySql.includes('new.message is distinct from old.message'), 'Trade inquiry updates must protect sender, recipient and message fields');
assert.ok(inquirySecuritySql.includes("if new.status not in ('in_progress', 'closed')") && inquirySecuritySql.includes("if old.status = 'closed' and new.status <> 'closed'"), 'Trade inquiry status transitions must reject invalid states and reopening closed requests');

assert.match(publicDirectorySeed, /grant select on public\.public_directory to anon, authenticated/i, 'Public directory must grant read access to anonymous and authenticated visitors');
assert.match(publicDirectorySeed, /revoke insert, update, delete, truncate, references, trigger\s+on public\.public_directory from anon, authenticated/i, 'Public directory must remain read-only for client roles');

assert.ok(ownerSetupMigration.includes('create policy "KAVESO owner updates subscription plans"') && ownerSetupMigration.includes('for update to authenticated') && ownerSetupMigration.includes('owner_user_id = auth.uid()'), 'Only the registered KAVESO owner may update subscription plans');
assert.ok(ownerSetupMigration.includes('grant update (price_usd,billing_interval,is_active,updated_at)') && ownerSetupMigration.includes('on public.subscription_plans to authenticated'), 'Subscription plan updates must be restricted to approved pricing and availability columns');
assert.ok(ownerSetupMigration.includes('create policy "KAVESO owner updates Pi exchange setting"') && ownerSetupMigration.includes('owner_user_id = auth.uid()'), 'Only the registered KAVESO owner may update the Pi exchange setting');
assert.ok(ownerSetupMigration.includes('grant update (usd_per_pi,rate_source,rate_reference,effective_at,updated_at,is_active)') && ownerSetupMigration.includes('on public.payment_exchange_settings to authenticated'), 'Pi exchange updates must be restricted to the approved rate-setting columns');

for (const table of ['profiles','companies','products','trade_inquiries','promotion_requests','subscription_plans','subscription_requests','payment_exchange_settings','kaveso_app_owner','kaveso_notifications','kaveso_owner_audit_log','public_directory']) {
  assert.ok(releaseReadinessSql.includes(`('${table}')`) || releaseReadinessSql.includes(`'${table}'`), `Release readiness check is missing ${table}`);
}
// Keep user-controlled database content escaped in every major dashboard renderer.
function assertEscapedRenderer(startMarker, endMarker, fields, label) {
  const start = backend.indexOf(startMarker);
  const end = backend.indexOf(endMarker, start);
  assert.ok(start >= 0 && end > start, `${label} renderer boundaries must exist`);
  const source = backend.slice(start, end);
  for (const field of fields) assert.ok(source.includes(`safe(${field})`), `${label} must HTML-escape ${field}`);
}
assert.ok(backend.includes('notificationRows.map(row =>') && ['safe(row.title)','safe(row.message)','safe(row.id)'].every(fragment => backend.includes(fragment)), 'Notification titles, messages and IDs must be HTML-escaped');
assertEscapedRenderer('function renderMyCompanies(', 'async function loadMyCompanies', ['company.name','company.description','company.contact_email'], 'Company profiles');
assertEscapedRenderer('function renderMyProducts()', 'async function loadMyProducts', ['product.name', "product.category || 'Uncategorized'", 'product.description'], 'Products');
assertEscapedRenderer('function renderInquiryList(', 'async function loadTradeInquiries', ['item.subject','company','item.message','item.id'], 'Trade inquiries');
assertEscapedRenderer('function renderMyPromotionRequests(', 'async function loadPromotionDashboard', ['row.company_name','brief','market','goal'], 'Promotion requests');
assertEscapedRenderer('function renderOwnerPromotionRequests()', 'let myPromotionFilter', ['row.company_name','row.details','row.user_id'], 'Owner promotion requests');
assertEscapedRenderer('function renderOwnerCompanyReviewQueue()', 'async function loadOwnerAuditLog', ['company.name','company.description','website'], 'Company review queue');

// Verify the RLS boundary and client grants for every sensitive secondary table.
for (const statement of [
  'alter table public.kaveso_notifications enable row level security;',
  'using (recipient_user_id = auth.uid())',
  'grant update (is_read) on public.kaveso_notifications to authenticated;',
  'revoke all on public.kaveso_notifications from anon, authenticated;',
]) assert.ok(notificationMigration.includes(statement), `Notification migration is missing required access control: ${statement}`);
for (const fn of ['kaveso_notify_new_trade_inquiry','kaveso_notify_trade_inquiry_status','kaveso_notify_new_promotion_request','kaveso_notify_promotion_status']) {
  assert.ok(notificationMigration.includes(`revoke all on function public.${fn}() from public;`), `Notification trigger function ${fn} must not be executable by PUBLIC`);
}
assert.ok(auditMigration.includes('revoke all on function public.log_kaveso_company_review_change() from public;'), 'Security-definer audit trigger function must not be directly executable by PUBLIC');
for (const statement of [
  'alter table public.kaveso_owner_audit_log enable row level security;',
  'revoke all on table public.kaveso_owner_audit_log from anon, authenticated;',
  'using (public.is_kaveso_app_owner())',
]) assert.ok(auditMigration.includes(statement), `Owner audit migration is missing required access control: ${statement}`);
for (const statement of [
  'alter table public.promotion_requests enable row level security;',
  'using (auth.uid() = user_id)',
  'owner_user_id = auth.uid()',
]) assert.ok(revenueMigration.includes(statement), `Promotion migration is missing required access control: ${statement}`);
for (const statement of [
  'alter table public.subscription_plans enable row level security;',
  'alter table public.subscription_requests enable row level security;',
]) assert.ok(monetizationMigration.includes(statement), `Monetization migration is missing required access control: ${statement}`);
for (const statement of [
  'alter table public.kaveso_app_owner enable row level security;',
  'alter table public.kaveso_app_owner force row level security;',
]) assert.ok(ownerSetupMigration.includes(statement), `Owner registry migration is missing required access control: ${statement}`);
assert.ok(publicDirectorySeed.includes('alter table public.public_directory enable row level security;'), 'Public directory must explicitly enable RLS');
assert.ok(publicDirectorySeed.includes('on public.public_directory from anon, authenticated;'), 'Public directory must revoke client write grants');

assert.match(releaseReadinessSql, /relrowsecurity as row_level_security_enabled/i, 'Release readiness check must report RLS status');
assert.match(releaseReadinessSql, /relforcerowsecurity as row_level_security_forced/i, 'Release readiness check must report forced RLS status');
assert.match(releaseReadinessSql, /from pg_policies/i, 'Release readiness check must query installed RLS policies');
assert.match(releaseReadinessSql, /policyname/i, 'Release readiness check must display policy names');
assert.match(releaseReadinessSql, /with_check/i, 'Release readiness check must display policy write conditions');
assert.match(releaseReadinessSql, /from information_schema\.triggers/i, 'Release readiness check must query supporting database triggers');
assert.match(releaseReadinessSql, /trigger_name/i, 'Release readiness check must display trigger names');
assert.match(releaseReadinessSql, /action_timing/i, 'Release readiness check must display trigger timing');
assert.match(releaseReadinessSql, /information_schema\.role_table_grants/i, 'Release readiness check must list effective client table grants');
assert.match(releaseReadinessSql, /information_schema\.column_privileges/i, 'Release readiness check must list sensitive column-level grants');

assert.match(monetizationMigration, /revoke all on public\.subscription_plans from anon, authenticated/i, 'Subscription plans must use explicit least-privilege client grants');
assert.match(monetizationMigration, /revoke all on public\.subscription_requests from anon, authenticated/i, 'Subscription requests must use explicit least-privilege client grants');
assert.match(revenueMigration, /revoke all on public\.promotion_requests from anon, authenticated/i, 'Promotion requests must use explicit least-privilege client grants');

assert.match(revenueSetupGuide, /operations\/link_kaveso_owner\.sql/i, 'Revenue setup guide must use the guarded canonical owner-link operation');
assert.match(revenueSetupGuide, /refuses to replace a different owner automatically/i, 'Revenue setup guide must explain the existing-owner safety check');

for (const [label, sql] of [['base schema', baseSchema], ['company management migration', companyManagementMigration]]) {
  assert.match(sql, /revoke all on public\.profiles, public\.companies, public\.products, public\.trade_inquiries from anon, authenticated/i, `${label} must revoke inherited client grants on core tables`);
  assert.match(sql, /grant select on public\.companies, public\.products to anon, authenticated/i, `${label} must allow public discovery reads only`);
  assert.match(sql, /grant insert, update, delete on public\.companies, public\.products to authenticated/i, `${label} must restrict company/product writes to authenticated users`);
  assert.match(sql, /grant select, insert, update on public\.trade_inquiries to authenticated/i, `${label} must grant only required inquiry actions`);
}
for (const [label, sql] of [['base schema', baseSchema], ['company management migration', companyManagementMigration]]) {
  assert.match(sql, /new\.id is distinct from old\.id[\s\S]*?new\.sender_id is distinct from old\.sender_id/i, `${label} must protect inquiry identifiers from recipient-side edits`);
  assert.match(sql, /old\.status = 'closed' and new\.status <> 'closed'[\s\S]*?Closed inquiries cannot be reopened/i, `${label} must prevent reopening closed inquiries`);
}

assert.match(backend, /placeholder="USD plan price"/, 'Owner pricing input must not label multi-year plan prices as annual');
assert.ok(!backend.includes('Enter a valid annual USD price'), 'Owner pricing validation must not describe every plan as annual');


assert.match(backend, /if \(accountBtn && currentUser\?\.id === user\.id && metadataName\) accountBtn\.textContent = metadataName/, 'Account button must show the signed-in user name from auth metadata while profile loading');
assert.match(backend, /if \(accountBtn && currentUser\?\.id === user\.id\) accountBtn\.textContent = displayName/, 'Account button must update to the saved profile name when available');

assert.match(auditMigration, /create or replace function public\.log_kaveso_company_review_change\(\)[\s\S]*?return new;\s*\$\$;/, 'Owner audit trigger function must use a correctly closed PostgreSQL dollar-quoted body');

// Every checked-in SQL file must keep PostgreSQL dollar-quoted function bodies balanced.
// This catches malformed function terminators before a migration is ever applied.
const sqlFiles = [
  '../supabase/schema.sql',
  '../supabase/company-management-migration.sql',
  '../supabase/dual-currency-payments-migration.sql',
  '../supabase/monetization-plans-migration.sql',
  '../supabase/revenue-channels-migration.sql',
  '../supabase/public-directory-seed.sql',
  '../supabase/migrations/20261219_company_review_admin.sql',
  '../supabase/migrations/20261219_kaveso_notifications.sql',
  '../supabase/migrations/20261219_owner_audit_log.sql',
  '../supabase/operations/check_release_readiness.sql',
  '../supabase/operations/link_kaveso_owner.sql'
];
for (const path of sqlFiles) {
  const sql = readFileSync(new URL(path, import.meta.url), 'utf8');
  const dollarQuoteCount = (sql.match(/\\$\\$/g) || []).length;
  assert.equal(dollarQuoteCount % 2, 0, `Unbalanced PostgreSQL dollar-quoted body in ${path}`);
}
assert.ok(auditMigration.includes('revoke all on table public.kaveso_owner_audit_log from anon, authenticated;'), 'Clients must not write directly to the owner audit log');
assert.ok(auditMigration.includes('revoke all on function public.log_kaveso_company_review_change() from public;'), 'Owner audit trigger function must remain trigger-only');

