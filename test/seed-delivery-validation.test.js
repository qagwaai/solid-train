'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { sha256 } = require('../src/model/copper-vale-catalog-reconciliation');
const {
  validateSeedDelivery,
  validateMarketGeometry,
} = require('../src/db/service/seed-delivery-validation');

const BULK = 'artifacts/non-sol-bulk-v1-delivery/system-1.json';
const DENSITY = 'artifacts/non-sol-market-density-v2/system-1.json';

function market(id) {
  return {
    marketId: id,
    solarSystemId: 'system-1',
    inventory: [{
      itemId: 'ore', stock: 5, maxStock: 10, restockPerInterval: 1,
      marketCanBuy: true, marketCanSell: true,
    }],
    shipListings: [],
    ledger: [],
    lastRestockAt: '2026-01-01',
  };
}

function plan(payload) {
  return { ...payload, planSha256: sha256(payload) };
}

function fixture() {
  const bulk = plan({
    schemaVersion: 'non-sol-bulk-hypothetical-v1',
    systemId: 'system-1',
    status: 'ready',
    baseBodies: [{ id: 'body-1', spatial: { solarSystemId: 'system-1' } }],
    generatedBodies: [],
    market: market('market-1'),
  });
  const density = plan({
    schemaVersion: 'non-sol-market-density-v2',
    systemId: 'system-1',
    status: 'ready',
    baselinePlanSha256: bulk.planSha256,
    markets: [market('market-2')],
    preservedMarkets: [],
  });
  return { bulk, density };
}

function archiveFor(plans) {
  const data = new Map([
    [BULK, Buffer.from(JSON.stringify(plans.bulk))],
    [DENSITY, Buffer.from(JSON.stringify(plans.density))],
  ]);
  const manifest = Object.fromEntries([...data].map(([name, bytes]) => [
    name,
    { bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') },
  ]));
  data.set('delivery-manifest.json', Buffer.from(JSON.stringify(manifest)));
  return {
    entries: data,
    async read(name, maxBytes) {
      const bytes = data.get(name);
      if (!bytes || bytes.length > maxBytes) throw new Error('Missing or oversized entry');
      return bytes;
    },
  };
}

test('validates delivery hashes, linked plans, catalog systems and unique identities', async () => {
  const progress = [];
  const result = await validateSeedDelivery(
    archiveFor(fixture()),
    new Set(['sol', 'exo-gj-9066', 'system-1']),
    (message) => progress.push(message)
  );
  assert.deepEqual(progress, [
    '[seed] Checking delivery files: 0% (0/2 processed)',
    '[seed] Checking delivery files: 50% (1/2 processed)',
    '[seed] Checking delivery files: 100% (2/2 processed)',
  ]);
  assert.equal(result.systemCount, 1);
  assert.deepEqual([...result.bodyIds], ['body-1']);
  assert.deepEqual([...result.marketIds], ['market-1', 'market-2']);
  await assert.rejects(
    validateSeedDelivery(archiveFor(fixture()), new Set(['sol', 'exo-gj-9066'])),
    /Catalog system identities/
  );
});

test('rejects altered plans and mismatched or duplicate identities even with fresh file digests', async () => {
  const altered = fixture();
  altered.bulk.baseBodies[0].id = 'changed';
  await assert.rejects(validateSeedDelivery(archiveFor(altered)), /plan digest mismatch/);

  const badLink = fixture();
  badLink.density = plan({ ...badLink.density, planSha256: undefined, baselinePlanSha256: 'wrong' });
  delete badLink.density.planSha256;
  badLink.density = plan(badLink.density);
  await assert.rejects(validateSeedDelivery(archiveFor(badLink)), /baseline does not match/);

  const duplicate = fixture();
  const { planSha256, ...payload } = duplicate.density;
  duplicate.density = plan({ ...payload, markets: [market('market-1')] });
  await assert.rejects(validateSeedDelivery(archiveFor(duplicate)), /duplicate market ID/);
});

test('rejects a payload whose delivery manifest digest does not match', async () => {
  const archive = archiveFor(fixture());
  archive.entries.set(BULK, Buffer.from('tampered'));
  await assert.rejects(validateSeedDelivery(archive), /digest mismatch/);
});

test('rejects station orbits that intersect the host or reference the wrong body', () => {
  const station = {
    marketId: 'station',
    solarSystemId: 'system-1',
    siteType: 'station',
    trajectory: {
      kind: 'orbital-elements',
      orbit: {
        anchorBodyId: 'body-1',
        orbitType: 'circular',
        semiMajorAxisKm: 20,
        eccentricity: 0,
        inclinationDeg: 0,
        longitudeOfAscendingNodeDeg: 0,
        argumentOfPeriapsisDeg: 0,
        meanAnomalyAtEpochDeg: 0,
        orbitalPeriodSec: 60,
        epoch: '2026-01-01T00:00:00.000Z',
      },
    },
  };
  const bodies = new Map([
    ['body-1', {
      id: 'body-1',
      spatial: { solarSystemId: 'system-1' },
      physicalCatalog: { meanRadiusKm: 10 },
    }],
  ]);
  assert.doesNotThrow(() => validateMarketGeometry(station, bodies));
  station.trajectory.orbit.eccentricity = 0.5;
  assert.throws(() => validateMarketGeometry(station, bodies), /orbital geometry/);
  station.trajectory.orbit.eccentricity = 0;
  station.trajectory.orbit.anchorBodyId = 'other';
  assert.throws(() => validateMarketGeometry(station, bodies), /orbital geometry/);
});
