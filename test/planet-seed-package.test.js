'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { transform } = require('../scripts/classify-planet-seed');
const { sha256 } = require('../src/model/copper-vale-catalog-reconciliation');

test('bulk and density transformations retain identity and rebind plan hashes', () => {
  const planet = {
    id: 'planet',
    bodyType: 'planet',
    createdByCharacterId: 'system-catalog',
    surfaceArchetype: 'rocky',
    planetType: null,
    physicalCatalog: { meanRadiusKm: 6371 },
  };
  const moon = { id: 'moon', bodyType: 'moon' };
  const bulkPayload = {
    systemId: 'system',
    baseBodies: [planet],
    generatedBodies: [moon],
    baseSha256: 'original',
  };
  const original = { ...bulkPayload, planSha256: sha256(bulkPayload) };
  const updated = transform('bulk', original);
  assert.equal(updated.baseBodies[0].planetType, 'rocky');
  assert.deepEqual(updated.generatedBodies, [moon]);
  assert.equal(updated.baseSha256, 'original');
  const { planSha256, ...payload } = updated;
  assert.equal(planSha256, sha256(payload));

  const densityPayload = {
    systemId: 'system',
    baselinePlanSha256: original.planSha256,
    markets: [{ marketId: 'market', stock: 5 }],
  };
  const density = transform('density',
    { ...densityPayload, planSha256: sha256(densityPayload) }, updated.planSha256);
  assert.equal(density.baselinePlanSha256, updated.planSha256);
  assert.deepEqual(density.markets, densityPayload.markets);
  const { planSha256: densityHash, ...densityRest } = density;
  assert.equal(densityHash, sha256(densityRest));
});

test('transformation rejects bad input hashes and player-created planets', () => {
  assert.throws(() => transform('bulk', {
    systemId: 'system', baseBodies: [], generatedBodies: [], planSha256: 'invalid',
  }), /Invalid bulk plan/);
  assert.throws(() => transform('sol', {
    bodies: [{ id: 'player', bodyType: 'planet', createdByCharacterId: 'player' }],
  }), /Non-seed planet/);
});
