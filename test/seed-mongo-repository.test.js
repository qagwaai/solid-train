'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { isDeepStrictEqual } = require('node:util');
const real = require('../src/db/models');
const { buildSol, buildCatalogs } = require('../scripts/lib/seed-package-components');
const { buildSeedNavigationEvidence } = require('../src/db/service/seed-navigation-evidence');
const { prepareSeedPackage } = require('../src/db/service/seed-package-manifest');
const { validateSeedComponents } = require('../src/db/service/seed-components-validation');
const { classifySeedPlanet } = require('../src/model/planet-physical-family');
const { buildJaxSeed, JAX_ID } = require('../src/model/captain-seed');
const {
  createSeedMongoRepository, MARKER_KEY, mongoPaths, validateRelationships, validatePlacement, deriveSystem,
  changedPlanetCheckpointKeys, assertNoConflictingPlanetCheckpoints,
} = require('../src/db/service/seed-mongo-repository');

function copy(value) {
  if (Array.isArray(value)) return value.map(copy);
  if (value instanceof Date) return new Date(value);
  if (value && Object.getPrototypeOf(value) === Object.prototype) {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, copy(v)]));
  }
  return value;
}

function values(value, parts) {
  if (!parts.length) return [value];
  if (Array.isArray(value)) return value.flatMap((v) => values(v, parts));
  return value == null ? [undefined] : values(value[parts[0]], parts.slice(1));
}

function matches(record, query) {
  return Object.entries(query).every(([key, value]) =>
    values(record, key.split('.')).some((actual) => isDeepStrictEqual(actual, value)));
}

function setMongo(record, path, value, options, remove = false) {
  const parts = path.split('.');
  function apply(node, i) {
    if (i === parts.length - 1) {
      if (remove) delete node[parts[i]];
      else node[parts[i]] = copy(value);
      return;
    }
    const key = parts[i];
    if (key.startsWith('$[')) {
      const name = key.slice(2, -1);
      const filter = options.arrayFilters.find((x) => Object.keys(x)[0].startsWith(`${name}.`));
      const [filterKey, filterValue] = Object.entries(filter)[0];
      for (const item of node) {
        if (matches(item, { [filterKey.slice(name.length + 1)]: filterValue })) apply(item, i + 1);
      }
      return;
    }
    if (node[key] === null) throw new Error(`Mongo cannot traverse null: ${path}`);
    if (node[key] === undefined) node[key] = {};
    apply(node[key], i + 1);
  }
  apply(record, 0);
}

function mockModel(realModel, identity, log) {
  const rows = [];
  const model = {
    rows,
    find(query) { return { lean: async () => rows.filter((x) => matches(x, query)).map(copy) }; },
    findOne(query) { return { lean: async () => copy(rows.find((x) => matches(x, query)) || null) }; },
    async exists(query) { return rows.some((x) => matches(x, query)); },
    async create(input) {
      if (rows.some((row) => row[identity] === input[identity])) throw new Error(`Duplicate ${identity}`);
      const doc = realModel ? new realModel(input).toObject() : copy(input);
      rows.push(doc);
      log.push(['create', identity, input[identity]]);
      return copy(doc);
    },
    async updateOne(query, update, options = {}) {
      const row = rows.find((x) => matches(x, query));
      if (!row) return { acknowledged: true, matchedCount: 0, modifiedCount: 0 };
      const before = copy(row);
      for (const [path, value] of Object.entries(update.$set || {})) {
        setMongo(row, path, value, options);
      }
      for (const path of Object.keys(update.$unset || {})) setMongo(row, path, undefined, options, true);
      for (const [path, value] of Object.entries(update.$push || {})) {
        const array = values(row, path.split('.'))[0];
        if (!Array.isArray(array)) throw new Error(`Missing array: ${path}`);
        array.push(...copy(value.$each));
      }
      log.push(['update', identity, query[identity], copy(update)]);
      return { acknowledged: true, matchedCount: 1, modifiedCount: isDeepStrictEqual(row, before) ? 0 : 1 };
    },
  };
  model.collection = {
    async insertOne(input) {
      if (rows.some((row) => row[identity] === input[identity])) throw new Error(`Duplicate ${identity}`);
      rows.push(copy(input));
      log.push(['create', identity, input[identity]]);
      return { acknowledged: true, insertedId: input._id };
    },
  };
  return model;
}

function emptyModels(log) {
  return {
    CelestialBody: mockModel(real.CelestialBody, 'id', log),
    Market: mockModel(real.Market, 'marketId', log),
    Star: mockModel(real.Star, 'starId', log),
    SolarSystem: mockModel(real.SolarSystem, 'id', log),
    NpcBust: mockModel(real.NpcBust, 'npcId', log),
    GameStateDocument: mockModel(real.GameStateDocument, 'key', log),
    CatalogIdentityAssignment: mockModel(null, 'catalogId', log),
  };
}

