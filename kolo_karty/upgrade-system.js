/* Local demo helpers. Upgrade result and inventory changes are not server-authoritative. */
(function (root) {
  'use strict';
  const MIN_CHANCE = 1;
  const MAX_CHANCE = 90;
  const COEFFICIENT = 90;
  function chanceFor(sourceValue, targetValue) {
    const source = Number(sourceValue), target = Number(targetValue);
    if (!Number.isFinite(source) || !Number.isFinite(target) || source <= 0 || target <= source) return 0;
    const raw = source / target * COEFFICIENT;
    return raw < MIN_CHANCE ? 0 : Math.min(MAX_CHANCE, Math.floor(raw));
  }
  function candidates(sourceValue, items) {
    return items.map(item => ({ item, chance: chanceFor(sourceValue, item.value) })).filter(row => row.chance >= MIN_CHANCE && row.chance <= MAX_CHANCE);
  }
  function closest(sourceValue, items, requestedChance) {
    const rows = candidates(sourceValue, items);
    if (!rows.length) return null;
    const requested = Math.max(MIN_CHANCE, Math.min(MAX_CHANCE, Number(requestedChance) || MIN_CHANCE));
    rows.sort((a, b) => Math.abs(a.chance - requested) - Math.abs(b.chance - requested) || a.item.value - b.item.value);
    return rows[0];
  }
  function roll(chance, random = Math.random) {
    return random() * 100 < Number(chance);
  }
  root.SkrzyneczkowoUpgrade = Object.freeze({ MIN_CHANCE, MAX_CHANCE, COEFFICIENT, chanceFor, candidates, closest, roll });
})(typeof window !== 'undefined' ? window : globalThis);
