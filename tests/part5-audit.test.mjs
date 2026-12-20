import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const htmlFiles = ['menu_start.html', 'kolo_losujace_discord.html', 'org_oski.html', 'regulamin_crime.html', 'kolo_karty/cs_case.html', 'kolo_karty/topki.html', 'kolo_karty/eventy.html', 'kolo_karty/blacklista_og.html'];

test('all app HTML inline scripts parse', () => {
  for (const relativePath of htmlFiles) {
    const html = fs.readFileSync(path.join(root, relativePath), 'utf8');
    const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)];
    for (const [index, match] of scripts.entries()) {
      if (/\btype\s*=\s*["']application\/(?:ld\+)?json["']/i.test(match[1])) continue;
      assert.doesNotThrow(() => new vm.Script(match[2], { filename: relativePath + '#' + index }), relativePath + ' inline script ' + index);
    }
  }
});

test('PWA manifest is valid JSON and points to local shell assets', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'kolo_karty/manifest.webmanifest'), 'utf8'));
  assert.equal(manifest.start_url, './cs_case.html');
  assert.equal(manifest.icons[0].src, './app-icon.svg');
  assert.ok(fs.existsSync(path.join(root, 'kolo_karty/sw.js')));
});

const workerSource = fs.readFileSync(path.join(root, 'github-worker.js'), 'utf8');
const workerModule = await import('data:text/javascript;base64,' + Buffer.from(workerSource).toString('base64'));
const allowRateLimit = { limit: async () => ({ success: true }) };
const deniedRateLimit = { limit: async () => ({ success: false }) };
const rateBindings = { CARD_READ_LIMITER: allowRateLimit, CARD_WRITE_LIMITER: allowRateLimit, CARD_DELETE_LIMITER: allowRateLimit };
const call = (url, method = 'GET', headers = {}, body, env = {}) => workerModule.default.fetch(new Request('https://worker.test' + url, { method, headers, body }), env);

test('Worker answers CORS preflight without calling GitHub', async () => {
  const response = await call('/api/cards', 'OPTIONS');
  assert.equal(response.status, 204);
  assert.equal(response.headers.get('Access-Control-Allow-Origin'), '*');
});

test('Unknown Worker route is a JSON 404', async () => {
  const response = await call('/api/not-a-route');
  assert.equal(response.status, 404);
  assert.match((await response.json()).error, /endpointu/);
});

test('Card upload refuses missing GitHub secret', async () => {
  const response = await call('/api/cards', 'POST', { 'Content-Type': 'application/json' }, JSON.stringify({ name: 'skin', image: 'data:image/png;base64,AA==' }));
  assert.equal(response.status, 503);
  assert.match((await response.json()).error, /GITHUB_TOKEN/);
});

test('Card upload rejects invalid image payload before any repository write', async () => {
  const response = await workerModule.default.fetch(new Request('https://worker.test/api/cards', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'skin', image: 'not an image' }) }), { ...rateBindings, GITHUB_TOKEN: 'test-secret' });
  assert.equal(response.status, 400);
  assert.match((await response.json()).error, /PNG, JPG lub WebP/);
});

test('Worker JSON responses include baseline browser security headers', async () => {
  const response = await call('/api/not-a-route');
  assert.equal(response.headers.get('X-Content-Type-Options'), 'nosniff');
  assert.equal(response.headers.get('Referrer-Policy'), 'no-referrer');
  assert.match(response.headers.get('Content-Security-Policy'), /default-src 'none'/);
});

test('Public gallery reads fail closed without a configured rate-limit binding', async () => {
  const response = await call('/api/cards');
  assert.equal(response.status, 503);
  assert.match((await response.json()).error, /limitu bezpieczeństwa/);
});

test('Card upload is blocked when the Cloudflare write limit is exceeded', async () => {
  const response = await call('/api/cards', 'POST', { 'Content-Type': 'application/json' }, JSON.stringify({ name: 'skin', image: 'data:image/png;base64,AA==' }), { GITHUB_TOKEN: 'test-secret', CARD_WRITE_LIMITER: deniedRateLimit });
  assert.equal(response.status, 429);
  assert.match((await response.json()).error, /Za dużo żądań/);
});

