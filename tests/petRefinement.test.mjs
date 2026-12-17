import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_MARK_RATES, REFINEMENT_PETS, findPet, bandForPercent, calculateRefinementMarks } from '../lib/petRefinement.mjs';

test('lists every pet with six contiguous bands', () => {
  assert.equal(REFINEMENT_PETS.length, 14);
  for (const pet of REFINEMENT_PETS) {
    assert.equal(pet.bands.length, 6);
    pet.bands.forEach((b, i) => { assert.ok(b.cap > b.start); if (i) assert.equal(b.start, pet.bands[i - 1].cap); });
  }
  assert.deepEqual(findPet('ironclad-bear').bands.map(b => b.cap), [8.71, 17.43, 29.05, 40.67, 58.1, 75.5]);
});

test('single-band cost uses that band rate', () => {
  // Gray Wolf Rare band 2.01 → 3.35 = 1.34% × 46
  assert.equal(calculateRefinementMarks({ petKey: 'gray-wolf', current: 2.01, goal: 3.35 }).total, Math.ceil(1.34 * 46));
});

test('multi-band cost sums each band at its own rate', () => {
  // Lion: 13 (Rare) → 20.34 (max Epic): 1.53% × 46 + 5.81% × 65
  const r = calculateRefinementMarks({ petKey: 'lion', current: 13, goal: 20.34 });
  assert.deepEqual(r.segments.map(s => s.band), ['rare', 'epic']);
  assert.equal(r.segments[0].marks, Math.ceil(1.53 * 46));
  assert.equal(r.segments[1].marks, Math.ceil(5.81 * 65 - 1e-9));
  assert.equal(r.total, r.segments[0].marks + r.segments[1].marks);
});

test('full Regal White Lion bar', () => {
  const r = calculateRefinementMarks({ petKey: 'regal-white-lion', current: 0, goal: 75.5 });
  assert.equal(r.segments.length, 6);
  assert.equal(r.segments.at(-1).marks, Math.ceil(17.4 * 240 - 1e-9));
});

test('custom rates are respected', () => {
  const rates = { ...DEFAULT_MARK_RATES, legendary: 300 };
  assert.equal(calculateRefinementMarks({ petKey: 'gray-wolf', current: 6.7, goal: 8.7, rates }).total, 600);
});

test('rejects bad goals', () => {
  assert.ok(calculateRefinementMarks({ petKey: 'lynx', current: 5, goal: 5 }).error);
  assert.ok(calculateRefinementMarks({ petKey: 'lynx', current: 5, goal: 30 }).error);
});

test('band lookup honours boundaries', () => {
  const wolf = findPet('gray-wolf');
  assert.equal(bandForPercent(wolf, 1.01), 'common');
  assert.equal(bandForPercent(wolf, 1.01, 'uncommon'), 'uncommon');
  assert.equal(bandForPercent(wolf, 5), 'mythic');
});
