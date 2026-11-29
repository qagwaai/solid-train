'use strict';

const { createHash } = require('node:crypto');
const { sha256 } = require('../../model/copper-vale-catalog-reconciliation');
const { assertCatalogIdentityAssignments } = require('../../model/catalog-identity');
const { assertUniverseRelationships } = require('../../model/celestial-universe-metadata');
const { normalizeStationPlacement } = require('../../model/station-placement');
const { prepareMarketSeedUpdate } = require('./seed-market-update');
const { parseSeedJson } = require('./seed-package-manifest');
const { seedProgress } = require('./seed-progress');

const BULK = 'artifacts/non-sol-bulk-v1-delivery/';
const DENSITY = 'artifacts/non-sol-market-density-v2/';
const MAX_FILE_BYTES = 64 * 1024 * 1024;
const MAX_MANIFEST_BYTES = 16 * 1024 * 1024;
const REPORTS = new Set([
  `${BULK}dry-run.json`,
  `${BULK}header.json`,
  `${DENSITY}offline-report.json`,
]);

function parseJson(buffer, name) {
  try {
    return parseSeedJson(buffer);
  } catch (error) {
    throw new Error(`Invalid seed delivery JSON ${name}: ${error.message}`, { cause: error });
  }
}

function addUnique(ids, value, label) {
  if (typeof value !== 'string' || !value.trim() || ids.has(value)) {
    throw new Error(`Invalid or duplicate ${label}: ${value}`);
  }
  ids.add(value);
}

function validateMarket(market, systemId) {
  if (
    !market ||
    market.solarSystemId !== systemId ||
    !Array.isArray(market.shipListings) ||
    !Array.isArray(market.ledger) ||
    !market.lastRestockAt
  ) {
    throw new Error(`Invalid market initialization in ${systemId}`);
  }
  prepareMarketSeedUpdate(market, market);
}

function validateMarketGeometry(market, bodies) {
  if (market.siteType !== 'station') return;
  const orbit = market.trajectory?.orbit;
  const host = bodies.get(orbit?.anchorBodyId);
  const radius = host?.physicalCatalog?.meanRadiusKm;
  if (
    market.trajectory?.kind !== 'orbital-elements' ||
    !host ||
    host.spatial?.solarSystemId !== market.solarSystemId ||
    (market.parentCelestialBodyId && market.parentCelestialBodyId !== host.id) ||
    !Number.isFinite(radius) ||
    radius <= 0 ||
    !Number.isFinite(orbit?.semiMajorAxisKm) ||
    orbit.semiMajorAxisKm <= 0 ||
    !['circular', 'elliptical'].includes(orbit.orbitType) ||
    !Number.isFinite(orbit.eccentricity) ||
    orbit.eccentricity < 0 ||
    orbit.eccentricity > 0.99 ||
    ![
      'inclinationDeg',
      'longitudeOfAscendingNodeDeg',
      'argumentOfPeriapsisDeg',
      'meanAnomalyAtEpochDeg',
    ].every((field) => Number.isFinite(orbit[field])) ||
    !Number.isFinite(Date.parse(orbit.epoch)) ||
    !Number.isFinite(orbit.orbitalPeriodSec) ||
    orbit.orbitalPeriodSec < 1 ||
    orbit.semiMajorAxisKm * (1 - orbit.eccentricity) <= radius
  ) {
    throw new Error(`Invalid station host or orbital geometry: ${market.marketId}`);
  }
  normalizeStationPlacement(market.stationPlacement, market.trajectory);
}