test('Card upload enforces streamed body size even without Content-Length', async () => {
  const request = new Request('https://worker.test/api/cards', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'skin', image: 'x'.repeat(2_810_000) }) });
  const response = await workerModule.default.fetch(request, { ...rateBindings, GITHUB_TOKEN: 'test-secret' });
  assert.equal(response.status, 413);
});

test('Permanent card deletion requires configured admin secret and rejects a wrong key', async () => {
  const id = 'a'.repeat(32);
  const unconfigured = await workerModule.default.fetch(new Request('https://worker.test/api/cards/' + id, { method: 'DELETE' }), {});
  assert.equal(unconfigured.status, 503);
  const denied = await workerModule.default.fetch(new Request('https://worker.test/api/cards/' + id, { method: 'DELETE', headers: { 'X-Admin-Token': 'wrong-key' } }), { ...rateBindings, ADMIN_DELETE_TOKEN: 'right-key', GITHUB_TOKEN: 'test-secret' });
  assert.equal(denied.status, 403);
  assert.match((await denied.json()).error, /Nieprawidłowy klucz/);
});
import { readFileSync } from 'node:fs';
const source = readFileSync(new URL('../kolo_karty/cs_case.html', import.meta.url), 'utf8');
test('case reel presents a previously selected winner and honors reduced motion', () => {
  assert.match(source, /sequence\[18\]=winner/);
  assert.match(source, /cubic-bezier\(\.08,\.72,\.08,1\)/);
  assert.match(source, /prefers-reduced-motion: reduce/);
});

test('case open is guarded and reveals the same item after reel completion', () => {
  assert.match(source, /if\(opening\|\|upgradeLock\)return/);
  assert.match(source, /renderReel\(item\)\.then\(\(\)=>/);
});

test('upgrade locks repeated clicks and determines demo outcome before animation delay', () => {
  assert.match(source, /if\(upgradeLock\|\|opening\)return/);
  assert.match(source, /success=Math\.random\(\)\*100<chance,operationId=/);
  assert.match(source, /},reduced\?150:2300\)/);
});

test('sound settings provide master and effect mute, defaulting to off', () => {
  assert.match(source, /sound:false,effects:true/);
  assert.match(source, /name="effects"/);
  assert.match(source, /if\(!demo\.settings\.sound\|\|demo\.settings\.effects===false\)return/);
});

test('weapon collection loads real public catalog data and uses exact weapon/skin matches', () => {
  assert.match(source, /ByMykel\/CSGO-API\/main\/public\/api\/en\/skins\.json/);
  assert.match(source, /item\.weapon\+'\|'\+item\.finish/);
  assert.match(source, /attachCatalogImages\(items\)/);
});

test('catalog images lazy-load and replace failed requests with a visible fallback', () => {
  assert.match(source, /loading="lazy" decoding="async"/);
  assert.match(source, /image\.onerror=/);
  assert.match(source, /weapon-fallback/);
});