async function fixture() {
  const log = [];
  const models = emptyModels(log);
  const sol = await buildSol();
  const bodies = sol.bodies.filter((body) => ['sol-sun', 'sol-earth'].includes(body.id));
  const markets = sol.markets.filter((market) =>
    ['sol-earth-orbit', 'sol-belt-02'].includes(market.marketId));
  const catalogs = buildCatalogs();
  const data = {
    fieldPolicy: { reviewStatus: 'complete' },
    sol: { bodies, markets },
    copperValeSeed: { bodies: [] },
    npcs: {
      owners: sol.owners.filter((owner) => markets.some((market) => market.marketId === owner.marketId)),
      busts: sol.busts.filter((bust) =>
        sol.owners.some((owner) => owner.npcId === bust.npcId &&
          markets.some((market) => market.marketId === owner.marketId))),
    },
    stars: catalogs.stars.filter((star) => star.systemId === 'sol'),
    solarSystems: catalogs.systems.filter((system) => system.id === 'sol'),
    delivery: { bodyIds: new Set(bodies.map((body) => body.id)),
      marketRecords: new Map(markets.map((market) => [market.marketId, market])) },
  };
  const seed = { packageId: 'stellar-universe', version: '1.0.0', manifestSha256: 'a'.repeat(64) };
  const create = (options = {}) => createSeedMongoRepository({
    models, now: () => '2026-11-28T20:00:00.000Z', readDeliveryBodies: async () => [], ...options,
  });
  return { data, seed, models, log, create };
}

test('full candidate preflight against empty offline models', {
  skip: !process.env.STELLAR_SEED_CANDIDATE,
}, async () => {
  const seed = await prepareSeedPackage(process.env.STELLAR_SEED_CANDIDATE, null);
  const data = await validateSeedComponents(seed.components);
  assert.equal(data.fieldPolicy.reviewStatus, 'complete');
  const log = [];
  const warnings = [];
  const repository = createSeedMongoRepository({ models: emptyModels(log), warn: (message) => warnings.push(message) });
  assert.equal(await repository.getSuccessfulMarker(), null);
  await repository.assertNoLegacySeedData();
  await repository.preflight(data, seed);
  assert.deepEqual(log, []);
  assert.equal(warnings.length, 3);
  for (const id of ['ac-belt-01', 'ac-proxima-station', 'bs-main-station']) {
    assert.ok(warnings.some((message) => message.includes(id)));
  }
});

async function apply(repository, data, seed, marker) {
  await repository.preflight(data, seed);
  await repository.applyCatalogs(data, seed);
  await repository.applyBodies(data, seed);
  await repository.applyMarkets(data, seed);
  await repository.applyNpcs(data, seed);
  await repository.reconcileDerivedData(data, seed);
  const models = await repository.getNavigationModels(data, seed, marker);
  const navigationEvidence = buildSeedNavigationEvidence(seed, models);
  await repository.putSuccessfulMarker({
    packageId: seed.packageId, version: seed.version, manifestSha256: seed.manifestSha256,
    appliedAt: '2026-11-28T20:00:00.000Z', navigationEvidence,
  });
  return models;
}

test('changed planet classifications fail closed for affected historical checkpoints', () => {
  const body = (systemId, planetType, fieldSources = []) => ({
    bodyType: 'planet', planetType, spatial: { solarSystemId: systemId },
    universeMetadata: { provenance: { fieldSources } },
  });
  const changed = (systemId) => ({
    previous: body(systemId, null),
    record: body(systemId, 'rocky', [{ field: 'planetType' }]),
  });
  const keys = changedPlanetCheckpointKeys([
    changed('bulk-system'), changed('exo-gj-9066'), changed('sol'),
    { previous: body('unchanged', 'rocky'), record: body('unchanged', 'rocky') },
    { previous: body('provenance-only', 'rocky'),
      record: body('provenance-only', 'rocky', [{ field: 'planetType' }]) },
    { previous: body('classification-only', null), record: body('classification-only', 'rocky') },
    { previous: null, record: body('new-planet', 'rocky') },
  ]);
  assert.deepEqual([...keys], [
    'non-sol-bulk-seed:bulk-system', 'copper-vale-seed-lifecycle:exo-gj-9066',
    'non-sol-bulk-seed:provenance-only', 'non-sol-bulk-seed:classification-only',
    'non-sol-bulk-seed:new-planet',
  ]);
  assert.throws(() => assertNoConflictingPlanetCheckpoints(keys, [
    { key: 'non-sol-bulk-seed:bulk-system', value: { status: 'complete' } },
  ]), /blocked by historical checkpoint/);
  assert.throws(() => assertNoConflictingPlanetCheckpoints(keys, [
    { key: 'copper-vale-seed-lifecycle:exo-gj-9066', value: { status: 'complete' } },
  ]), /blocked by historical checkpoint/);
  assert.doesNotThrow(() => assertNoConflictingPlanetCheckpoints(keys, [
    { key: 'non-sol-bulk-seed:other', value: { status: 'complete' } },
    { key: 'copper-vale-seed-lifecycle:exo-gj-9066', value: { status: 'rolled-back' } },
  ]));
});