async function validateSeedDelivery(archive, catalogSystemIds, progress = () => {}) {
  const manifest = parseJson(await archive.read('delivery-manifest.json', MAX_MANIFEST_BYTES),
    'delivery-manifest.json');
  if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) {
    throw new Error('Invalid seed delivery manifest');
  }
  const names = Object.keys(manifest);
  if (
    archive.entries.size !== names.length + 1 ||
    names.some((name) => !archive.entries.has(name))
  ) {
    throw new Error('Seed delivery entries do not match manifest');
  }
  const bodyIds = new Set();
  const marketIds = new Set();
  const preservedMarkets = new Map();
  const marketRecords = new Map();
  const bulk = new Map();
  const density = new Map();
  const bodyMaps = new Map();
  const densityMarkets = new Map();
  const advance = seedProgress(progress, 'Checking delivery files', names.length);
  for (const name of names) {
    const meta = manifest[name];
    if (
      !meta ||
      typeof meta !== 'object' ||
      !Number.isSafeInteger(meta.bytes) ||
      meta.bytes < 0 ||
      meta.bytes > MAX_FILE_BYTES ||
      typeof meta.sha256 !== 'string' ||
      !/^[a-f0-9]{64}$/.test(meta.sha256)
    ) {
      throw new Error(`Invalid seed delivery digest metadata: ${name}`);
    }
    const bytes = await archive.read(name, meta.bytes);
    if (bytes.length !== meta.bytes || createHash('sha256').update(bytes).digest('hex') !== meta.sha256) {
      throw new Error(`Seed delivery digest mismatch: ${name}`);
    }
    if (
      REPORTS.has(name) ||
      !name.endsWith('.json') ||
      (!name.startsWith(BULK) && !name.startsWith(DENSITY))
    ) {
      advance();
      continue;
    }
    const plan = parseJson(bytes, name);
    if (
      !plan ||
      !['non-sol-bulk-hypothetical-v1', 'non-sol-market-density-v2'].includes(plan.schemaVersion)
    ) {
      advance();
      continue;
    }
    const isBulk = plan.schemaVersion === 'non-sol-bulk-hypothetical-v1';
    const directory = isBulk ? BULK : DENSITY;
    const systemId = plan.systemId;
    if (
      typeof systemId !== 'string' ||
      !systemId ||
      ['sol', 'exo-gj-9066'].includes(systemId) ||
      name !== `${directory}${systemId}.json` ||
      plan.status !== 'ready'
    ) throw new Error(`Invalid seed delivery plan identity: ${name}`);
    const { planSha256, ...payload } = plan;
    if (typeof planSha256 !== 'string' || sha256(payload) !== planSha256) {
      throw new Error(`Seed delivery plan digest mismatch: ${name}`);
    }
    if (isBulk) {
      if (bulk.has(systemId) || !Array.isArray(plan.baseBodies) || !Array.isArray(plan.generatedBodies)) {
        throw new Error(`Invalid bulk plan: ${name}`);
      }
      for (const body of [...plan.baseBodies, ...plan.generatedBodies]) {
        if (body?.spatial?.solarSystemId !== systemId) {
          throw new Error(`Body system identity mismatch: ${name}`);
        }
        addUnique(bodyIds, body.id, 'body ID');
      }
      const bodies = [...plan.baseBodies, ...plan.generatedBodies];
      assertCatalogIdentityAssignments(bodies);
      assertUniverseRelationships(bodies);
      validateMarket(plan.market, systemId);
      const byId = new Map(bodies.map((body) => [body.id, body]));
      validateMarketGeometry(plan.market, byId);
      bodyMaps.set(systemId, byId);
      addUnique(marketIds, plan.market.marketId, 'market ID');
      marketRecords.set(plan.market.marketId, plan.market);
      bulk.set(systemId, planSha256);
    } else {
      if (density.has(systemId) || !Array.isArray(plan.markets) || !Array.isArray(plan.preservedMarkets)) {
        throw new Error(`Invalid density plan: ${name}`);
      }
      for (const market of plan.preservedMarkets) {
        if (market?.solarSystemId !== systemId) throw new Error(`Invalid preserved market: ${name}`);
        addUnique(marketIds, market.marketId, 'market ID');
        preservedMarkets.set(market.marketId, market);
        marketRecords.set(market.marketId, market);
      }
      for (const market of plan.markets) {
        validateMarket(market, systemId);
        addUnique(marketIds, market.marketId, 'market ID');
        marketRecords.set(market.marketId, market);
      }
      densityMarkets.set(systemId, plan.markets);
      density.set(systemId, plan.baselinePlanSha256);
    }
    advance();
  }
  if (!bulk.size || bulk.size !== density.size) throw new Error('Bulk and density cohorts differ');
  for (const [systemId, digest] of bulk) {
    if (density.get(systemId) !== digest) {
      throw new Error(`Density baseline does not match bulk plan: ${systemId}`);
    }
    for (const market of densityMarkets.get(systemId)) {
      validateMarketGeometry(market, bodyMaps.get(systemId));
    }
  }
  if (catalogSystemIds) {
    const expected = new Set(['sol', 'exo-gj-9066', ...bulk.keys()]);
    if (
      expected.size !== catalogSystemIds.size ||
      [...expected].some((id) => !catalogSystemIds.has(id))
    ) throw new Error('Catalog system identities do not match the delivery cohort');
  }
  return { systemCount: bulk.size, bodyIds, marketIds, preservedMarkets, marketRecords };
}

module.exports = { validateSeedDelivery, validateMarket, validateMarketGeometry };
