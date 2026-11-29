'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  prepareStarSeedUpdate,
  prepareSystemSeedUpdate,
} = require('../src/db/service/seed-catalog-update');

test('star update preserves present scientific facts, including zero, while updating labels', () => {
  const existing = {
    starId: 'star-1',
    systemId: 'system-1',
    properName: 'Old name',
    massSolar: 0,
    luminositySolar: null,
    positionPc: { x: 0, y: null, z: 2 },
  };
  const seed = {
    ...existing,
    properName: 'New name',
    systemRole: 'secondary',
    massSolar: 5,
    luminositySolar: 1,
    positionPc: { x: 8, y: 1, z: 3 },
  };
  assert.deepEqual(prepareStarSeedUpdate(existing, seed), {
    properName: 'New name',
    systemRole: 'secondary',
    luminositySolar: 1,
    'positionPc.y': 1,
  });
  seed.systemId = 'other';
  assert.throws(() => prepareStarSeedUpdate(existing, seed), /identity conflict/);
});

test('system update preserves generation identity and leaves derived fields for reconciliation', () => {
  const existing = {
    id: 'system-1',
    displayName: 'Old name',
    generationSeed: 42,
    positionPc: { x: 0, y: 0, z: 0 },
    planetCount: 7,
  };
  const seed = {
    ...existing,
    displayName: 'New name',
    positionPc: { x: 3, y: 4, z: 5 },
    planetCount: 1,
  };
  assert.deepEqual(prepareSystemSeedUpdate(existing, seed), { displayName: 'New name' });
  seed.generationSeed = 43;
  assert.throws(() => prepareSystemSeedUpdate(existing, seed), /generation seed conflict/);
});