test('planet upgrade preserves gameplay and blocks historical checkpoints before writes', async () => {
  const { data, seed, models, log, create } = await fixture();
  const extra = copy(data.sol.bodies.find((body) => body.id === 'sol-earth'));
  extra.id = 'bulk-planet';
  extra.catalogId = 'bulk-planet';
  extra.spatial.solarSystemId = 'bulk-system';
  extra.parentBodyId = null;
  extra.orbitalElements = null;
  delete extra.catalogIdentity;
  delete extra.universeMetadata;
  data.delivery.bodyIds.add(extra.id);
  const system = copy(data.solarSystems[0]);
  system.id = 'bulk-system';
  system.primaryStar = null;
  data.solarSystems.push(system);

  const first = create({ readDeliveryBodies: async () => [extra] });
  await first.getSuccessfulMarker();
  await first.assertNoLegacySeedData();
  await apply(first, data, seed, null);
  const stored = models.CelestialBody.rows.find((body) => body.id === extra.id);
  stored.debrisSeed = 12345;
  models.GameStateDocument.rows.push({
    key: 'non-sol-bulk-seed:bulk-system', value: { status: 'complete' },
  });
  log.length = 0;
  const second = create({ readDeliveryBodies: async () => [classifySeedPlanet(extra)] });
  await second.getSuccessfulMarker();
  await assert.rejects(second.preflight(data, {
    ...seed, version: '1.0.1', manifestSha256: 'b'.repeat(64),
  }), /blocked by historical checkpoint/);
  assert.deepEqual(log, []);
  models.GameStateDocument.rows.pop();
  const retry = create({ readDeliveryBodies: async () => [classifySeedPlanet(extra)] });
  const marker = await retry.getSuccessfulMarker();
  await apply(retry, data, { ...seed, version: '1.0.1', manifestSha256: 'b'.repeat(64) }, marker);
  assert.equal(stored.planetType, 'rocky');
  assert.equal(stored.surfaceArchetype, extra.surfaceArchetype);
  assert.equal(stored.debrisSeed, 12345);
});

test('market progress counts successful new records and stops before completion on failure', async () => {
  const { data, seed, models, create } = await fixture();
  const messages = [];
  const repo = create({ progress: (message) => messages.push(message) });
  await repo.getSuccessfulMarker();
  await repo.assertNoLegacySeedData();
  await repo.preflight(data, seed);
  await repo.applyCatalogs(data, seed);
  await repo.applyBodies(data, seed);
  const createMarket = models.Market.create;
  let attempts = 0;
  models.Market.create = async (market) => {
    attempts += 1;
    if (attempts === 2) throw new Error('market insert failed');
    return createMarket(market);
  };
  await assert.rejects(repo.applyMarkets(data, seed), /market insert failed/);
  assert.deepEqual(messages.filter((message) => message.includes('Applying markets:')), [
    '[seed] Applying markets: 0% (0/2 processed)',
    '[seed] Applying markets: 50% (1/2 processed)',
  ]);
});

test('new markets each advance application progress once', async () => {
  const { data, seed, create } = await fixture();
  const messages = [];
  const repo = create({ progress: (message) => messages.push(message) });
  await repo.getSuccessfulMarker();
  await repo.assertNoLegacySeedData();
  await repo.preflight(data, seed);
  await repo.applyCatalogs(data, seed);
  await repo.applyBodies(data, seed);
  await repo.applyMarkets(data, seed);
  assert.deepEqual(messages.filter((message) => message.includes('Applying markets:')), [
    '[seed] Applying markets: 0% (0/2 processed)',
    '[seed] Applying markets: 50% (1/2 processed)',
    '[seed] Applying markets: 100% (2/2 processed)',
  ]);
});

test('null parents are coalesced without replacing populated objects', () => {
  const before = { physicalCatalog: null, positionPc: { x: 0, y: null } };
  assert.deepEqual(mongoPaths(before, {
    'physicalCatalog.massKg': 7, 'physicalCatalog.radiusKm': 2, 'positionPc.y': 3,
  }), {
    set: { physicalCatalog: { massKg: 7, radiusKm: 2 }, 'positionPc.y': 3 }, unset: {},
  });
  assert.throws(() => mongoPaths({ physicalCatalog: 7 }, { 'physicalCatalog.massKg': 1 }), /non-object/);
});