test('catalog cache and page controls are available without pretending to have market data', () => {
  assert.match(source, /indexedDB\.open\('oslo-cs2-public-catalog'/);
  assert.match(source, /function renderWeaponCollection\(\)/);
  assert.match(source, /Wartości w CR, float, pattern i historia .* demonstracyjne/);
});

test('CR currency and performance mode are wired to app settings', () => {
  assert.match(source, /toLocaleString\('pl-PL'\)\+' CR'/);
  assert.match(source, /name="performanceMode"/);
  assert.match(source, /performanceMode:form\.elements\.performanceMode\.checked/);
});

test('demo events do not inflate participant counts with invented global users', () => {
  assert.match(source, /Uczestnicy lokalni: '\+\(demo\.joined\.includes\('neon-weekend'\)\?'1':'0'\)\+' · brak danych globalnych/);
  assert.doesNotMatch(source, /demo\.joined\.length\+128/);
  assert.match(source, /Giveaways demo/);
});

test('first-run tutorial can be skipped and completion remains local', () => {
  assert.match(source, /id="skipOnboarding"/);
  assert.match(source, /\$\('skipOnboarding'\)\.onclick=\(\)=>\{demo\.onboardingDone=true;persist\(\);setView\('home'\)\}/);
  assert.match(source, /onboardingDone:false/);
});

test('responsible-use daily spend limit is saved locally and gates demo spending', () => {
  assert.match(source, /name="dailySpendLimit" type="number"/);
  assert.match(source, /dailySpendLimit:Math\.max\(0,Math\.min\(1000000,Number\(data\.get\('dailySpendLimit'\)\)\|\|0\)\)/);
  assert.match(source, /spent\+Math\.abs\(amount\)>limit/);
  assert.match(source, /można go zmienić lub obejść przez wyczyszczenie danych/);
});

test('brand assets and public metadata identify Skrzyneczkowo as an unofficial demo', () => {
  for (const asset of ['brand-skrzyneczkowo-dark.svg', 'brand-skrzyneczkowo-light.svg', 'brand-skrzyneczkowo-mono.svg', 'brand-skrzyneczkowo-share.svg', 'BRAND.md']) {
    assert.ok(fs.existsSync(path.join(root, 'kolo_karty', asset)), 'missing brand asset ' + asset);
  }
  assert.match(source, /Valve; dane są tylko do podglądu/);
  const launcher = fs.readFileSync(path.join(root, 'menu_start.html'), 'utf8');
  assert.match(launcher, /Hasło jest lokalnym blokiem dostępu do launchera/);
  assert.match(launcher, /wirtualne, zapisywane lokalnie i nie mają wartości pieniężnej/);
});

test('recommendations are optional and derived only from local case history', () => {
  assert.match(source, /function recommendationSection\(\)/);
  assert.match(source, /Sugestie są wyłączone w ustawieniach/);
  assert.match(source, /najmniej otwierane skrzynki/);
  assert.match(source, /LOKALNIE · DEMO/);
  assert.match(source, /name="recommendations" type="checkbox"/);
});

test('local notices honor preferences and suppress rapid duplicates', () => {
  assert.match(source, /notifyRewards===false/);
  assert.match(source, /notifyEvents===false/);
  assert.match(source, /now-new Date\(item\.createdAt\)\.getTime\(\)<60000/);
});

test('inventory analyzer is opt-in and uses only saved local inventory', () => {
  assert.match(source, /id="analyzeInventory"/);
  assert.match(source, /function inventoryAnalysisMarkup\(\)/);
  assert.match(source, /const items=demo\.inventory/);
  assert.match(source, /ANALIZA LOKALNA · DEMO/);
  assert.match(source, /inventoryAnalysisMarkup\(\)/);
});

test('AI transparency states that no model or AI backend is configured', () => {
  assert.match(source, /function renderAITransparency\(\)/);
  assert.match(source, /AI NIEPODŁĄCZONE/);
  assert.match(source, /Nie wysyła zapytań do modelu/);
  assert.match(source, /data-view="ai"/);
  assert.match(source, /case'ai':renderAITransparency\(\)/);
});

test('Skrzyneczkowo brand metadata, icon assets, and reduced motion are present', () => {
  const launcher = fs.readFileSync(path.join(root, 'menu_start.html'), 'utf8');
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'kolo_karty', 'manifest.webmanifest'), 'utf8'));
  const assetCatalog = JSON.parse(fs.readFileSync(path.join(root, 'kolo_karty', 'assets.json'), 'utf8'));
  assert.match(launcher, /<title>Skrzyneczkowo · Launcher<\/title>/);
  assert.match(launcher, /brand-skrzyneczkowo-dark\.svg/);
  assert.match(source, /brand-skrzyneczkowo-share\.svg/);
  assert.match(source, /prefers-reduced-motion:reduce/);
  assert.equal(manifest.name, 'Skrzyneczkowo Demo');
  assert.equal(manifest.short_name, 'Skrzyneczkowo');
  assert.ok(assetCatalog.assets.every(asset => asset.id && asset.type && asset.path && asset.source && asset.license));
  assert.ok(fs.existsSync(path.join(root, 'Skrzyneczkowo.ico')));
});

test('public app entry pages use the Skrzyneczkowo brand', () => {
  for (const file of ['menu_start.html', 'kolo_losujace_discord.html', 'org_oski.html', 'regulamin_crime.html', 'kolo_karty/blacklista_og.html', 'kolo_karty/eventy.html', 'kolo_karty/topki.html', 'kolo_karty/cs_case.html']) {
    const text = fs.readFileSync(path.join(root, file), 'utf8');
    assert.match(text, /Skrzyneczkowo/i, file);
  }
});
