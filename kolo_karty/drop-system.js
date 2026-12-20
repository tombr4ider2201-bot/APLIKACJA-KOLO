/* Local demonstration only: this module is not a trusted server-side draw. */
(function (root) {
  'use strict';
  const STAR_DROP_CHANCE = 0.10;
  const TIERS = Object.freeze([
    { key: 'consumer', name: 'NIEBIESKI', english: 'BLUE', color: '#6684e8' },
    { key: 'industrial', name: 'FIOLETOWY', english: 'PURPLE', color: '#a35be4' },
    { key: 'classified', name: 'RÓŻOWY', english: 'PINK', color: '#e453bd' },
    { key: 'covert', name: 'CZERWONY', english: 'RED', color: '#e75858' },
    { key: 'rare', name: 'ZŁOTY', english: 'GOLD', color: '#eacb4b' }
  ]);
  const DEFAULT_NORMAL_CHANCES = Object.freeze({ consumer: 70, industrial: 20, classified: 7, covert: 2.5, rare: 0.5 });
  const cloneDefault = () => ({ ...DEFAULT_NORMAL_CHANCES });
  const itemWeight = item => {
    const weight = Number(item.selectionWeight ?? item.weight ?? 1);
    return Number.isFinite(weight) && weight > 0 ? weight : 0;
  };
  function validateCase(box, config = box?.dropConfig) {
    if (!box || !Array.isArray(box.pool)) return { valid: false, errors: ['Brak puli przedmiotów.'] };
    const errors = [];
    const chances = config?.normalChances || DEFAULT_NORMAL_CHANCES;
    for (const tier of TIERS) {
      const pool = box.pool.filter(item => item.rarity === tier.key);
      if (!pool.length) errors.push('Pusta pula '+tier.english+'.');
      const weights = pool.map(item => Number(item.selectionWeight ?? item.weight ?? 1));
      if (weights.some(weight => !Number.isFinite(weight) || weight < 0) || weights.reduce((sum, weight) => sum + weight, 0) <= 0) errors.push('Nieprawidłowa waga puli '+tier.english+'.');
      const chance = Number(chances[tier.key]);
      if (!Number.isFinite(chance) || chance < 0) errors.push('Nieprawidłowa szansa '+tier.english+'.');
    }
    const total = TIERS.reduce((sum, tier) => sum + Number(chances[tier.key] || 0), 0);
    if (Math.abs(total - 100) > 0.000001) errors.push('Szanse zwykłego losowania muszą sumować się do 100%.');
    return { valid: errors.length === 0, errors, normalTotal: total };
  }
  function pickWeighted(items, random) {
    if (!items.length) throw new Error('Nie można losować z pustej puli.');
    const total = items.reduce((sum, item) => sum + itemWeight(item), 0);
    if (!(total > 0)) throw new Error('Pula nie ma dodatniej wagi.');
    let roll = random() * total;
    for (const item of items) {
      roll -= itemWeight(item);
      if (roll < 0) return item;
    }
    return items[items.length - 1];
  }
  function draw(box, random = Math.random) {
    const validation = validateCase(box);
    if (!validation.valid) throw new Error(validation.errors.join(' '));
    const starDrop = random() < STAR_DROP_CHANCE;
    const chances = box.dropConfig?.normalChances || DEFAULT_NORMAL_CHANCES;
    let tier;
    if (starDrop) tier = 'rare';
    else {
      let roll = random() * 100;
      tier = TIERS[TIERS.length - 1].key;
      for (const candidate of TIERS) {
        roll -= Number(chances[candidate.key]);
        if (roll < 0) { tier = candidate.key; break; }
      }
    }
    const item = pickWeighted(box.pool.filter(row => row.rarity === tier), random);
    return { item, starDrop, tier };
  }
  function itemChances(box) {
    const chances = box.dropConfig?.normalChances || DEFAULT_NORMAL_CHANCES;
    const valid = validateCase(box);
    if (!valid.valid) return [];
    return box.pool.map(item => {
      const tier = item.rarity;
      const tierPool = box.pool.filter(row => row.rarity === tier);
      const totalWeight = tierPool.reduce((sum, row) => sum + itemWeight(row), 0);
      const share = itemWeight(item) / totalWeight;
      const normalPercent = 0.9 * Number(chances[tier]) * share;
      const starPercent = tier === 'rare' ? 10 * share : 0;
      return { item, normalPercent, starPercent, totalPercent: normalPercent + starPercent };
    });
  }
  function effectiveTierChances(box) {
    const chances = box.dropConfig?.normalChances || DEFAULT_NORMAL_CHANCES;
    return Object.fromEntries(TIERS.map(tier => [tier.key, 0.9 * Number(chances[tier.key]) + (tier.key === 'rare' ? 10 : 0)]));
  }
  root.SkrzyneczkowoDrops = Object.freeze({ STAR_DROP_CHANCE, TIERS, DEFAULT_NORMAL_CHANCES, cloneDefault, validateCase, draw, itemChances, effectiveTierChances });
})(typeof window !== 'undefined' ? window : globalThis);