test('initial seed writes partitions before marker and uses fresh gameplay timestamps', async () => {
  const { data, seed, models, log, create } = await fixture();
  const repo = create();
  assert.equal(await repo.getSuccessfulMarker(), null);
  await repo.assertNoLegacySeedData();
  const navigation = await apply(repo, data, seed, null);
  assert.equal(navigation.bodies.length, 2);
  const market = models.Market.rows.find((row) => row.marketId === 'sol-belt-02');
  assert.equal(market.lastRestockAt, '2026-11-28T20:00:00.000Z');
  assert.equal(market.shipListings[0].createdAt, '2026-11-28T20:00:00.000Z');
  assert.equal(market.shipListings[0].starterInventory[0].tier, 1);
  assert.equal(market.trajectory.orbit.epoch, data.sol.markets.find((m) => m.marketId === market.marketId).trajectory.orbit.epoch);
  assert.equal(models.GameStateDocument.rows.find((row) => row.key === 'market-owner-state-v1').value.owners[0].seededAt,
    '2026-11-28T20:00:00.000Z');
  assert.equal(log.at(-1)[2], MARKER_KEY);
  const marker = models.GameStateDocument.rows.find((row) => row.key === MARKER_KEY).value;
  assert.equal(marker.ownership.partitions.length, 1);
  assert.ok(marker.navigationEvidence.celestialModels['sol-earth']);
});

test('a later package adds Jax once without creating a market owner or changing gameplay', async () => {
  const { data, seed, models, create } = await fixture();
  const initial = create();
  await initial.getSuccessfulMarker();
  await initial.assertNoLegacySeedData();
  await apply(initial, data, seed, null);
  const market = models.Market.rows[0];
  market.shipListings[0].quantityAvailable = 0;
  const owners = models.GameStateDocument.rows.find((row) => row.key === 'market-owner-state-v1');
  const before = copy(owners.value.owners);
  data.npcs.busts.push(buildJaxSeed('2000-01-01T12:00:00.000Z'));
  for (const version of ['1.0.1', '1.0.2']) {
    const repo = create();
    await apply(repo, data, { ...seed, version, manifestSha256: version.at(-1).repeat(64) },
      await repo.getSuccessfulMarker());
    const jax = models.NpcBust.rows.filter((row) => row.npcId === JAX_ID);
    assert.equal(jax.length, 1);
    assert.equal(jax[0].captain.ownerType, 'npc-friendly');
    assert.equal(jax[0].captain.transponder.damageStatus, 'intact');
    assert.equal(jax[0].descriptor.scar, 'brow-left');
    assert.deepEqual(owners.value.owners, before);
    assert.equal(market.shipListings[0].quantityAvailable, 0);
  }
});

test('later versions retain omitted models and gameplay fields', async () => {
  const { data, seed, models, create } = await fixture();
  const first = create();
  await first.getSuccessfulMarker();
  await first.assertNoLegacySeedData();
  await apply(first, data, seed, null);
  const market = models.Market.rows.find((row) => row.marketId === 'sol-belt-02');
  market.inventory[0].stock = 3;
  market.lastRestockAt = '2027-01-01T00:00:00.000Z';
  const beforeListings = copy(market.shipListings);
  const next = copy(data);
  next.delivery.bodyIds = new Set([next.sol.bodies[0].id]);
  next.sol.bodies = [next.sol.bodies[0]];
  next.sol.markets = next.sol.markets.filter((item) => item.marketId === 'sol-belt-02');
  next.delivery.marketRecords = new Map(next.sol.markets.map((item) => [item.marketId, item]));
  next.sol.markets[0].marketName = 'Updated market';
  next.npcs.owners[0].marketName = 'Updated market';
  const secondSeed = { ...seed, version: '1.0.1', manifestSha256: 'b'.repeat(64) };
  const second = create();
  const previous = await second.getSuccessfulMarker();
  const navigation = await apply(second, next, secondSeed, previous);
  assert.ok(navigation.bodies.some((body) => body.id === 'sol-earth'));
  assert.ok(navigation.markets.some((item) => item.marketId === 'sol-earth-orbit'));
  assert.equal(market.inventory[0].stock, 3);
  assert.equal(market.lastRestockAt, '2027-01-01T00:00:00.000Z');
  assert.deepEqual(market.shipListings, beforeListings);
  assert.equal(models.SolarSystem.rows.find((row) => row.id === 'sol').planetCount, 1);
});

