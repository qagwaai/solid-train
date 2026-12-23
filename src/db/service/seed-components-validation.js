'use strict';

const { parseSeedJson } = require('./seed-package-manifest');
const { isDeepStrictEqual } = require('node:util');
const { projectToExpectedShape } = require('../../model/copper-vale-catalog-reconciliation');
const {
  validateMarket, validateMarketGeometry, validateSeedDelivery,
} = require('./seed-delivery-validation');
const { openSeedArchiveBuffer } = require('./seed-archive');
const { assertCatalogIdentityAssignments } = require('../../model/catalog-identity');
const { assertUniverseRelationships } = require('../../model/celestial-universe-metadata');
const reviewedFieldPolicy = require('./seed-field-policy.json');

function list(value, label) {
  if (!Array.isArray(value) || !value.length) throw new Error(`Missing seed ${label}`);
  return value;
}

function uniqueId(set, id, label) {
  if (typeof id !== 'string' || !id.trim() || set.has(id)) {
    throw new Error(`Invalid or duplicate seed ${label}: ${id}`);
  }
  set.add(id);
}

function component(components, key) {
  try {
    if (!Buffer.isBuffer(components[key])) throw new Error('Missing component bytes');
    return parseSeedJson(components[key]);
  } catch (error) {
    throw new Error(`Invalid seed component ${key}: ${error.message}`, { cause: error });
  }
}

function validateSeedFieldPolicy(policy) {
  if (
    policy?.schemaVersion !== 'stellar-seed-field-policy-v1' ||
    policy.defaultExistingRecordPolicy !== 'preserve' ||
    !Array.isArray(policy.updatePermissions)
  ) throw new Error('Invalid seed field policy metadata');
  if (policy.reviewStatus === 'complete' && !isDeepStrictEqual(policy, reviewedFieldPolicy)) {
    throw new Error('Seed field policy does not match the reviewed update permissions');
  }
}

async function validateSeedComponents(components, progress = () => {}) {
  const data = {
    sol: component(components, 'sol'),
    npcs: component(components, 'npcs'),
    copperValeSeed: component(components, 'copperValeSeed'),
    copperValeDensity: component(components, 'copperValeDensity'),
    legacyMarkets: component(components, 'legacyMarkets'),
    stars: component(components, 'stars'),
    solarSystems: component(components, 'solarSystems'),
    fieldPolicy: component(components, 'fieldPolicy'),
  };
  const systemIds = new Set();
  for (const system of list(data.solarSystems, 'solar systems')) {
    uniqueId(systemIds, system.id, 'solar system');
  }
  const starIds = new Set();
  for (const star of list(data.stars, 'stars')) {
    uniqueId(starIds, star.starId, 'star');
    if (!systemIds.has(star.systemId)) throw new Error(`Unknown star system: ${star.starId}`);
  }
  if (!Buffer.isBuffer(components.nonSolDelivery)) throw new Error('Missing non-Sol delivery');
  const archive = await openSeedArchiveBuffer(components.nonSolDelivery);
  let delivery;
  try {
    delivery = await validateSeedDelivery(archive, systemIds, progress);
  } finally {
    archive.close();
  }

  if (
    data.copperValeSeed?.systemId !== 'exo-gj-9066' ||
    data.copperValeDensity?.systemId !== 'exo-gj-9066' ||
    data.copperValeDensity.baselinePlanSha256 !== data.copperValeSeed.planSha256
  ) throw new Error('Invalid Copper Vale seed plan linkage');
  for (const [systemId, bodies] of [
    ['sol', list(data.sol?.bodies, 'Sol bodies')],
    ['exo-gj-9066', list(data.copperValeSeed.bodies, 'Copper Vale bodies')],
  ]) {
    for (const body of bodies) {
      if (body.spatial?.solarSystemId !== systemId) throw new Error(`Body system mismatch: ${body.id}`);
      uniqueId(delivery.bodyIds, body.id, 'body');
    }
    assertCatalogIdentityAssignments(bodies);
    assertUniverseRelationships(bodies);
  }
  for (const [systemId, markets, bodies] of [
    ['sol', list(data.sol.markets, 'Sol markets'), data.sol.bodies],
    ['exo-gj-9066', [data.copperValeSeed.market, ...list(data.copperValeDensity.markets, 'Copper Vale markets')], data.copperValeSeed.bodies],
  ]) {
    const bodyMap = new Map(bodies.map((body) => [body.id, body]));
    for (const market of markets) {
      validateMarket(market, systemId);
      validateMarketGeometry(market, bodyMap);
      uniqueId(delivery.marketIds, market.marketId, 'market');
      delivery.marketRecords.set(market.marketId, market);
    }
  }
  const legacyIds = new Set();
  for (const market of list(data.legacyMarkets, 'legacy markets')) {
    const expected = delivery.preservedMarkets.get(market.marketId);
    if (!expected || !isDeepStrictEqual(projectToExpectedShape(market, expected), expected)) {
      throw new Error(`Legacy market does not match the delivered placement: ${market.marketId}`);
    }
    validateMarket(market, market.solarSystemId);
    uniqueId(legacyIds, market.marketId, 'legacy market');
    delivery.marketRecords.set(market.marketId, market);
  }
  if (legacyIds.size !== delivery.preservedMarkets.size) {
    throw new Error('Legacy market data does not cover preserved delivery markets');
  }
  const owners = new Set();
  for (const owner of list(data.npcs?.owners, 'NPC owners')) {
    uniqueId(owners, owner.npcId, 'NPC owner');
    const market = delivery.marketRecords.get(owner.marketId);
    if (
      !systemIds.has(owner.solarSystemId) ||
      !market ||
      owner.solarSystemId !== market.solarSystemId ||
      owner.marketName !== market.marketName ||
      owner.locationName !== market.siteName
    ) {
      throw new Error(`NPC references an incompatible system or market: ${owner.npcId}`);
    }
  }
  const busts = new Set();
  for (const bust of list(data.npcs?.busts, 'NPC busts')) {
    uniqueId(busts, bust.npcId, 'NPC bust');
    if (bust.captain) {
      const { solarSystemId, offsetKm } = bust.captain;
      if (!systemIds.has(solarSystemId) || !offsetKm ||
          !(Math.hypot(offsetKm.x, offsetKm.y, offsetKm.z) <= 100)) {
        throw new Error(`Invalid starter captain placement: ${bust.npcId}`);
      }
      uniqueId(owners, bust.npcId, 'NPC captain');
    }
    if (!owners.has(bust.npcId)) throw new Error(`NPC bust has no owner: ${bust.npcId}`);
  }
  if (owners.size !== busts.size) throw new Error('NPC owners and busts differ');
  validateSeedFieldPolicy(data.fieldPolicy);
  for (const key of ['exoplanetLicense', 'exoplanetReferences', 'solComets', 'solSatellites', 'solSources']) {
    if (!Buffer.isBuffer(components[key]) || !components[key].length) {
      throw new Error(`Missing seed attribution component: ${key}`);
    }
  }
  return { ...data, delivery };
}

module.exports = { validateSeedComponents, validateSeedFieldPolicy };
