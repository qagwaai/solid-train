'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  prepareNpcOwnerSeedUpdate,
  prepareNpcBustSeedUpdate,
  prepareNpcContactNameUpdate,
} = require('../src/db/service/seed-npc-update');

function owner() {
  return {
    npcId: 'npc-1',
    solarSystemId: 'sol',
    marketId: 'market-1',
    marketName: 'Old market',
    locationName: 'Old location',
    name: 'Old name',
    credits: { current: 50, seeded: 40, variableRange: { min: 0, max: 100 } },
    seededAt: 'original',
    updatedAt: 'original',
  };
}

test('NPC owner updates leave current credits and seed timestamps untouched', () => {
  const seed = owner();
  seed.name = 'New name';
  seed.credits = { current: 70, seeded: 60, variableRange: { min: 20, max: 80 } };
  seed.seededAt = 'later';
  assert.deepEqual(prepareNpcOwnerSeedUpdate(owner(), seed), {
    name: 'New name',
    nameHistory: ['Old name', 'New name'],
    nameRevision: 1,
    'credits.seeded': 60,
    'credits.variableRange.min': 20,
    'credits.variableRange.max': 80,
  });
});

test('NPC owner rejects incompatible credit ranges and identity changes', () => {
  const seed = owner();
  seed.credits.variableRange.max = 45;
  assert.throws(() => prepareNpcOwnerSeedUpdate(owner(), seed), /incompatible credit range/);
  seed.credits.variableRange.max = 100;
  seed.solarSystemId = 'other';
  assert.throws(() => prepareNpcOwnerSeedUpdate(owner(), seed), /identity conflict/);
});

test('NPC appearance updates only approved fields', () => {
  const existing = {
    npcId: 'npc-1',
    deterministicSeed: 'old',
    descriptor: { faceShape: 'old', custom: 'preserve' },
    appliedOverrides: [],
    createdAt: 'original',
  };
  const seed = {
    ...existing,
    descriptor: { faceShape: 'new', custom: 'do not apply' },
    createdAt: 'later',
  };
  assert.deepEqual(prepareNpcBustSeedUpdate(existing, seed), {
    'descriptor.faceShape': 'new',
  });
  seed.npcId = 'npc-2';
  assert.throws(() => prepareNpcBustSeedUpdate(existing, seed), /identity conflict/);
});
