import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = fs.readFileSync(path.join(root, 'kolo_karty/upgrade-system.js'), 'utf8');
const context = { Math, Object, Number };
context.globalThis = context;
vm.runInNewContext(source, context, { filename: 'upgrade-system.js' });
const upgrade = context.SkrzyneczkowoUpgrade;

test('upgrade odds use the visible 90% coefficient and stay within 1–90%', () => {
  assert.equal(upgrade.chanceFor(1000, 5000), 18);
  assert.equal(upgrade.chanceFor(1000, 1000), 0);
  assert.equal(upgrade.chanceFor(1000, 100000), 0);
  assert.equal(upgrade.chanceFor(1000, 1001), 89);
  assert.equal(upgrade.chanceFor(1000, 2000), 45);
  assert.equal(upgrade.MIN_CHANCE, 1);
  assert.equal(upgrade.MAX_CHANCE, 90);
});

test('target selection only returns higher value targets with attainable odds', () => {
  const targets = [{ value: 5000, label: 'a' }, { value: 2000, label: 'b' }, { value: 90001, label: 'unreachable' }];
  assert.deepEqual(Array.from(upgrade.candidates(1000, targets), row => row.item.label), ['a', 'b']);
  assert.equal(upgrade.closest(1000, targets, 45).item.label, 'b');
  assert.equal(upgrade.closest(100000, targets, 50), null);
});

test('upgrade outcome uses the displayed chance threshold', () => {
  assert.equal(upgrade.roll(20, () => 0.1999), true);
  assert.equal(upgrade.roll(20, () => 0.2), false);
});

test('upgrade page has source and target controls, wheel chance controls, presets, and local history', () => {
  const page = fs.readFileSync(path.join(root, 'kolo_karty/cs_case.html'), 'utf8');
  const worker = fs.readFileSync(path.join(root, 'kolo_karty/sw.js'), 'utf8');
  for (const text of ['SELECT YOUR SKIN', 'SELECT TARGET SKIN', 'upgradeChanceSlider', 'upgradeChanceInput', 'upgradeWheel', 'SAFE UPGRADE', 'LOCAL UPGRADE LOG', 'upgradeHistory']) assert.ok(page.includes(text), text);
  assert.match(page, /Wynik demonstracyjny jest ustalany przed animacją/);
  assert.match(worker, /upgrade-system\.js/);
});

test('upgrade presents exact catalog skin artwork with comparison and honest missing-image fallback', () => {
  const page = fs.readFileSync(path.join(root, 'kolo_karty/cs_case.html'), 'utf8');
  for (const text of ['upgradeCompareInput', 'upgradeCompareTarget', 'upgrade-image-missing', 'image.loading=\'lazy\'', 'image.decoding=\'async\'']) assert.ok(page.includes(text), text);
  assert.match(page, /weaponCatalog\?\.length\?weaponCatalog\.map/);
  assert.match(page, /items\.map\(item=>\[\(item\.weapon\+'\|'\+item\.finish\)\.toLocaleLowerCase\('en'\),item\]\)/);
  assert.match(page, /prefers-reduced-motion:reduce/);
});
