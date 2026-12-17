import test from 'node:test';
import assert from 'node:assert/strict';
import { TOOLS, VISIBLE_TOOLS } from '../lib/toolHubTools.mjs';

test('only the selected tools are listed for members', () => {
  assert.deepEqual(VISIBLE_TOOLS.map((t) => t.key).sort(), [
    'adventure-stall', 'charm-sailing-optimizer', 'dragons-caravan-optimizer', 'governor-gear-sailing-tool',
    'masters', 'pet-refinement', 'pets',
  ]);
});

test('hidden tools stay registered', () => {
  for (const key of ['hero-gear', 'governor-gear', 'charms', 'construction', 'research', 'account-progression']) {
    const tool = TOOLS.find((t) => t.key === key);
    assert.ok(tool, key);
    assert.equal(tool.hidden, true, key);
  }
});
