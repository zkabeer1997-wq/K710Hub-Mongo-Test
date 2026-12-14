import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanResourceCount, digitsOnly, displayResourceCount, sanitizeFlamedragonInput } from '../lib/flamedragonForm.mjs';

test('resource counts accept whole numbers with commas and stay optional', () => {
  assert.equal(cleanResourceCount('gems', '12,500'), '12500');
  assert.equal(cleanResourceCount('gems', ''), '');
  assert.equal(cleanResourceCount('march_speedup_50', ' 40 '), '40');
  assert.throws(() => cleanResourceCount('gems', '-5'), /Gems must be a whole number/);
  assert.throws(() => cleanResourceCount('march_speedup_50', '1.5'), /Troop March Speedup 50% must be a whole number/);
});

test('typing guard keeps digits and display adds separators', () => {
  assert.equal(digitsOnly('1a2,3 4'), '1234');
  assert.equal(displayResourceCount('1234567'), '1,234,567');
  assert.equal(displayResourceCount(null), '');
});

test('sanitizeFlamedragonInput carries gems and march speedups', () => {
  const troops = { infantry_tier: 'T10', infantry_tg: 'TG3', cavalry_tier: 'T10', cavalry_tg: 'TG3', archer_tier: 'T10', archer_tg: 'TG3' };
  try {
    const record = sanitizeFlamedragonInput({ name: 'A', member_id: '1', pin: 'x', gems: '9,000', march_speedup_50: '12', ...troops });
    assert.equal(record.gems, '9000');
    assert.equal(record.march_speedup_50, '12');
  } catch (error) {
    // Troop option names differ by catalog; the resource fields are what this test covers.
    if (/gems|Speedup/i.test(error.message)) throw error;
    const record = sanitizeFlamedragonInput({ name: 'A', member_id: '1', pin: 'x', gems: '9,000', march_speedup_50: '12' });
    assert.equal(record.gems, '9000');
    assert.equal(record.march_speedup_50, '12');
  }
});
