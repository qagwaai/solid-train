'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { prepareMarketSeedUpdate } = require('../src/db/service/seed-market-update');

function inventory(itemId, stock, maxStock = 10) {
  return {
    itemId,
    stock,
    maxStock,
    restockPerInterval: 1,
    marketCanBuy: true,
    marketCanSell: true,
  };
}

function market() {
  return {
    marketId: 'market-1',
    solarSystemId: 'sol',
    marketName: 'Old name',
    spatial: { frame: 'barycentric', solarSystemId: 'sol', epochMs: 1 },
    inventory: [inventory('ore', 4), inventory('retained', 2)],
    ledger: [{ transactionId: 'transaction-1' }],
    shipListings: [{ listingId: 'listing-1' }],
    lastRestockAt: '2026-01-01',
  };
}

test('market update targets approved fields and inventory settings, preserving gameplay', () => {
  const existing = market();
  const seed = {
    ...market(),
    marketName: 'New name',
    spatial: { frame: 'barycentric', solarSystemId: 'sol', epochMs: 99 },
    inventory: [
      { ...inventory('ore', 8, 12), marketCanSell: false },
      inventory('new-item', 6),
    ],
    ledger: [],
    shipListings: [],
    lastRestockAt: '2027-01-01',
  };
  assert.deepEqual(prepareMarketSeedUpdate(existing, seed), {
    set: { marketName: 'New name' },
    unset: [],
    inventoryUpdates: [
      { itemId: 'ore', fields: { maxStock: 12, marketCanSell: false } },
    ],
    inventoryAdditions: [inventory('new-item', 6)],
  });
  assert.equal(existing.inventory[0].stock, 4);
  assert.equal(existing.inventory[1].itemId, 'retained');
});

test('market update rejects incompatible stock and identity', () => {
  const existing = market();
  const seed = market();
  seed.inventory[0] = inventory('ore', 3, 3);
  assert.throws(() => prepareMarketSeedUpdate(existing, seed), /stock exceeds/);
  seed.inventory[0] = inventory('ore', 4);
  seed.solarSystemId = 'other';
  assert.throws(() => prepareMarketSeedUpdate(existing, seed), /identity conflict/);
  seed.solarSystemId = 'sol';
  seed.spatial.frame = 'other';
  assert.throws(() => prepareMarketSeedUpdate(existing, seed), /frame conflict/);
});

test('market update rejects duplicate and invalid inventory entries', () => {
  const existing = market();
  const seed = market();
  seed.inventory.push(inventory('ore', 1));
  assert.throws(() => prepareMarketSeedUpdate(existing, seed), /duplicate itemId/);
  seed.inventory.pop();
  seed.inventory[0].marketCanBuy = 'yes';
  assert.throws(() => prepareMarketSeedUpdate(existing, seed), /invalid stock or settings/);
});

test('market trajectory updates preserve unclassified nested fields', () => {
  const existing = market();
  existing.trajectory = {
    kind: 'orbital-elements',
    extra: 'preserve',
    orbit: { anchorBodyId: 'old', epoch: 'old', extra: 'preserve' },
  };
  existing.stationPlacement = {
    kind: 'body-orbit',
    region: 'L1',
    extra: 'preserve',
  };
  const seed = market();
  seed.trajectory = { kind: 'orbital-elements', orbit: { anchorBodyId: 'new', epoch: 'new' } };
  seed.stationPlacement = { kind: 'body-orbit' };
  assert.deepEqual(prepareMarketSeedUpdate(existing, seed), {
    set: { 'trajectory.orbit.anchorBodyId': 'new', 'trajectory.orbit.epoch': 'new' },
    unset: ['stationPlacement.region'],
    inventoryUpdates: [],
    inventoryAdditions: [],
  });
  seed.trajectory.orbit = null;
  assert.throws(() => prepareMarketSeedUpdate(existing, seed), /unclassified fields/);
});

test('market trajectory can be initialized without importing unclassified fields', () => {
  const existing = market();
  existing.trajectory = null;
  const seed = market();
  seed.trajectory = {
    kind: 'orbital-elements',
    extra: 'ignore',
    orbit: { anchorBodyId: 'host', extra: 'ignore' },
  };
  assert.deepEqual(prepareMarketSeedUpdate(existing, seed).set, {
    trajectory: { kind: 'orbital-elements', orbit: { anchorBodyId: 'host' } },
  });
});

test('market provenance updates source fields without replacing unclassified data', () => {
  const existing = market();
  existing.provenance = { origin: 'hypothetical', policyVersion: 'v1', extra: 'preserve' };
  const seed = market();
  seed.provenance = { origin: 'hypothetical', policyVersion: 'v2', extra: 'ignore' };
  assert.deepEqual(prepareMarketSeedUpdate(existing, seed).set, { 'provenance.policyVersion': 'v2' });
  seed.provenance = null;
  assert.throws(() => prepareMarketSeedUpdate(existing, seed), /unclassified fields/);
});