test('a later version adds the Mars owner without changing existing gameplay records', async () => {
  const { data, seed, models, log, create } = await fixture();
  const sol = await buildSol();
  const marsBody = sol.bodies.find((body) => body.id === 'sol-mars');
  const marsMarket = sol.markets.find((market) => market.marketId === 'sol-mars-orbit');
  data.sol.bodies.push(marsBody);
  data.delivery.bodyIds.add(marsBody.id);
  data.sol.markets.push(marsMarket);
  data.delivery.marketRecords.set(marsMarket.marketId, marsMarket);
  const first = create();
  await first.getSuccessfulMarker();
  await first.assertNoLegacySeedData();
  await apply(first, data, seed, null);

  const market = models.Market.rows.find((row) => row.marketId === 'sol-mars-orbit');
  market.inventory[0].stock = 3;
  const beforeMarket = copy(market);
  const beforeOwner = copy(models.GameStateDocument.rows.find(
    (row) => row.key === 'market-owner-state-v1').value.owners[0]);
  const sal = sol.owners.find((owner) => owner.marketId === 'sol-mars-orbit');
  data.npcs.owners.push(sal);
  data.npcs.busts.push(sol.busts.find((bust) => bust.npcId === sal.npcId));
  const secondSeed = { ...seed, version: '1.0.1', manifestSha256: 'b'.repeat(64) };
  const second = create();
  const previous = await second.getSuccessfulMarker();
  const start = log.length;
  await apply(second, data, secondSeed, previous);

  assert.deepEqual(market, beforeMarket);
  const owners = models.GameStateDocument.rows.find(
    (row) => row.key === 'market-owner-state-v1').value.owners;
  assert.deepEqual(owners.find((owner) => owner.npcId === beforeOwner.npcId), beforeOwner);
  assert.equal(owners.find((owner) => owner.npcId === sal.npcId).name, 'Sal Rosenwood');
  assert.ok(models.NpcBust.rows.some((bust) => bust.npcId === sal.npcId));
  assert.equal(models.GameStateDocument.rows.find((row) => row.key === MARKER_KEY).value.version, '1.0.1');
  assert.ok(!log.slice(start).some((entry) => entry[1] === 'marketId' || entry[1] === 'id'));
});

test('unowned collisions and invalid references fail before writes', async () => {
  const { data, seed, models, log, create } = await fixture();
  await models.Market.create(data.sol.markets[0]);
  const repo = create();
  await repo.getSuccessfulMarker();
  const count = log.length;
  await assert.rejects(repo.preflight(data, seed), /Unowned market collision/);
  assert.equal(log.length, count);
  const body = { id: 'planet', bodyType: 'planet', spatial: { solarSystemId: 'a' },
    orbitalElements: null, circumbinaryStarIds: ['other-star'] };
  assert.throws(() => validateRelationships([body], [{ starId: 'other-star', systemId: 'b' }]),
    /Invalid circumbinary star/);
});

test('legacy catalog and Copper Vale journals prevent fresh adoption', async () => {
  for (const key of ['star-catalog-sync-state', 'solar-system-registry-sync-state',
    'copper-vale-market-density-v1:exo-gj-9066']) {
    const { models, create } = await fixture();
    models.GameStateDocument.rows.push({ key, value: {} });
    const repo = create();
    await repo.getSuccessfulMarker();
    await assert.rejects(repo.assertNoLegacySeedData(), /Legacy or partial seed data/);
  }
});

test('virtual Sol anchor only accepts the reviewed unchanged placement', async () => {
  const sol = await buildSol();
  for (const id of ['sol-ceres-exchange', 'sol-belt-02', 'sol-belt-03', 'sol-belt-04']) {
    const market = sol.markets.find((item) => item.marketId === id);
    assert.doesNotThrow(() => validatePlacement(market, null, new Map()));
    const changed = copy(market);
    changed.trajectory.orbit.semiMajorAxisKm += 1;
    assert.throws(() => validatePlacement(changed, null, new Map()), /Unresolved market host/);
  }
});

test('pinned Proxima legacy exception accepts only the delivered placement', () => {
  const market = {
    marketId: 'ac-proxima-station', solarSystemId: 'alpha-centauri', siteType: 'station',
    trajectory: { kind: 'orbital-elements', orbit: {
      anchorBodyId: 'alpha-centauri-star-tertiary', anchorBodyName: 'Proxima Centauri',
      orbitType: 'elliptical', semiMajorAxisKm: 3200, eccentricity: 0.02,
      inclinationDeg: 0, longitudeOfAscendingNodeDeg: 0, argumentOfPeriapsisDeg: 0,
      meanAnomalyAtEpochDeg: 0, orbitalPeriodSec: 95000, epoch: '2026-01-01T00:00:00.000Z',
    } },
  };
  assert.match(validatePlacement(market, null, new Map()), /orbit intersects Proxima Centauri/);
  const changed = copy(market);
  changed.trajectory.orbit.semiMajorAxisKm += 1;
  assert.throws(() => validatePlacement(changed, null, new Map()), /Changed legacy placement/);
});

