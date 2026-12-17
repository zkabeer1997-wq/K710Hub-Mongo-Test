// Pet Refinement: Common Refinement Marks calculator.
// Each pet's refinement bar is split into six bands. The percentage listed for a band is the
// stat bonus at the top (cap) of that band; the band starts where the previous one ends.

export const REFINEMENT_BANDS = [
  { key: 'common', name: 'Common', color: 'Grey', swatch: '#9a9a9a', marksPerPercent: 25 },
  { key: 'uncommon', name: 'Uncommon', color: 'Green', swatch: '#6fbf5f', marksPerPercent: 25 },
  { key: 'rare', name: 'Rare', color: 'Blue', swatch: '#5a9be0', marksPerPercent: 46 },
  { key: 'epic', name: 'Epic', color: 'Purple', swatch: '#a774e0', marksPerPercent: 65 },
  { key: 'mythic', name: 'Mythic', color: 'Gold', swatch: '#e8b84a', marksPerPercent: 80 },
  { key: 'legendary', name: 'Legendary', color: 'Red', swatch: '#e0564a', marksPerPercent: 240 },
];

// Band caps in the order of REFINEMENT_BANDS. `approx` marks caps reported as approximate.
const PET_GROUPS = [
  { pets: ['Gray Wolf'], caps: [1.01, 2.01, 3.35, 4.69, 6.7, 8.7] },
  { pets: ['Lynx', 'Bison'], caps: [2.01, 4.02, 6.7, 9.39, 13.41, 17.4] },
  { pets: ['Cheetah', 'Moose'], caps: [3.02, 6.03, 10.06, 14.08, 20.11, 26] },
  { pets: ['Lion', 'Grizzly Bear'], caps: [4.36, 8.72, 14.53, 20.34, 29.05, 38] },
  { pets: ['Giant Rhino', 'Mighty Bison'], caps: [6.7, 13.41, 22.35, 31.28, 44.69, 58] },
  { pets: ['Great Moose', 'Alpha Black Panther'], caps: [7.37, 14.75, 24.58, 34.41, 49.16, 63.9], approx: [true, true, true, false, false, false] },
  { pets: ['Regal White Lion', 'Ironclad Elephant', 'Ironclad Bear'], caps: [8.71, 17.43, 29.05, 40.67, 58.1, 75.5], approx: [true, true, true, false, false, false] },
];

const slug = name => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const REFINEMENT_PETS = PET_GROUPS.flatMap(group => group.pets.map(name => ({
  key: slug(name),
  name,
  sharedWith: group.pets.filter(other => other !== name),
  bands: REFINEMENT_BANDS.map((band, i) => ({
    key: band.key,
    start: i === 0 ? 0 : group.caps[i - 1],
    cap: group.caps[i],
    approx: Boolean(group.approx?.[i]),
  })),
})));

export const DEFAULT_MARK_RATES = Object.fromEntries(REFINEMENT_BANDS.map(b => [b.key, b.marksPerPercent]));

const round2 = value => Math.round(value * 100) / 100;

export function findPet(key) {
  return REFINEMENT_PETS.find(pet => pet.key === key) || null;
}

// The band that contains a percentage. A value exactly on a boundary belongs to the band it caps,
// unless `preferKey` names the next band (the player told us they have just entered it).
export function bandForPercent(pet, percent, preferKey) {
  if (!pet) return null;
  const preferred = pet.bands.find(b => b.key === preferKey);
  if (preferred && percent >= preferred.start && percent <= preferred.cap) return preferred.key;
  const found = pet.bands.find(b => percent <= b.cap) || pet.bands[pet.bands.length - 1];
  return found.key;
}

export function calculateRefinementMarks({ petKey, current, goal, rates = DEFAULT_MARK_RATES }) {
  const pet = findPet(petKey);
  if (!pet) return { error: 'Choose a pet.' };
  const max = pet.bands[pet.bands.length - 1].cap;
  if (!Number.isFinite(current) || current < 0) return { error: 'Enter your current stat percentage.' };
  if (current > max) return { error: `${pet.name} caps at ${max}%.` };
  if (!Number.isFinite(goal)) return { error: 'Choose a goal band or enter a goal percentage.' };
  if (goal > max) return { error: `${pet.name} caps at ${max}% — set a goal at or below that.` };
  if (goal <= current) return { error: 'Your goal must be higher than your current percentage.' };

  const segments = [];
  for (const band of pet.bands) {
    const from = Math.max(current, band.start);
    const to = Math.min(goal, band.cap);
    if (to <= from) continue;
    const rate = rates[band.key] ?? DEFAULT_MARK_RATES[band.key];
    const span = to - from;
    segments.push({ band: band.key, from: round2(from), to: round2(to), span: round2(span), rate, marks: span * rate });
  }
  const rounded = segments.map(s => ({ ...s, marks: Math.ceil(s.marks - 1e-9) }));
  return {
    pet: pet.name,
    current,
    goal,
    gain: round2(goal - current),
    total: rounded.reduce((sum, s) => sum + s.marks, 0),
    segments: rounded,
  };
}
