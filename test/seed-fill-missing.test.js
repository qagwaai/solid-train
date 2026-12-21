'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { collectFillMissing } = require('../src/db/service/seed-fill-missing');

test('fill-missing handles nested absent and null values without replacing present values', () => {
  const existing = {
    mass: 0,
    radius: null,
    coordinates: { x: 0, y: null },
    sources: [],
    enabled: false,
  };
  const seed = {
    mass: 4,
    radius: 5,
    coordinates: { x: 7, y: 8, z: 9 },
    sources: ['catalog'],
    enabled: true,
    unknown: null,
  };
  assert.deepEqual(collectFillMissing(existing, seed, 'physical'), {
    'physical.radius': 5,
    'physical.coordinates.y': 8,
    'physical.coordinates.z': 9,
  });
});

test('fill-missing rejects invalid nested field names and incompatible structures', () => {
  assert.throws(() => collectFillMissing({}, { 'bad.field': 1 }, 'physical'), /Invalid seed field/);
  assert.throws(
    () => collectFillMissing({ nested: 1 }, { nested: { value: 2 } }, 'physical'),
    /non-object/
  );
});