test('updates use dotted paths and retain inventory, snapshots, credits and unknown descriptor fields', async () => {
  const { data, seed, models, log, create } = await fixture();
  const first = create();
  await first.getSuccessfulMarker();
  await first.assertNoLegacySeedData();
  await apply(first, data, seed, null);
  const earth = models.CelestialBody.rows.find((row) => row.id === 'sol-earth');
  earth.physicalCatalog = null;
  earth.spatial.positionKm.x = 123;
  const market = models.Market.rows.find((row) => row.marketId === 'sol-belt-02');
  market.inventory[0].stock = 3;
  market.shipListings[0].status = 'sold';
  const owner = models.GameStateDocument.rows.find((row) => row.key === 'market-owner-state-v1').value.owners[0];
  owner.credits.current = 4000;
  owner.credits.variableRange = null;
  const bust = models.NpcBust.rows[0];
  bust.descriptor.extra = 'preserve';
  const next = copy(data);
  next.delivery.marketRecords = new Map(next.sol.markets.map((m) => [m.marketId, m]));
  const m = next.sol.markets.find((x) => x.marketId === 'sol-belt-02');
  m.inventory[0].maxStock += 10;
  m.inventory.push({ itemId: 'new-test-item', stock: 2, maxStock: 5,
    restockPerInterval: 1, marketCanBuy: true, marketCanSell: true });
  next.npcs.busts[0].descriptor.hairColor = 'black';
  const secondSeed = { ...seed, version: '1.0.1', manifestSha256: 'b'.repeat(64) };
  const second = create();
  const previous = await second.getSuccessfulMarker();
  await apply(second, next, secondSeed, previous);
  assert.equal(earth.spatial.positionKm.x, 123);
  assert.equal(earth.physicalCatalog.meanRadiusKm, 6371);
  assert.equal(market.inventory[0].stock, 3);
  assert.equal(market.inventory[0].maxStock, m.inventory[0].maxStock);
  assert.equal(market.inventory.find((x) => x.itemId === 'new-test-item').stock, 2);
  assert.equal(market.shipListings[0].status, 'sold');
  assert.equal(owner.credits.current, 4000);
  assert.deepEqual(owner.credits.variableRange, next.npcs.owners[0].credits.variableRange);
  assert.equal(bust.descriptor.extra, 'preserve');
  assert.equal(bust.descriptor.hairColor, 'black');
  assert.ok(log.some((entry) => entry[3]?.$set?.['descriptor.hairColor'] === 'black'));
  assert.ok(!log.some((entry) => entry[3]?.$set?.inventory));
});

test('tampered committed ownership partition stops before writes', async () => {
  const { data, seed, models, log, create } = await fixture();
  const first = create();
  await first.getSuccessfulMarker();
  await first.assertNoLegacySeedData();
  await apply(first, data, seed, null);
  const marker = models.GameStateDocument.rows.find((row) => row.key === MARKER_KEY).value;
  const partition = models.GameStateDocument.rows.find((row) => row.key === marker.ownership.partitions[0].key);
  partition.value.bodies.push('forged');
  const second = create();
  await second.getSuccessfulMarker();
  const count = log.length;
  await assert.rejects(second.preflight(data, { ...seed, version: '1.0.1', manifestSha256: 'b'.repeat(64) }),
    /invalid committed ownership partition/);
  assert.equal(log.length, count);
});

test('failed writes stop without advancing marker and report manual action', async () => {
  const { data, seed, models, log, create } = await fixture();
  const repo = create();
  await repo.getSuccessfulMarker();
  await repo.assertNoLegacySeedData();
  await repo.preflight(data, seed);
  models.Star.create = async () => { throw new Error('injected write failure'); };
  await assert.rejects(repo.applyCatalogs(data, seed), /injected write failure.*manual.*reset/i);
  assert.ok(log.some((entry) => entry[0] === 'create'));
  assert.ok(!models.GameStateDocument.rows.some((row) => row.key === MARKER_KEY));
  await assert.rejects(repo.applyCatalogs(data, seed), /previously failed.*manual.*reset/i);
});

test('omitted Sol models cannot be certified if modified since the marker', async () => {
  const { data, seed, models, create } = await fixture();
  const first = create();
  await first.getSuccessfulMarker();
  await first.assertNoLegacySeedData();
  await apply(first, data, seed, null);
  const earth = models.CelestialBody.rows.find((row) => row.id === 'sol-earth');
  earth.orbitalElements.semiMajorAxisKm += 1;
  const next = copy(data);
  next.sol.bodies = next.sol.bodies.filter((body) => body.id !== 'sol-earth');
  next.delivery.bodyIds = new Set(next.sol.bodies.map((body) => body.id));
  const newSeed = { ...seed, version: '1.0.1', manifestSha256: 'b'.repeat(64) };
  const second = create();
  await second.getSuccessfulMarker();
  await assert.rejects(second.preflight(next, newSeed),
    /Omitted committed navigation model changed: sol-earth/);
  assert.equal(models.GameStateDocument.rows.find((row) => row.key === MARKER_KEY).value.version, '1.0.0');
});

test('current Sol models cannot certify mutable uncommitted orbit fields', async () => {
  const { data, seed, models, log, create } = await fixture();
  const first = create();
  await first.getSuccessfulMarker();
  await first.assertNoLegacySeedData();
  await apply(first, data, seed, null);
  models.CelestialBody.rows.find((row) => row.id === 'sol-earth').orbitalElements.unclassified = 7;
  const second = create();
  await second.getSuccessfulMarker();
  const count = log.length;
  await assert.rejects(second.preflight(data, { ...seed, version: '1.0.1', manifestSha256: 'b'.repeat(64) }),
    /Committed navigation model changed: sol-earth/);
  assert.equal(log.length, count);
});

