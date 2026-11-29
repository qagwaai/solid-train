'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const {
  EPOCH, buildSol, buildCopperVale, buildLegacyMarkets, buildCatalogs,
} = require('../scripts/lib/seed-package-components');
const { buildSeededMarketsForSolarSystem } = require('../src/model/solar-system-market-seed');
const { buildDefaultShipListings } = require('../src/model/ship-market-catalog');
const { MARKET_CATALOG } = require('../src/model/market-catalog');
const { buildSeededNpcsForSolarSystem } = require('../src/model/solar-system-npc-seed');
const { sha256 } = require('../src/model/copper-vale-catalog-reconciliation');

test('Sol includes initialized markets and authored NPC owner and bust records', async () => {
  const sol = await buildSol();
  assert.equal(sol.bodies.length, 5135);
  assert.equal(sol.markets.length, 14);
  for (const market of sol.markets) {
    assert.equal(market.inventory.length, MARKET_CATALOG.length);
    assert.deepEqual(market.shipListings, buildDefaultShipListings(EPOCH));
    assert.deepEqual(market.ledger, []);
    assert.equal(market.lastRestockAt, EPOCH);
    if (market.siteType === 'station') {
      const host = sol.bodies.find((body) => body.id === market.trajectory.orbit.anchorBodyId);
      assert.ok(host);
      assert.equal(market.spatial.epochMs, host.spatial.epochMs);
    }
  }
  const npcs = buildSeededNpcsForSolarSystem('sol', EPOCH);
  assert.equal(sol.owners.length, 2);
  assert.equal(sol.busts.length, 2);
  for (const [index, npc] of npcs.entries()) {
    assert.equal(sol.owners[index].npcId, npc.npcId);
    assert.deepEqual(sol.owners[index].credits, npc.credits);
    assert.deepEqual(sol.busts[index].descriptor, npc.descriptor);
    assert.equal(sol.busts[index].deterministicSeed, npc.deterministicSeed);
    assert.equal(sol.busts[index].createdAt, EPOCH);
    assert.equal(sol.busts[index].updatedAt, EPOCH);
  }
});

test('Copper Vale separately builds linked reviewed baseline and density', () => {
  const { seed, density } = buildCopperVale();
  assert.equal(seed.bodies.length, 57);
  assert.equal(density.markets.length, 5);
  assert.equal(seed.planSha256, density.baselinePlanSha256);
  for (const market of [seed.market, ...density.markets]) {
    assert.equal(market.inventory.length, MARKET_CATALOG.length);
    assert.ok(market.shipListings.length);
    assert.deepEqual(market.ledger, []);
  }
});

test('legacy uses archived position and trajectory with authored defaults', () => {
  const snapshots = Object.fromEntries(
    ['alpha-centauri', 'barnards-star'].map((system) => [
      system,
      buildSeededMarketsForSolarSystem(system, EPOCH).map((definition) => ({
        marketId: definition.marketId,
        solarSystemId: definition.solarSystemId,
        marketName: definition.marketName,
        siteName: definition.siteName,
        siteType: definition.siteType,
        trajectory: definition.trajectory,
        spatial: { ...definition.spatial, positionKm: { x: 123, y: 456, z: 789 } },
      })),
    ])
  );
  const markets = buildLegacyMarkets(snapshots);
  assert.equal(markets.length, 3);
  for (const market of markets) {
    assert.deepEqual(market.spatial.positionKm, { x: 123, y: 456, z: 789 });
    assert.equal(market.inventory.length, MARKET_CATALOG.length);
    assert.deepEqual(market.shipListings, buildDefaultShipListings(EPOCH));
  }
  snapshots['barnards-star'][0].marketName = 'unexpected drift';
  assert.throws(() => buildLegacyMarkets(snapshots), /changed/);
});

test('catalog builders expose unique reference identities', () => {
  const { stars, systems } = buildCatalogs();
  assert.ok(stars.some((star) => star.starId === 'sol-sun'));
  assert.ok(systems.some((system) => system.id === 'sol'));
  assert.ok(systems.some((system) => system.id === 'exo-gj-9066'));
});

test('plan hash verifier rejects changed archived plan data', () => {
  const payload = { systemId: 'example', status: 'ready', data: [1, 2] };
  const plan = { ...payload, planSha256: sha256(payload) };
  const script = path.join(__dirname, '../scripts/verify-seed-plan-hashes.js');
  const run = (value) => spawnSync(process.execPath, [script], {
    input: `${JSON.stringify(value)}\n`, encoding: 'utf8',
  });
  assert.equal(run(plan).status, 0);
  const tampered = run({ ...plan, data: [1, 3] });
  assert.notEqual(tampered.status, 0);
  assert.match(tampered.stderr, /Plan hash mismatch/);
});
