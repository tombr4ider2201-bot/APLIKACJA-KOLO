import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const moduleSource = fs.readFileSync(path.join(root, 'kolo_karty/drop-system.js'), 'utf8');
const context = { Math, Object, Number, Error };
context.globalThis = context;
vm.runInNewContext(moduleSource, context, { filename: 'drop-system.js' });
const drops = context.SkrzyneczkowoDrops;
const makeCase = (name = 'Test case') => ({
  name,
  dropConfig: { version: 1, normalChances: drops.cloneDefault() },
  pool: drops.TIERS.map((tier, index) => ({ weapon: 'Test ' + tier.english, finish: name, rarity: tier.key, weight: index + 1 }))
});

test('all five tiers and default conditional odds are ordered and total 100%', () => {
  assert.deepEqual(Array.from(drops.TIERS, tier => tier.english), ['BLUE', 'PURPLE', 'PINK', 'RED', 'GOLD']);
  assert.equal(drops.TIERS.reduce((total, tier) => total + drops.DEFAULT_NORMAL_CHANCES[tier.key], 0), 100);
  assert.deepEqual(Array.from(drops.TIERS, tier => drops.DEFAULT_NORMAL_CHANCES[tier.key]), [70, 20, 7, 2.5, 0.5]);
});

test('star drop has fixed 10% and can only select GOLD from the current case', () => {
  const first = makeCase('A'), second = makeCase('B');
  assert.equal(drops.STAR_DROP_CHANCE, 0.10);
  const result = drops.draw(first, () => 0.02);
  assert.equal(result.starDrop, true);
  assert.equal(result.item.rarity, 'rare');
  assert.equal(result.item.finish, first.name);
  assert.notEqual(result.item.finish, second.name);
});

test('normal branch observes configured category odds and item odds total 100%', () => {
  const box = makeCase();
  const result = drops.draw(box, () => 0.5);
  assert.equal(result.starDrop, false);
  assert.equal(result.tier, 'consumer');
  const chanceRows = drops.itemChances(box);
  assert.ok(Math.abs(chanceRows.reduce((total, row) => total + row.totalPercent, 0) - 100) < 1e-10);
  assert.deepEqual(drops.effectiveTierChances(box), { consumer: 63, industrial: 18, classified: 6.3, covert: 2.25, rare: 10.45 });
});

test('invalid case with missing GOLD pool is refused', () => {
  const box = makeCase();
  box.pool = box.pool.filter(item => item.rarity !== 'rare');
  assert.equal(drops.validateCase(box).valid, false);
  assert.throws(() => drops.draw(box, () => 0.02), /Pusta pula GOLD/);
});

test('seeded 100,000-open simulation stays near configured 10% star rate', () => {
  const box = makeCase();
  let state = 0x13579bdf;
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
  let stars = 0;
  for (let index = 0; index < 100_000; index++) if (drops.draw(box, random).starDrop) stars++;
  assert.ok(stars > 9_400 && stars < 10_600, 'expected a statistical result near 10%; got ' + stars);
});

test('case page presents local-only chances and star explanation, cached shell includes drop system', () => {
  const page = fs.readFileSync(path.join(root, 'kolo_karty/cs_case.html'), 'utf8');
  const worker = fs.readFileSync(path.join(root, 'kolo_karty/sw.js'), 'utf8');
  assert.match(page, /DROP CHANCES · SZANSE I PULE/);
  assert.match(page, /STAR DROP jest stały: 10% całego otwarcia/);
  assert.match(page, /Edytuj?[^<]*lokalnie na tym urządzeniu|ZAPISZ LOKALNĄ KONFIGURACJĘ/);
  assert.match(worker, /drop-system\.js/);
});