test('celestial insert retains empty catalog IDs instead of minimizing them', async () => {
  const { data, seed, models, create } = await fixture();
  data.sol.bodies.find((body) => body.id === 'sol-earth').catalogIds = {};
  const repo = create();
  await repo.getSuccessfulMarker();
  await repo.assertNoLegacySeedData();
  await apply(repo, data, seed, null);
  const earth = models.CelestialBody.rows.find((body) => body.id === 'sol-earth');
  assert.deepEqual(earth.catalogIds, {});
});

test('unacknowledged celestial insert cannot advance the marker', async () => {
  const { data, seed, models, create } = await fixture();
  const repo = create();
  await repo.getSuccessfulMarker();
  await repo.assertNoLegacySeedData();
  await repo.preflight(data, seed);
  await repo.applyCatalogs(data, seed);
  models.CelestialBody.collection.insertOne = async () => ({ acknowledged: false });
  await assert.rejects(repo.applyBodies(data, seed), /not acknowledged.*manual.*reset/i);
  assert.ok(!models.GameStateDocument.rows.some((row) => row.key === MARKER_KEY));
});

test('unowned catalog identity reservations cannot be adopted', async () => {
  const { data, seed, models, log, create } = await fixture();
  const earth = data.sol.bodies.find((body) => body.id === 'sol-earth');
  models.CatalogIdentityAssignment.rows.push({
    solarSystemId: 'sol', ...earth.catalogIdentity, catalogId: earth.catalogId,
  });
  const repo = create();
  await repo.getSuccessfulMarker();
  await assert.rejects(repo.preflight(data, seed), /Unowned catalog identity assignment/);
  assert.deepEqual(log, []);
});

test('preflight rejects source fields that strict casting would discard', async () => {
  const { data, seed, log, create } = await fixture();
  data.sol.markets[0].shipListings[0].starterInventory[0].unsupported = 1;
  const repo = create();
  await repo.getSuccessfulMarker();
  await repo.assertNoLegacySeedData();
  await assert.rejects(repo.preflight(data, seed), /Seed field lost during model casting:.*unsupported/);
  assert.deepEqual(log, []);
});

test('preflight rejects source values silently coerced by casting', async () => {
  const { data, seed, log, create } = await fixture();
  data.sol.markets[0].priceMultiplier = '1.2';
  const repo = create();
  await repo.getSuccessfulMarker();
  await repo.assertNoLegacySeedData();
  await assert.rejects(repo.preflight(data, seed), /Seed value changed during model casting:.*priceMultiplier/);
  assert.deepEqual(log, []);
});

test('relationships allow one circumbinary catalog star and reject bad parents and anchors', async () => {
  const { data } = await fixture();
  const star = copy(data.sol.bodies.find((body) => body.id === 'sol-sun'));
  const planet = copy(data.sol.bodies.find((body) => body.id === 'sol-earth'));
  planet.orbitalElements.anchorBodyId = star.id;
  planet.orbitalElements.circumbinary = true;
  planet.orbitalElements.circumbinaryStarIds = ['catalog-only-star'];
  assert.doesNotThrow(() => validateRelationships([star, planet],
    [{ starId: 'catalog-only-star', systemId: 'sol' }]));
  const wrong = copy(planet);
  wrong.parentBodyId = 'missing';
  assert.throws(() => validateRelationships([star, wrong], []), /Invalid celestial parent/);
  wrong.parentBodyId = null;
  assert.throws(() => validateRelationships([star, wrong], []), /Invalid celestial orbit anchor/);
  wrong.parentBodyId = star.id;
  assert.throws(() => validateRelationships([star, wrong],
    [{ starId: 'catalog-only-star', systemId: 'other' }]), /Invalid circumbinary star/);
});

test('system derivation deduplicates stars and does not fabricate a primary', async () => {
  const { data } = await fixture();
  const system = copy(data.solarSystems[0]);
  system.starCount = null;
  system.primaryStar = null;
  const starBody = { id: 'cygnus-like-star', bodyType: 'star' };
  const noCatalog = deriveSystem(system, [starBody], []);
  assert.equal(noCatalog.starCount, 1);
  assert.ok(!Object.hasOwn(noCatalog, 'primaryStar'));
  const catalog = { ...data.stars[0], starId: starBody.id, systemRole: 'primary' };
  assert.equal(deriveSystem(system, [starBody], [catalog]).starCount, 1);
  assert.throws(() => deriveSystem(system, [starBody], [catalog, { ...catalog, starId: 'second' }]),
    /Ambiguous catalog primary star/);
});

