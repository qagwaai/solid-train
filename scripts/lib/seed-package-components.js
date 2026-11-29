'use strict';

// Offline preparation only. These helpers never connect to a database.
const assert = require('node:assert/strict');
const { MessageHandlerContext } = require('../../src/handlers/message-handler-context');
const { createSeedMarketPayload } = require('../../src/handlers/context/context-bootstrap-service');
const { materializeStationSnapshotAsync } = require('../../src/handlers/context/orbital-math');
const { cacheSeededNpc } = require('../../src/handlers/context/npc-service');
const { buildSeededMarketsForSolarSystem } = require('../../src/model/solar-system-market-seed');
const {
  buildSeededCelestialBodiesForSolarSystem,
} = require('../../src/model/solar-system-celestial-seed');
const { buildSeededNpcsForSolarSystem } = require('../../src/model/solar-system-npc-seed');
const { buildCopperValeSeedPlan } = require('../../src/model/copper-vale-seed-lifecycle');
const { buildCopperValeDensityPlan } = require('../../src/model/copper-vale-market-density-lifecycle');
const { getStarCatalogEntries } = require('../../src/model/star-catalog');
const { getSolarSystemRegistry } = require('../../src/model/solar-system-registry');

const EPOCH = '2000-01-01T12:00:00.000Z';

function context() {
  return new MessageHandlerContext({
    databaseService: null,
    log: () => {},
    getCurrentTimestamp: () => EPOCH,
  });
}

function unique(records, field) {
  const ids = records.map((record) => record[field]);
  assert.ok(ids.every((id) => typeof id === 'string' && id), `Missing ${field}`);
  assert.equal(new Set(ids).size, ids.length, `Duplicate ${field}`);
}

async function buildSol() {
  const ctx = context();
  const bodies = buildSeededCelestialBodiesForSolarSystem('sol', EPOCH);
  unique(bodies, 'id');
  const bodyById = new Map(bodies.map((body) => [body.id, body]));
  // Strictly offline; do not invoke the context's database lookup.
  ctx.getCelestialBodyByIdAsync = async (id) => bodyById.get(id) || null;
  const definitions = buildSeededMarketsForSolarSystem('sol', EPOCH);
  const markets = [];
  for (const definition of definitions) {
    const payload = createSeedMarketPayload(ctx, definition, EPOCH);
    markets.push(await materializeStationSnapshotAsync(ctx, payload));
  }
  unique(markets, 'marketId');
  assert.ok(bodies.length && markets.length, 'Missing Sol seed');
  const npcs = buildSeededNpcsForSolarSystem('sol', EPOCH);
  const owners = [], busts = [];
  for (const npc of npcs) {
    const owner = cacheSeededNpc(ctx, npc, EPOCH);
    assert.ok(owner && markets.some((market) => market.marketId === owner.marketId),
      `Invalid NPC owner: ${npc.npcId}`);
    owners.push(owner);
    const bust = ctx.npcBustsById.get(npc.npcId);
    assert.ok(bust, `Missing NPC bust: ${npc.npcId}`);
    // Use the same deterministic seed timestamp as the owner record.
    busts.push({ ...bust, createdAt: EPOCH, updatedAt: EPOCH });
  }
  unique(owners, 'npcId');
  assert.ok(owners.length && busts.every(Boolean), 'Missing authored NPCs or busts');
  return { epoch: EPOCH, bodies, markets, owners, busts };
}

// Merge only the explicitly archived legacy placements with the current
// authored seed defaults. Fail rather than silently accepting changed labels.
function buildLegacyMarkets(preservedBySystem) {
  const ctx = context();
  const result = [];
  const expectedSystems = ['alpha-centauri', 'barnards-star'];
  assert.deepEqual(Object.keys(preservedBySystem).sort(), expectedSystems);
  for (const system of expectedSystems) {
    const definitions = buildSeededMarketsForSolarSystem(system, EPOCH);
    const preserved = preservedBySystem[system];
    assert.ok(Array.isArray(preserved), `Missing legacy markets for ${system}`);
    assert.deepEqual(
      preserved.map((market) => market.marketId).sort(),
      definitions.map((market) => market.marketId).sort(),
      `Legacy market identities changed: ${system}`
    );
    for (const snapshot of preserved) {
      const definition = definitions.find((market) => market.marketId === snapshot.marketId);
      for (const key of ['solarSystemId', 'marketName', 'siteName', 'siteType']) {
        assert.equal(snapshot[key], definition[key], `Legacy ${snapshot.marketId}.${key} changed`);
      }
      assert.ok(snapshot.spatial && snapshot.trajectory, `Missing legacy snapshot: ${snapshot.marketId}`);
      result.push({
        ...createSeedMarketPayload(ctx, definition, EPOCH),
        spatial: snapshot.spatial,
        trajectory: snapshot.trajectory,
        ...(snapshot.stationPlacement ? { stationPlacement: snapshot.stationPlacement } : {}),
      });
    }
  }
  unique(result, 'marketId');
  return result;
}

function buildCopperVale() {
  const seed = buildCopperValeSeedPlan();
  const density = buildCopperValeDensityPlan();
  assert.equal(density.baselinePlanSha256, seed.planSha256, 'Copper Vale baseline mismatch');
  unique([...seed.bodies], 'id');
  unique([seed.market, ...density.markets], 'marketId');
  return { seed, density };
}

function buildCatalogs() {
  const stars = getStarCatalogEntries();
  const systems = getSolarSystemRegistry();
  unique(stars, 'starId');
  unique(systems, 'id');
  assert.ok(stars.length && systems.length, 'Missing catalog');
  return { stars, systems };
}

module.exports = { EPOCH, buildSol, buildLegacyMarkets, buildCopperVale, buildCatalogs };
