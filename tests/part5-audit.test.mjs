import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const htmlFiles = ['menu_start.html', 'kolo_losujace_discord.html', 'org_oski.html', 'regulamin_crime.html', 'kolo_karty/cs_case.html'];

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
const call = (url, method = 'GET', headers = {}, body) => workerModule.default.fetch(new Request('https://worker.test' + url, { method, headers, body }), {});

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
  const response = await workerModule.default.fetch(new Request('https://worker.test/api/cards', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'skin', image: 'not an image' }) }), { GITHUB_TOKEN: 'test-secret' });
  assert.equal(response.status, 400);
  assert.match((await response.json()).error, /PNG, JPG lub WebP/);
});

test('Permanent card deletion requires configured admin secret and rejects a wrong key', async () => {
  const id = 'a'.repeat(32);
  const unconfigured = await workerModule.default.fetch(new Request('https://worker.test/api/cards/' + id, { method: 'DELETE' }), {});
  assert.equal(unconfigured.status, 503);
  const denied = await workerModule.default.fetch(new Request('https://worker.test/api/cards/' + id, { method: 'DELETE', headers: { 'X-Admin-Token': 'wrong-key' } }), { ADMIN_DELETE_TOKEN: 'right-key', GITHUB_TOKEN: 'test-secret' });
  assert.equal(denied.status, 403);
  assert.match((await denied.json()).error, /Nieprawidłowy klucz/);
});