test('invalid credit range is rejected before an update can write', async () => {
  const { data, seed, models, log, create } = await fixture();
  const first = create();
  await first.getSuccessfulMarker();
  await first.assertNoLegacySeedData();
  await apply(first, data, seed, null);
  const next = copy(data);
  next.npcs.owners[0].credits.variableRange.max = 4100;
  next.npcs.owners[0].credits.seeded = 4000;
  const repo = create();
  await repo.getSuccessfulMarker();
  const count = log.length;
  await assert.rejects(repo.preflight(next, { ...seed, version: '1.0.1', manifestSha256: 'b'.repeat(64) }),
    /incompatible credit range/);
  assert.equal(log.length, count);
  assert.equal(models.GameStateDocument.rows.find((row) => row.key === MARKER_KEY).value.version, '1.0.0');
});

test('a matched-zero market update fails closed after earlier writes', async () => {
  const { data, seed, models, create } = await fixture();
  const first = create();
  await first.getSuccessfulMarker();
  await first.assertNoLegacySeedData();
  await apply(first, data, seed, null);
  const next = copy(data);
  next.delivery.marketRecords = new Map(next.sol.markets.map((m) => [m.marketId, m]));
  next.sol.markets.find((m) => m.marketId === 'sol-belt-02').priceMultiplier = 1.1;
  const updatedSeed = { ...seed, version: '1.0.1', manifestSha256: 'b'.repeat(64) };
  const repo = create();
  await repo.getSuccessfulMarker();
  await repo.preflight(next, updatedSeed);
  await repo.applyCatalogs(next, updatedSeed);
  await repo.applyBodies(next, updatedSeed);
  models.Market.updateOne = async () => ({ acknowledged: true, matchedCount: 0, modifiedCount: 0 });
  await assert.rejects(repo.applyMarkets(next, updatedSeed), /exactly one expected record.*manual.*reset/i);
  assert.equal(models.GameStateDocument.rows.find((row) => row.key === MARKER_KEY).value.version, '1.0.0');
});

test('partition failure leaves the successful marker absent', async () => {
  const { data, seed, models, create } = await fixture();
  const repo = create();
  await repo.getSuccessfulMarker();
  await repo.assertNoLegacySeedData();
  await repo.preflight(data, seed);
  await repo.applyCatalogs(data, seed);
  await repo.applyBodies(data, seed);
  await repo.applyMarkets(data, seed);
  await repo.applyNpcs(data, seed);
  await repo.reconcileDerivedData(data, seed);
  const navigation = await repo.getNavigationModels(data, seed, null);
  const createState = models.GameStateDocument.create;
  models.GameStateDocument.create = async (doc) => {
    if (doc.key.startsWith('stellar-seed-ownership:')) throw new Error('injected partition failure');
    return createState(doc);
  };
  await assert.rejects(repo.putSuccessfulMarker({
    ...seed, appliedAt: '2026-11-28T20:00:00.000Z',
    navigationEvidence: buildSeedNavigationEvidence(seed, navigation),
  }), /partition failure.*manual.*reset/i);
  assert.ok(!models.GameStateDocument.rows.some((row) => row.key === MARKER_KEY));
  await assert.rejects(repo.putSuccessfulMarker({}), /previously failed.*manual.*reset/i);
});

test('market host geometry rejects surface intersections and missing hosts', async () => {
  const { data } = await fixture();
  const market = copy(data.sol.markets.find((item) => item.marketId === 'sol-earth-orbit'));
  const earth = data.sol.bodies.find((body) => body.id === 'sol-earth');
  const byId = new Map([[earth.id, earth]]);
  market.trajectory.orbit.semiMajorAxisKm = 1;
  assert.throws(() => validatePlacement(market, null, byId), /Invalid station host or orbital geometry/);
  market.trajectory.orbit.anchorBodyId = 'not-a-body';
  assert.throws(() => validatePlacement(market, null, byId), /Unresolved market host/);
  market.siteType = 'free-floating';
  market.trajectory.orbit.anchorBodyId = earth.id;
  market.trajectory.orbit.eccentricity = -1;
  assert.throws(() => validatePlacement(market, null, byId), /Invalid market orbital geometry/);
});

test('placement metadata validates secondary references using all same-system bodies', async () => {
  const { data } = await fixture();
  const market = copy(data.sol.markets.find((item) => item.marketId === 'sol-earth-orbit'));
  const earth = data.sol.bodies.find((body) => body.id === 'sol-earth');
  const unowned = { ...copy(earth), id: 'unowned-body' };
  market.stationPlacement = {
    kind: 'body-orbit', primaryBodyId: unowned.id, activation: 'metadata-only',
    stationKeeping: true, provenance: 'test', reason: 'test',
  };
  assert.doesNotThrow(() => validatePlacement(market, null, new Map([[earth.id, earth], [unowned.id, unowned]])));
  assert.throws(() => validatePlacement(market, null, new Map([[earth.id, earth]])),
    /Invalid market placement primaryBodyId/);
});
