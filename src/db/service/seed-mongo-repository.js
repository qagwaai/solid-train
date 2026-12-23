'use strict';

// This module intentionally has no database connection/bootstrap code.
const { isDeepStrictEqual } = require('node:util');
const { createHash } = require('node:crypto');
const { openSeedArchiveBuffer } = require('./seed-archive');
const { parseSeedJson } = require('./seed-package-manifest');
const { prepareCelestialSeedUpdate } = require('./seed-celestial-update');
const { prepareMarketSeedUpdate } = require('./seed-market-update');
const { prepareStarSeedUpdate, prepareSystemSeedUpdate } = require('./seed-catalog-update');
const {
  prepareNpcOwnerSeedUpdate,
  prepareNpcBustSeedUpdate,
  prepareNpcContactNameUpdate,
} = require('./seed-npc-update');
const { validateMarketGeometry } = require('./seed-delivery-validation');
const { validateSeedDocument } = require('./seed-schema-validation');
const { assertCatalogIdentityAssignments } = require('../../model/catalog-identity');
const { assertUniverseRelationships } = require('../../model/celestial-universe-metadata');
const { validateOrbitalElements } = require('../../model/celestial-orbital-elements');
const { validateCelestialBody } = require('../../model/celestial-body-validation');
const { buildSolarSystemSearchTerms } = require('../../model/solar-system-search');
const { celestialSeedModelRevision, marketSeedModelRevision } =
  require('../../handlers/context/navigation-state-service');
const { sha256 } = require('../../model/copper-vale-catalog-reconciliation');
const { seedProgress } = require('./seed-progress');

const MARKER_KEY = 'stellar-seed-successful-v1';
const OWNER_KEY = 'market-owner-state-v1';
const OWNERSHIP_SCHEMA = 'stellar-seed-ownership-v1';
const MANUAL_ACTION = 'Seed writes may be partial; stop and ask the owner to inspect or manually reset the database.';
const VIRTUAL = Object.freeze({
  'sol-ceres-exchange': '4cad94a7fa66285da092dc4c4c293051cbdd573ca793d6b89ef17934c791ee3d',
  'sol-belt-02': '182a421e87be72f805da38e03384301c4748eae06e096a51c3e30bbec3bd5c48',
  'sol-belt-03': '7477f95f13cb3fd0c68d2b47995f84c440c6e1e4b0dc6ad95e9035ecc52e45e0',
  'sol-belt-04': '5cd666181af563ff281c6b180ddc4f76490307baf22d75f11856708942a45c97',
});
const LEGACY = Object.freeze({
  'ac-belt-01': '751935e11d20d0767102678739ca059250df6aff6c48ec5030b7b35acc6a2d69',
  'ac-proxima-station': 'dc6719ecf59df926fa43392960bcbf1154886b7c5dc8eec04dda2ada0f1f6811',
  'bs-main-station': '25808097f42fdb3321e74d6dacb0893a8be04281dff2388ee2b7acfb7095f808',
});
const LEGACY_DEFECTS = Object.freeze({
  'ac-belt-01': 'missing ac-dust-belt host',
  'ac-proxima-station': 'orbit intersects Proxima Centauri',
  'bs-main-station': 'orbit intersects Barnard b',
});

function isPlain(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value) &&
    (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
}

function clone(value) {
  if (Array.isArray(value)) return value.map(clone);
  if (isPlain(value)) return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, clone(v)]));
  return value;
}

function pathParts(path) {
  const parts = path.split('.');
  if (parts.some((part) => !part || part.startsWith('$') ||
      ['__proto__', 'prototype', 'constructor'].includes(part))) {
    throw new Error(`Unsafe seed update path: ${path}`);
  }
  return parts;
}

function readPath(value, path) {
  return pathParts(path).reduce((parent, key) => parent == null ? undefined : parent[key], value);
}

function writePath(value, path, item, remove = false) {
  const parts = pathParts(path);
  let node = value;
  for (const key of parts.slice(0, -1)) {
    if (node[key] == null) {
      if (remove) return;
      node[key] = {};
    }
    if (!isPlain(node[key])) throw new Error(`Cannot update beneath non-object ${path}`);
    node = node[key];
  }
  if (remove) delete node[parts.at(-1)];
  else node[parts.at(-1)] = clone(item);
}

// MongoDB cannot $set a dotted child beneath null. Coalesce only missing/null
// parents, assembling them solely from approved update paths.
function mongoPaths(existing, set = {}, unset = []) {
  const groups = new Map();
  const direct = {};
  for (const [path, value] of Object.entries(set)) {
    const parts = pathParts(path);
    let node = existing;
    let missing = null;
    for (let i = 0; i < parts.length - 1; i++) {
      const next = node?.[parts[i]];
      if (next == null) { missing = parts.slice(0, i + 1).join('.'); break; }
      if (!isPlain(next)) throw new Error(`Cannot update beneath non-object ${path}`);
      node = next;
    }
    if (!missing) direct[path] = value;
    else {
      if (!groups.has(missing)) groups.set(missing, {});
      writePath(groups.get(missing), path.slice(missing.length + 1), value);
    }
  }
  for (const [path, value] of groups) direct[path] = value;
  const removals = {};
  for (const path of unset) {
    pathParts(path);
    if ([...groups.keys()].some((parent) => path.startsWith(`${parent}.`))) continue;
    if (readPath(existing, path) !== undefined) removals[path] = '';
  }
  const paths = [...Object.keys(direct), ...Object.keys(removals)].sort();
  for (let i = 1; i < paths.length; i++) {
    if (paths[i] === paths[i - 1] || paths[i].startsWith(`${paths[i - 1]}.`)) {
      throw new Error(`Conflicting seed update paths: ${paths[i - 1]} and ${paths[i]}`);
    }
  }
  return { set: direct, unset: removals };
}

function effective(existing, set = {}, unset = []) {
  const out = clone(existing);
  for (const [path, value] of Object.entries(set)) writePath(out, path, value);
  for (const path of unset) writePath(out, path, undefined, true);
  return out;
}

// Some Mongo schema defaults are null for fields whose canonical JSON schema
// treats null as absent. Strip only optional nulls that fail that schema;
// missing required fields still fail on the next validation pass.
function canonicalBodyForValidation(body) {
  const value = clone(body);
  for (;;) {
    if (validateCelestialBody(value)) return value;
    let removed = false;
    for (const error of validateCelestialBody.errors || []) {
      if (error.keyword !== 'type' || !error.instancePath) continue;
      const parts = error.instancePath.slice(1).split('/')
        .map((part) => part.replace(/~1/g, '/').replace(/~0/g, '~'));
      let node = value;
      for (const part of parts.slice(0, -1)) node = node?.[part];
      if (node && node[parts.at(-1)] === null) {
        delete node[parts.at(-1)];
        removed = true;
      }
    }
    if (!removed) throw new Error(`Invalid canonical celestial body: ${body.id}`);
  }
}

// Mongoose's strict casting must not silently discard package initialization.
function assertSeedFieldsRetained(source, cast, path = '') {
  if (Array.isArray(source)) {
    if (!Array.isArray(cast) || source.length !== cast.length) {
      throw new Error(`Seed array lost during model casting: ${path}`);
    }
    source.forEach((value, i) => assertSeedFieldsRetained(value, cast[i], `${path}[${i}]`));
  } else if (isPlain(source)) {
    if (!cast || typeof cast !== 'object' || Array.isArray(cast)) {
      throw new Error(`Seed object lost during model casting: ${path}`);
    }
    for (const [key, value] of Object.entries(source)) {
      const child = path ? `${path}.${key}` : key;
      if (!Object.hasOwn(cast, key)) throw new Error(`Seed field lost during model casting: ${child}`);
      assertSeedFieldsRetained(value, cast[key], child);
    }
  } else if (cast instanceof Date && typeof source === 'string' &&
      Number.isFinite(Date.parse(source)) && cast.getTime() === Date.parse(source)) {
    // Date fields retain the same instant even though Mongo stores a Date.
  } else if (!isDeepStrictEqual(source, cast)) {
    throw new Error(`Seed value changed during model casting: ${path}`);
  }
}

function assertUpdateFieldsRetained(Model, record, fields, label) {
  if (!Object.keys(fields || {}).length) return;
  const cast = new Model(record).toObject({ minimize: false });
  for (const [path, value] of Object.entries(fields)) {
    assertSeedFieldsRetained(value, readPath(cast, path), `${label}.${path}`);
  }
}

function index(records, key, label) {
  const out = new Map();
  for (const item of records) {
    const id = item?.[key];
    if (typeof id !== 'string' || !id.trim() || out.has(id)) {
      throw new Error(`Invalid or duplicate ${label} identity: ${id}`);
    }
    out.set(id, item);
  }
  return out;
}

async function findAll(model) { return model.find({}).lean(); }
async function findOne(model, query) { return model.findOne(query).lean(); }

function partitionKey(seed, systemId) {
  const key = createHash('sha256').update(JSON.stringify([
    seed.packageId, seed.version, seed.manifestSha256, systemId,
  ])).digest('hex');
  return `stellar-seed-ownership:${key}`;
}

async function readDeliveryBodies(seed) {
  if (!Buffer.isBuffer(seed.components?.nonSolDelivery)) throw new Error('Missing non-Sol delivery');
  const archive = await openSeedArchiveBuffer(seed.components.nonSolDelivery);
  const bodies = [];
  try {
    for (const [name, entry] of archive.entries) {
      if (!name.startsWith('artifacts/non-sol-bulk-v1-delivery/') || !name.endsWith('.json')) continue;
      const plan = parseSeedJson(await archive.read(name, entry.uncompressedSize));
      if (plan?.schemaVersion !== 'non-sol-bulk-hypothetical-v1' || plan.status !== 'ready') continue;
      bodies.push(...plan.baseBodies, ...plan.generatedBodies);
    }
  } finally { archive.close(); }
  return bodies;
}

function validateRelationships(bodies, stars) {
  const byId = index(bodies, 'id', 'body');
  const byStar = index(stars, 'starId', 'star');
  const visited = new Set();
  const active = new Set();
  function visit(body) {
    if (visited.has(body.id)) return;
    if (active.has(body.id)) throw new Error(`Celestial parent cycle: ${body.id}`);
    active.add(body.id);
    if (body.parentBodyId) {
      const parent = byId.get(body.parentBodyId);
      if (!parent || parent.spatial?.solarSystemId !== body.spatial?.solarSystemId) {
        throw new Error(`Invalid celestial parent: ${body.id}`);
      }
      visit(parent);
    }
    active.delete(body.id);
    visited.add(body.id);
  }
  for (const body of bodies) {
    const systemId = body.spatial?.solarSystemId;
    if (!systemId || !validateOrbitalElements(body.orbitalElements ?? null)) {
      throw new Error(`Invalid celestial orbit: ${body.id}`);
    }
    visit(body);
    const orbit = body.orbitalElements;
    if (orbit?.anchorBodyId) {
      const host = byId.get(orbit.anchorBodyId);
      if (!host || host.spatial?.solarSystemId !== systemId || host.id === body.id ||
          body.parentBodyId !== host.id) {
        throw new Error(`Invalid celestial orbit anchor: ${body.id}`);
      }
    }
    for (const refs of [body.circumbinaryStarIds, orbit?.circumbinaryStarIds]) {
      if (refs == null) continue;
      if (!Array.isArray(refs) || new Set(refs).size !== refs.length) {
        throw new Error(`Invalid circumbinary identities: ${body.id}`);
      }
      for (const id of refs) {
        const starBody = byId.get(id);
        const catalog = byStar.get(id);
        if (typeof id !== 'string' || !id || id === body.id ||
            (starBody && (starBody.bodyType !== 'star' || starBody.spatial?.solarSystemId !== systemId)) ||
            (catalog && catalog.systemId !== systemId) || (!starBody && !catalog)) {
          throw new Error(`Invalid circumbinary star ${id}: ${body.id}`);
        }
      }
    }
  }
  assertCatalogIdentityAssignments(bodies);
  assertUniverseRelationships(bodies);
}

function placement(market) {
  return {
    siteType: market.siteType,
    trajectory: market.trajectory,
    stationPlacement: market.stationPlacement ?? null,
    parentCelestialBodyId: market.parentCelestialBodyId ?? null,
  };
}

function legacyPlacement(market) {
  return {
    marketId: market.marketId,
    solarSystemId: market.solarSystemId,
    siteType: market.siteType,
    trajectory: market.trajectory,
  };
}

function validatePlacement(market, previous, bodyMap) {
  const id = market.marketId;
  const anchor = market.trajectory?.orbit?.anchorBodyId;
  if (Object.hasOwn(LEGACY, id)) {
    if (market.stationPlacement != null || market.parentCelestialBodyId != null ||
        sha256(legacyPlacement(market)) !== LEGACY[id] ||
        (previous && !isDeepStrictEqual(placement(previous), placement(market)))) {
      throw new Error(`Changed legacy placement: ${id}`);
    }
    return `Preserved legacy market ${id}: ${LEGACY_DEFECTS[id]}; geometry is not validated.`;
  }
  if (market.trajectory?.kind === 'orbital-elements') {
    const orbit = market.trajectory.orbit;
    if (!orbit || typeof orbit.anchorBodyId !== 'string' || !orbit.anchorBodyId.trim() ||
        typeof orbit.anchorBodyName !== 'string' || !orbit.anchorBodyName.trim() ||
        !['circular', 'elliptical'].includes(orbit.orbitType) ||
        !Number.isFinite(orbit.semiMajorAxisKm) || orbit.semiMajorAxisKm <= 0 ||
        !Number.isFinite(orbit.eccentricity) || orbit.eccentricity < 0 || orbit.eccentricity > 0.99 ||
        !['inclinationDeg', 'longitudeOfAscendingNodeDeg', 'argumentOfPeriapsisDeg',
          'meanAnomalyAtEpochDeg'].every((field) => Number.isFinite(orbit[field])) ||
        !Number.isFinite(orbit.orbitalPeriodSec) || orbit.orbitalPeriodSec < 1 ||
        typeof orbit.epoch !== 'string' || !Number.isFinite(Date.parse(orbit.epoch))) {
      throw new Error(`Invalid market orbital geometry: ${id}`);
    }
  }
  const parent = market.parentCelestialBodyId;
  if (parent && (!bodyMap.has(parent) ||
      bodyMap.get(parent)?.spatial?.solarSystemId !== market.solarSystemId ||
      (anchor && anchor !== parent))) {
    throw new Error(`Invalid market parent: ${id}`);
  }
  for (const field of ['primaryBodyId', 'secondaryBodyId']) {
    const bodyId = market.stationPlacement?.[field];
    if (bodyId && (!bodyMap.has(bodyId) ||
        bodyMap.get(bodyId)?.spatial?.solarSystemId !== market.solarSystemId)) {
      throw new Error(`Invalid market placement ${field}: ${id}`);
    }
  }
  if (market.trajectory?.kind === 'orbital-elements' && !anchor) {
    throw new Error(`Unresolved market host: ${id}`);
  }
  if (anchor && !bodyMap.has(anchor)) {
    if (market.solarSystemId !== 'sol' || anchor !== 'sol-asteroid-belt' ||
        !Object.hasOwn(VIRTUAL, id) || sha256(placement(market)) !== VIRTUAL[id] ||
        (previous && !isDeepStrictEqual(placement(previous), placement(market)))) {
      throw new Error(`Unresolved market host: ${id}`);
    }
    return null;
  }
  if (anchor && bodyMap.get(anchor)?.spatial?.solarSystemId !== market.solarSystemId) {
    throw new Error(`Cross-system market host: ${id}`);
  }
  validateMarketGeometry(market, bodyMap);
  return null;
}

function partition(systemId) {
  return { systemId, systems: [], stars: [], bodies: [], markets: [], npcs: [] };
}

function ownershipIndex(parts) {
  const result = Object.fromEntries(['systems', 'stars', 'bodies', 'markets', 'npcs']
    .map((key) => [key, new Map()]));
  for (const part of parts.values()) {
    for (const kind of Object.keys(result)) {
      if (!Array.isArray(part[kind])) throw new Error(`Invalid ownership partition ${part.systemId}`);
      for (const id of part[kind]) {
        if (typeof id !== 'string' || !id || result[kind].has(id)) {
          throw new Error(`Duplicate or invalid owned ${kind} identity: ${id}`);
        }
        result[kind].set(id, part.systemId);
      }
    }
    if (part.systems.length > 1 || (part.systems.length && part.systems[0] !== part.systemId)) {
      throw new Error(`Invalid owned system: ${part.systemId}`);
    }
  }
  return result;
}

async function loadOwnership(GameStateDocument, marker) {
  const parts = new Map();
  if (!marker) return parts;
  const reference = marker.ownership;
  if (reference?.schemaVersion !== OWNERSHIP_SCHEMA || !Array.isArray(reference.partitions) ||
      !reference.partitions.length) throw new Error('Successful marker lacks committed ownership');
  for (const ref of reference.partitions) {
    if (typeof ref?.systemId !== 'string' || !ref.systemId || parts.has(ref.systemId) ||
        typeof ref.key !== 'string' || !/^[a-f0-9]{64}$/.test(ref.sha256 || '') ||
        ref.key !== partitionKey(marker, ref.systemId)) {
      throw new Error('Invalid committed ownership reference');
    }
    const doc = await findOne(GameStateDocument, { key: ref.key });
    const value = doc?.value;
    if (!value || value.schemaVersion !== OWNERSHIP_SCHEMA || value.packageId !== marker.packageId ||
        value.version !== marker.version || value.manifestSha256 !== marker.manifestSha256 ||
        value.systemId !== ref.systemId || sha256(value) !== ref.sha256) {
      throw new Error(`Missing or invalid committed ownership partition: ${ref.systemId}`);
    }
    parts.set(ref.systemId, clone(value));
  }
  ownershipIndex(parts);
  return parts;
}

function addOwned(parts, systemId, kind, id) {
  if (!parts.has(systemId)) parts.set(systemId, partition(systemId));
  const list = parts.get(systemId)[kind];
  if (!list.includes(id)) list.push(id);
}

function assertOwnedExisting(owned, current, key, systemOf) {
  for (const [id, systemId] of owned) {
    const item = current.get(id);
    if (!item || systemOf(item) !== systemId) {
      throw new Error(`Missing or incompatible previously owned ${key}: ${id}`);
    }
  }
}

function checkCollision(owned, current, id, label) {
  if (current.has(id) && !owned.has(id)) throw new Error(`Unowned ${label} collision: ${id}`);
}

function validatePriorNavigation(marker, owned, db, bodySeeds, marketSeeds) {
  if (!marker) return;
  const { assertSeedNavigationEvidence } = require('./seed-navigation-evidence');
  const evidence = assertSeedNavigationEvidence(marker.navigationEvidence, marker);
  for (const [kind, field, seeds, revision] of [
    ['bodies', 'celestialModels', bodySeeds, celestialSeedModelRevision],
    ['markets', 'marketModels', marketSeeds, marketSeedModelRevision],
  ]) {
    const hashes = evidence[field];
    for (const [id, systemId] of owned[kind]) {
      if (systemId !== 'sol') continue;
      if (!Object.hasOwn(hashes, id)) throw new Error(`Prior committed navigation evidence missing ${id}`);
      if (revision(db[kind].get(id)) !== hashes[id]) {
        const label = seeds.has(id) ? 'Committed' : 'Omitted committed';
        throw new Error(`${label} navigation model changed: ${id}`);
      }
    }
    for (const id of Object.keys(hashes)) {
      if (owned[kind].get(id) !== 'sol') throw new Error(`Unowned prior navigation model: ${id}`);
    }
  }
}

function populateInventory(market, change) {
  for (const item of change.inventoryUpdates) {
    const target = market.inventory.find((entry) => entry.itemId === item.itemId);
    if (!target) throw new Error(`Missing market inventory item: ${item.itemId}`);
    Object.assign(target, clone(item.fields));
  }
  market.inventory.push(...change.inventoryAdditions.map(clone));
}

function groupBy(records, systemOf) {
  const groups = new Map();
  for (const record of records) {
    const systemId = systemOf(record);
    if (!systemId) throw new Error('Record lacks solar-system identity');
    if (!groups.has(systemId)) groups.set(systemId, []);
    groups.get(systemId).push(record);
  }
  return groups;
}

function deriveSystem(system, bodies, stars) {
  const next = clone(system);
  const set = {};
  if (bodies.length) {
    for (const [type, field] of [['planet', 'planetCount'], ['moon', 'moonCount'],
      ['asteroid', 'asteroidCount']]) {
      const count = bodies.filter((body) => body.bodyType === type).length;
      if (next[field] !== count) set[field] = count;
      next[field] = count;
    }
  }
  if (bodies.length || stars.length) {
    const ids = new Set([
      ...bodies.filter((body) => body.bodyType === 'star').map((body) => body.id),
      ...stars.map((star) => star.starId),
    ]);
    if (next.starCount !== ids.size) set.starCount = ids.size;
    next.starCount = ids.size;
    const primary = stars.filter((star) => star.systemRole === 'primary');
    if (primary.length > 1) throw new Error(`Ambiguous catalog primary star: ${system.id}`);
    let selected = primary.find((star) => star.starId === next.primaryStar?.starId);
    if (!selected && primary.length === 1) [selected] = primary;
    if (!selected && stars.length) {
      throw new Error(`Ambiguous catalog primary star: ${system.id}`);
    }
    const fields = ['hygId', 'starId', 'properName', 'spectralClass', 'spectralType', 'colorHex',
      'colorIndexBv', 'luminositySolar', 'massSolar', 'radiusSolar', 'absoluteMagnitude'];
    const value = selected ? Object.fromEntries(fields.map((field) => [field, selected[field] ?? null])) : null;
    if (!value) {
      if (next.primaryStar && Object.keys(next.primaryStar).some((field) => !fields.includes(field))) {
        throw new Error(`Cannot clear unclassified primary-star fields: ${system.id}`);
      }
      if (next.primaryStar != null) set.primaryStar = null;
      next.primaryStar = null;
    } else if (next.primaryStar == null) {
      set.primaryStar = value;
      next.primaryStar = value;
    } else {
      for (const field of fields) {
        if (!isDeepStrictEqual(next.primaryStar[field] ?? null, value[field])) {
          set[`primaryStar.${field}`] = value[field];
          next.primaryStar[field] = value[field];
        }
      }
    }
  }
  const terms = buildSolarSystemSearchTerms(next);
  if (!isDeepStrictEqual(next.searchTerms, terms)) set.searchTerms = terms;
  return set;
}

function changedPlanetCheckpointKeys(operations) {
  const keys = new Set();
  for (const { previous, record } of operations) {
    if (record.bodyType !== 'planet' ||
        (previous && isDeepStrictEqual(previous.planetType, record.planetType) &&
         isDeepStrictEqual(previous.universeMetadata?.provenance, record.universeMetadata?.provenance))) {
      continue;
    }
    const systemId = record.spatial.solarSystemId;
    if (systemId === 'sol') continue;
    keys.add(systemId === 'exo-gj-9066'
      ? `copper-vale-seed-lifecycle:${systemId}`
      : `non-sol-bulk-seed:${systemId}`);
  }
  return keys;
}

function assertNoConflictingPlanetCheckpoints(keys, states) {
  for (const doc of states) {
    if (keys.has(doc.key) &&
        (doc.key !== 'copper-vale-seed-lifecycle:exo-gj-9066' ||
         doc.value?.status !== 'rolled-back')) {
      throw new Error(`Planet seed update blocked by historical checkpoint: ${doc.key}; owner review required`);
    }
  }
}

function createSeedMongoRepository(options = {}) {
  const models = options.models || require('../models');
  const { CelestialBody, Market, Star, SolarSystem, NpcBust, GameStateDocument } = models;
  const Assignment = models.CatalogIdentityAssignment || CelestialBody.db.model('CatalogIdentityAssignment');
  const clock = options.now || (() => new Date().toISOString());
  const loadBodies = options.readDeliveryBodies || readDeliveryBodies;
  const schemaModels = require('../models');
  const validate = options.validateDocument || validateSeedDocument;
  const warn = options.warn || ((message) => process.emitWarning(message, { code: 'STELLAR_SEED_LEGACY_PLACEMENT' }));
  const progress = options.progress || (() => {});
  let marker, markerRead = false, prepared = null, stage = 0, mayHaveWritten = false, failed = false;

  function timestamp() {
    const value = clock();
    if (typeof value !== 'string' || !Number.isFinite(Date.parse(value))) {
      throw new Error('Invalid startup timestamp');
    }
    return value;
  }
  async function guarded(fn) {
    if (failed) throw new Error(`Seed repository previously failed. ${MANUAL_ACTION}`);
    try { return await fn(); }
    catch (error) {
      if (!mayHaveWritten) throw error;
      failed = true;
      throw new Error(`${error.message}. ${MANUAL_ACTION}`, { cause: error });
    }
  }
  function assertStage(expected, data, seed) {
    if (!prepared || stage !== expected || prepared.data !== data ||
        prepared.packageId !== seed.packageId || prepared.version !== seed.version ||
        prepared.manifestSha256 !== seed.manifestSha256) {
      throw new Error('Seed repository stage or package mismatch');
    }
  }
  async function insert(model, doc) {
    mayHaveWritten = true;
    const result = await model.create(doc);
    if (!result) throw new Error('Seed insert returned no record');
  }
  async function insertBody(record) {
    // CelestialBody has no save hooks. Mongoose save minimizes empty objects,
    // including the accepted catalogIds: {}, so insert its validated, fully
    // cast BSON representation directly instead of silently dropping them.
    const document = new schemaModels.CelestialBody(record);
    await document.validate();
    const value = document.toObject({ minimize: false });
    assertSeedFieldsRetained(record, value, `bodies:${record.id}`);
    value.__v = 0;
    mayHaveWritten = true;
    const result = await CelestialBody.collection.insertOne(value);
    if (!result?.acknowledged || !result.insertedId) {
      throw new Error('Celestial body insert was not acknowledged');
    }
  }
  async function update(model, filter, changes, options = {}) {
    const updateDoc = {};
    if (Object.keys(changes.set || {}).length) updateDoc.$set = changes.set;
    if (Object.keys(changes.unset || {}).length) updateDoc.$unset = changes.unset;
    if (!Object.keys(updateDoc).length) return;
    mayHaveWritten = true;
    const result = await model.updateOne(filter, updateDoc, { ...options, runValidators: true });
    if (!result?.acknowledged || result.matchedCount !== 1 || result.modifiedCount !== 1) {
      throw new Error('Seed update did not modify exactly one expected record');
    }
  }
  async function push(model, filter, path, values) {
    if (!values.length) return;
    mayHaveWritten = true;
    const result = await model.updateOne(filter, { $push: { [path]: { $each: values } } });
    if (!result?.acknowledged || result.matchedCount !== 1 || result.modifiedCount !== 1) {
      throw new Error('Seed array addition did not modify exactly one expected record');
    }
  }

  async function getSuccessfulMarker() {
    const state = await findOne(GameStateDocument, { key: MARKER_KEY });
    if (state && (!state.value || typeof state.value !== 'object' || Array.isArray(state.value))) {
      throw new Error('Malformed successful seed marker');
    }
    marker = state?.value ?? null;
    markerRead = true;
    return marker;
  }

  async function assertNoLegacySeedData() {
    if (!markerRead || marker) throw new Error('Legacy check requires an absent successful marker');
    const [bodies, markets, stars, systems, busts, assignments, states] = await Promise.all([
      CelestialBody.exists({ isCatalogBody: true }), Market.exists({}), Star.exists({}),
      SolarSystem.exists({}), NpcBust.exists({}), Assignment.exists({}), findAll(GameStateDocument),
    ]);
    const legacy = states.some((doc) =>
      /^(stellar-seed-ownership:|solar-system-(celestial|market|npc)-seed-state|non-sol-bulk-seed:|non-sol-market-density:|copper-vale-seed-lifecycle:|copper-vale-market-density-v1:|star-catalog-sync-state$|solar-system-registry-sync-state$)/.test(doc.key || '') ||
      (doc.key === OWNER_KEY && (doc.value?.owners || []).length));
    if (bodies || markets || stars || systems || busts || assignments || legacy) {
      throw new Error('Legacy or partial seed data exists; owner must choose a manual reset');
    }
  }

  async function preflight(data, seed) {
    if (!markerRead || prepared || data.fieldPolicy?.reviewStatus !== 'complete') {
      throw new Error('Seed preflight requires a read marker and complete field-policy review');
    }
    const prior = await loadOwnership(GameStateDocument, marker);
    const owned = ownershipIndex(prior);
    const [bodyRows, marketRows, starRows, systemRows, bustRows, assignments, ownerDoc, deliveryBodies] =
      await Promise.all([
        findAll(CelestialBody), findAll(Market), findAll(Star), findAll(SolarSystem),
        findAll(NpcBust), findAll(Assignment), findOne(GameStateDocument, { key: OWNER_KEY }),
        loadBodies(seed),
      ]);
    if (ownerDoc && (!isPlain(ownerDoc.value) || !Array.isArray(ownerDoc.value.owners))) {
      throw new Error('Malformed existing NPC owner document');
    }
    const db = {
      bodies: index(bodyRows, 'id', 'body'), markets: index(marketRows, 'marketId', 'market'),
      stars: index(starRows, 'starId', 'star'), systems: index(systemRows, 'id', 'system'),
      busts: index(bustRows, 'npcId', 'NPC bust'),
      owners: index(ownerDoc?.value?.owners || [], 'npcId', 'NPC owner'),
    };
    for (const { key, current, systemOf } of [
      { key: 'systems', current: db.systems, systemOf: (x) => x.id },
      { key: 'stars', current: db.stars, systemOf: (x) => x.systemId },
      { key: 'bodies', current: db.bodies, systemOf: (x) => x.spatial?.solarSystemId },
      { key: 'markets', current: db.markets, systemOf: (x) => x.solarSystemId },
      { key: 'npcs', current: db.busts, systemOf: (x) =>
        x.captain?.solarSystemId ?? db.owners.get(x.npcId)?.solarSystemId },
    ]) assertOwnedExisting(owned[key], current, key, systemOf);
    for (const id of owned.npcs.keys()) if (!db.busts.has(id)) throw new Error(`Missing owned NPC bust: ${id}`);
    const bodySeeds = index([...data.sol.bodies, ...data.copperValeSeed.bodies, ...deliveryBodies], 'id', 'seed body');
    if (!(data.delivery?.bodyIds instanceof Set) || bodySeeds.size !== data.delivery.bodyIds.size ||
        [...bodySeeds.keys()].some((id) => !data.delivery.bodyIds.has(id))) {
      throw new Error('Delivery body identities changed after validation');
    }
    if (!(data.delivery.marketRecords instanceof Map)) throw new Error('Missing validated seed markets');
    const marketSeeds = data.delivery.marketRecords;
    const starSeeds = index(data.stars, 'starId', 'seed star');
    const systemSeeds = index(data.solarSystems, 'id', 'seed system');
    const ownerSeeds = index(data.npcs.owners, 'npcId', 'seed NPC owner');
    const bustSeeds = index(data.npcs.busts, 'npcId', 'seed NPC bust');
    const captains = data.npcs.busts.filter((bust) => bust.captain);
    if (ownerSeeds.size + captains.length !== bustSeeds.size ||
        [...ownerSeeds.keys()].some((id) => !bustSeeds.has(id) || bustSeeds.get(id).captain)) {
      throw new Error('NPC seed owner/bust identities differ');
    }
    validatePriorNavigation(marker, owned, db, bodySeeds, marketSeeds);
    const parts = new Map([...prior].map(([id, value]) => [id, {
      systemId: id, systems: [...value.systems], stars: [...value.stars],
      bodies: [...value.bodies], markets: [...value.markets], npcs: [...value.npcs],
    }]));
    const ops = { systems: [], stars: [], bodies: [], markets: [], owners: [], busts: [], derived: [] };
    const next = Object.fromEntries(Object.entries(db).map(([key, value]) => [key, new Map(value)]));
    for (const { kind, seeds, current, idKey, getSystem, prepare } of [
      { kind: 'systems', seeds: systemSeeds, current: db.systems, idKey: 'id',
        getSystem: (x) => x.id, prepare: prepareSystemSeedUpdate },
      { kind: 'stars', seeds: starSeeds, current: db.stars, idKey: 'starId',
        getSystem: (x) => x.systemId, prepare: prepareStarSeedUpdate },
      { kind: 'bodies', seeds: bodySeeds, current: db.bodies, idKey: 'id',
        getSystem: (x) => x.spatial?.solarSystemId, prepare: prepareCelestialSeedUpdate },
    ]) {
      const label = kind === 'bodies' ? 'celestial bodies' : kind === 'systems' ? 'solar systems' : kind;
      const advance = seedProgress(progress, `Checking ${label}`, seeds.size);
      for (const [id, seedRecord] of seeds) {
        checkCollision(owned[kind], current, id, kind);
        const systemId = getSystem(seedRecord);
        if (!systemId) throw new Error(`Missing system for ${kind}: ${id}`);
        const previous = current.get(id);
        const fields = previous ? prepare(previous, seedRecord) : null;
        const model = kind === 'bodies' ? schemaModels.CelestialBody :
          kind === 'stars' ? schemaModels.Star : schemaModels.SolarSystem;
        const record = previous ? effective(previous, fields) :
          new model(seedRecord).toObject({ minimize: kind !== 'bodies' });
        if (!previous) {
          assertSeedFieldsRetained(seedRecord, record, `${kind}:${id}`);
          delete record._id;
          delete record.__v;
        }
        if (previous && kind === 'bodies' && previous.orbitalElements == null &&
            fields.orbitalElements && typeof fields.orbitalElements === 'object') {
          record.orbitalElements = new model(record).toObject().orbitalElements;
        }
        if (previous && Object.keys(fields).length && kind === 'bodies') {
          fields.updatedAt = timestamp();
          record.updatedAt = fields.updatedAt;
        }
        if (previous) assertUpdateFieldsRetained(model, record, fields, `${kind}:${id}`);
        await validate(model, kind === 'bodies' ? canonicalBodyForValidation(record) : record, id);
        ops[kind].push({ id, idKey, previous, record, fields });
        next[kind].set(id, record);
        addOwned(parts, systemId, kind, id);
        advance();
      }
    }
    const checkpointKeys = changedPlanetCheckpointKeys(ops.bodies);
    if (checkpointKeys.size) {
      assertNoConflictingPlanetCheckpoints(checkpointKeys, await findAll(GameStateDocument));
    }
    const advanceMarkets = seedProgress(progress, 'Checking markets', marketSeeds.size);
    for (const [id, seedMarket] of marketSeeds) {
      checkCollision(owned.markets, db.markets, id, 'market');
      const previous = db.markets.get(id);
      const change = previous ? prepareMarketSeedUpdate(previous, seedMarket) : null;
      const record = previous ? effective(previous, change.set, change.unset) :
        new schemaModels.Market(seedMarket).toObject();
      if (!previous) {
        assertSeedFieldsRetained(seedMarket, record, `markets:${id}`);
        delete record._id;
        delete record.__v;
      }
      if (change) populateInventory(record, change);
      if (change) {
        assertUpdateFieldsRetained(schemaModels.Market, record, change.set, `markets:${id}`);
        const castInventory = new schemaModels.Market(record).toObject({ minimize: false }).inventory;
        const castById = index(castInventory, 'itemId', 'cast market inventory item');
        for (const item of change.inventoryUpdates) {
          for (const [field, value] of Object.entries(item.fields)) {
            assertSeedFieldsRetained(value, castById.get(item.itemId)?.[field],
              `markets:${id}.inventory.${item.itemId}.${field}`);
          }
        }
        for (const item of change.inventoryAdditions) {
          assertSeedFieldsRetained(item, castById.get(item.itemId),
            `markets:${id}.inventory.${item.itemId}`);
        }
      }
      await validate(schemaModels.Market, record, id);
      ops.markets.push({ id, previous, record, change });
      next.markets.set(id, record);
      addOwned(parts, record.solarSystemId, 'markets', id);
      advanceMarkets();
    }
    const advanceNpcs = seedProgress(progress, 'Checking NPCs', bustSeeds.size);
    for (const bust of captains) {
      const id = bust.npcId;
      checkCollision(owned.npcs, db.busts, id, 'NPC captain');
      const previous = db.busts.get(id);
      if (db.owners.has(id) || (previous && !isDeepStrictEqual(previous.captain, bust.captain))) {
        throw new Error(`NPC captain identity or template conflict: ${id}`);
      }
      const fields = previous ? prepareNpcBustSeedUpdate(previous, bust) : null;
      if (fields && Object.keys(fields).length) fields.updatedAt = timestamp();
      const record = previous ? effective(previous, fields) : clone(bust);
      if (!previous) assertSeedFieldsRetained(record,
        new schemaModels.NpcBust(record).toObject(), `busts:${id}`);
      await validate(schemaModels.NpcBust, record, id);
      ops.busts.push({ id, previous, record, fields });
      next.busts.set(id, record);
      addOwned(parts, bust.captain.solarSystemId, 'npcs', id);
      advanceNpcs();
    }
    for (const [id, seedOwner] of ownerSeeds) {
      checkCollision(owned.npcs, db.owners, id, 'NPC owner');
      checkCollision(owned.npcs, db.busts, id, 'NPC bust');
      const beforeOwner = db.owners.get(id), beforeBust = db.busts.get(id);
      if (Boolean(beforeOwner) !== Boolean(beforeBust)) throw new Error(`Incomplete NPC pair: ${id}`);
      const ownerFields = beforeOwner ? prepareNpcOwnerSeedUpdate(beforeOwner, seedOwner) : null;
      const bustFields = beforeBust ? prepareNpcBustSeedUpdate(beforeBust, bustSeeds.get(id)) : null;
      const owner = beforeOwner ? effective(beforeOwner, ownerFields) : clone(seedOwner);
      const bust = beforeBust ? effective(beforeBust, bustFields) : clone(bustSeeds.get(id));
      if (!beforeOwner) {
        const document = new schemaModels.GameStateDocument({
          key: OWNER_KEY, value: { owners: [owner] },
        }).toObject();
        assertSeedFieldsRetained(owner, document.value?.owners?.[0], `owners:${id}`);
      }
      if (!beforeBust) {
        assertSeedFieldsRetained(bust, new schemaModels.NpcBust(bust).toObject(), `busts:${id}`);
      }
      if (ownerFields && Object.keys(ownerFields).length) {
        owner.updatedAt = ownerFields.updatedAt = timestamp();
      }
      if (bustFields && Object.keys(bustFields).length) {
        bust.updatedAt = bustFields.updatedAt = timestamp();
      }
      if (bustFields) assertUpdateFieldsRetained(schemaModels.NpcBust, bust, bustFields, `busts:${id}`);
      await validate(schemaModels.NpcBust, bust, id);
      ops.owners.push({ id, previous: beforeOwner, record: owner, fields: ownerFields });
      ops.busts.push({ id, previous: beforeBust, record: bust, fields: bustFields });
      next.owners.set(id, owner);
      next.busts.set(id, bust);
      addOwned(parts, owner.solarSystemId, 'npcs', id);
      advanceNpcs();
    }
    const plannedOwned = ownershipIndex(parts);
    const bodyGroups = groupBy([...next.bodies.values()].filter((x) => plannedOwned.bodies.has(x.id)),
      (x) => x.spatial?.solarSystemId);
    const starGroups = groupBy([...next.stars.values()].filter((x) => plannedOwned.stars.has(x.starId)),
      (x) => x.systemId);
    // Include unrelated bodies when checking a market affected by seed changes,
    // but do not derive seeded system counts from those unowned records.
    const allBodiesBySystem = new Map();
    for (const body of next.bodies.values()) {
      const systemId = body.spatial?.solarSystemId;
      if (!systemId) continue;
      if (!allBodiesBySystem.has(systemId)) allBodiesBySystem.set(systemId, new Map());
      allBodiesBySystem.get(systemId).set(body.id, body);
    }
    for (const [systemId, bodies] of bodyGroups) {
      if (!plannedOwned.systems.has(systemId)) throw new Error(`Body references missing owned system: ${systemId}`);
      validateRelationships(bodies, starGroups.get(systemId) || []);
    }
    for (const [systemId] of starGroups) {
      if (!plannedOwned.systems.has(systemId)) throw new Error(`Star references missing owned system: ${systemId}`);
    }
    const changedBodies = new Set(ops.bodies.filter((op) =>
      !op.previous || Object.keys(op.fields).length).map((op) => op.id));
    const placementWarnings = new Set();
    for (const market of next.markets.values()) {
      if (!marketSeeds.has(market.marketId) && !owned.markets.has(market.marketId) &&
          !changedBodies.has(market.trajectory?.orbit?.anchorBodyId)) continue;
      if (!next.systems.has(market.solarSystemId)) throw new Error(`Market references missing system: ${market.marketId}`);
      if (plannedOwned.markets.has(market.marketId) && !plannedOwned.systems.has(market.solarSystemId)) {
        throw new Error(`Market references missing owned system: ${market.marketId}`);
      }
      const byId = allBodiesBySystem.get(market.solarSystemId) || new Map();
      const warning = validatePlacement(market, db.markets.get(market.marketId), byId);
      if (warning) placementWarnings.add(warning);
    }
    for (const warning of placementWarnings) warn(warning);
    for (const owner of next.owners.values()) {
      if (!plannedOwned.npcs.has(owner.npcId)) continue;
      const market = next.markets.get(owner.marketId);
      if (!market || market.solarSystemId !== owner.solarSystemId ||
          owner.marketName !== market.marketName || owner.locationName !== market.siteName) {
        throw new Error(`NPC market relationship conflict: ${owner.npcId}`);
      }
    }
    const assigned = new Map();
    for (const a of assignments) {
      const key = JSON.stringify([a.solarSystemId, a.namespace, a.key]);
      if (assigned.has(key) && assigned.get(key) !== a.catalogId) throw new Error('Duplicate catalog identity assignment');
      assigned.set(key, a.catalogId);
    }
    for (const body of next.bodies.values()) {
      if (!body.catalogIdentity) continue;
      const key = JSON.stringify([body.spatial.solarSystemId, body.catalogIdentity.namespace, body.catalogIdentity.key]);
      if (assigned.has(key) && assigned.get(key) !== body.catalogId) throw new Error(`Catalog identity conflict: ${body.id}`);
      if (!db.bodies.has(body.id) && assigned.has(key)) throw new Error(`Unowned catalog identity assignment: ${body.id}`);
      assigned.set(key, body.catalogId);
    }
    for (const [id, system] of next.systems) {
      if (!plannedOwned.systems.has(id)) continue;
      const fields = deriveSystem(system, bodyGroups.get(id) || [], starGroups.get(id) || []);
      if (Object.keys(fields).length) {
        assertUpdateFieldsRetained(schemaModels.SolarSystem, effective(system, fields), fields, `systems:${id}`);
        await validate(schemaModels.SolarSystem, effective(system, fields), id);
        ops.derived.push({ id, previous: system, fields });
      }
    }
    ownershipIndex(parts);
    prepared = { data, packageId: seed.packageId, version: seed.version,
      manifestSha256: seed.manifestSha256, parts, ops, next, prior, ownerDoc };
    stage = 1;
  }

  async function applyCatalogs(data, seed) {
    return guarded(async () => {
      assertStage(1, data, seed);
      for (const [model, ops] of [[SolarSystem, prepared.ops.systems], [Star, prepared.ops.stars]]) {
        const label = model === SolarSystem ? 'solar systems' : 'stars';
        const advance = seedProgress(progress, `Applying ${label}`, ops.length);
        for (const op of ops) {
          if (!op.previous) {
            const doc = clone(op.record);
            if (model === SolarSystem) {
              doc.seededAt = timestamp();
              doc.seedVersion = seed.version;
            }
            await insert(model, doc);
          } else {
            const fields = { ...op.fields };
            if (model === SolarSystem && Object.keys(fields).length) fields.seedVersion = seed.version;
            await update(model, { [op.idKey]: op.id }, mongoPaths(op.previous, fields));
          }
          advance();
        }
      }
      stage = 2;
    });
  }

  async function applyBodies(data, seed) {
    return guarded(async () => {
      assertStage(2, data, seed);
      const advance = seedProgress(progress, 'Applying celestial bodies', prepared.ops.bodies.length);
      for (const op of prepared.ops.bodies) {
        const body = op.record;
        if (body.catalogIdentity) {
          const scope = {
            solarSystemId: body.spatial.solarSystemId,
            namespace: body.catalogIdentity.namespace,
            key: body.catalogIdentity.key,
          };
          const existing = await findOne(Assignment, scope);
          if (existing && existing.catalogId !== body.catalogId) {
            throw new Error(`Catalog identity changed during apply: ${body.id}`);
          }
          if (!existing) await insert(Assignment, { ...scope, catalogId: body.catalogId });
        }
        if (!op.previous) await insertBody(op.record);
        else await update(CelestialBody, { id: op.id }, mongoPaths(op.previous, op.fields));
        advance();
      }
      stage = 3;
    });
  }

  async function applyMarkets(data, seed) {
    return guarded(async () => {
      assertStage(3, data, seed);
      const advance = seedProgress(progress, 'Applying markets', prepared.ops.markets.length);
      for (const op of prepared.ops.markets) {
        if (!op.previous) {
          const market = clone(op.record);
          const now = timestamp();
          market.lastRestockAt = now;
          market.shipListings = market.shipListings.map((item) => ({ ...item, createdAt: now }));
          await insert(Market, market);
          advance();
          continue;
        }
        await update(Market, { marketId: op.id },
          mongoPaths(op.previous, op.change.set, op.change.unset));
        for (const entry of op.change.inventoryUpdates) {
          const fields = Object.fromEntries(Object.entries(entry.fields)
            .map(([field, value]) => [`inventory.$[item].${field}`, value]));
          await update(Market, { marketId: op.id, 'inventory.itemId': entry.itemId },
            { set: fields }, { arrayFilters: [{ 'item.itemId': entry.itemId }] });
        }
        await push(Market, { marketId: op.id }, 'inventory', op.change.inventoryAdditions);
        advance();
      }
      stage = 4;
    });
  }

  async function applyNpcs(data, seed) {
    return guarded(async () => {
      assertStage(4, data, seed);
      let ownerExists = Boolean(prepared.ownerDoc);
      const advance = seedProgress(progress, 'Applying NPC records',
        prepared.ops.owners.length + prepared.ops.busts.length);
      for (const op of prepared.ops.owners) {
        if (!op.previous) {
          const now = timestamp();
          const owner = { ...clone(op.record), seededAt: now, updatedAt: now };
          if (!ownerExists) {
            await insert(GameStateDocument, { key: OWNER_KEY, value: { owners: [owner] } });
            ownerExists = true;
          } else {
            await push(GameStateDocument, { key: OWNER_KEY }, 'value.owners', [owner]);
          }
        } else if (Object.keys(op.fields).length) {
          const paths = mongoPaths(op.previous, op.fields);
          const fields = Object.fromEntries(Object.entries(paths.set)
            .map(([key, value]) => [`value.owners.$[owner].${key}`, value]));
          if (Object.hasOwn(op.fields, 'name')) {
            const nameUpdate = prepareNpcContactNameUpdate(op.id, op.record.name);
            const now = timestamp();
            await update(
              GameStateDocument,
              { key: OWNER_KEY, 'value.owners.npcId': op.id },
              { set: fields },
              { arrayFilters: [{ 'owner.npcId': op.id }] }
            );
            mayHaveWritten = true;
            const snapshot = await schemaModels.CharacterContact.updateMany(
              { npcId: op.id },
              {
                $set: {
                  lastKnownName: nameUpdate.lastKnownName,
                  nameNormalized: nameUpdate.nameNormalized,
                  nameSortKey: nameUpdate.nameSortKey,
                  updatedAt: now,
                },
              },
              { runValidators: true }
            );
            if (!snapshot?.acknowledged) {
              throw new Error('NPC contact name propagation was not acknowledged');
            }
          } else {
            await update(GameStateDocument, { key: OWNER_KEY, 'value.owners.npcId': op.id },
              { set: fields }, { arrayFilters: [{ 'owner.npcId': op.id }] });
          }
        }
        advance();
      }
      for (const op of prepared.ops.busts) {
        if (!op.previous) {
          const now = timestamp();
          await insert(NpcBust, { ...clone(op.record), createdAt: now, updatedAt: now });
        } else {
          await update(NpcBust, { npcId: op.id }, mongoPaths(op.previous, op.fields));
        }
        advance();
      }
      stage = 5;
    });
  }

  async function reconcileDerivedData(data, seed) {
    return guarded(async () => {
      assertStage(5, data, seed);
      const advance = seedProgress(progress, 'Reconciling systems', prepared.ops.derived.length);
      for (const op of prepared.ops.derived) {
        await update(SolarSystem, { id: op.id }, mongoPaths(op.previous,
          { ...op.fields, seedVersion: seed.version }));
        advance();
      }
      stage = 6;
    });
  }

  async function getNavigationModels(data, seed, suppliedMarker) {
    return guarded(async () => {
      assertStage(6, data, seed);
      if (!isDeepStrictEqual(suppliedMarker ?? null, marker ?? null)) {
        throw new Error('Navigation marker changed during preparation');
      }
      const { assertSeedNavigationEvidence } = require('./seed-navigation-evidence');
      const old = marker ? assertSeedNavigationEvidence(marker.navigationEvidence, marker) : null;
      const prior = ownershipIndex(prepared.prior);
      for (const [kind, field] of [['bodies', 'celestialModels'], ['markets', 'marketModels']]) {
        for (const [id, systemId] of prior[kind]) {
          if (systemId === 'sol' && !Object.hasOwn(old?.[field] || {}, id)) {
            throw new Error(`Prior committed navigation evidence missing ${id}`);
          }
        }
        for (const id of Object.keys(old?.[field] || {})) {
          if (prior[kind].get(id) !== 'sol') throw new Error(`Unowned prior navigation model: ${id}`);
        }
      }
      async function modelsFor(kind, ids, currentIds, oldHashes, model, field, revision) {
        const records = [];
        for (const id of ids) {
          const expected = prepared.next[kind].get(id);
          const actual = await findOne(model, { [field]: id });
          if (!actual || !expected || revision(actual) !== revision(expected)) {
            throw new Error(`Committed navigation model mismatch: ${id}`);
          }
          if (Object.hasOwn(oldHashes, id) && !currentIds.has(id) && revision(actual) !== oldHashes[id]) {
            throw new Error(`Omitted committed navigation model changed: ${id}`);
          }
          records.push(actual);
        }
        return records;
      }
      const bodyIds = new Set(data.sol.bodies.map((body) => body.id));
      const marketIds = new Set(data.sol.markets.map((market) => market.marketId));
      const bodyAll = new Set([...bodyIds, ...Object.keys(old?.celestialModels || {})]);
      const marketAll = new Set([...marketIds, ...Object.keys(old?.marketModels || {})]);
      const bodies = await modelsFor('bodies', bodyAll, bodyIds, old?.celestialModels || {},
        CelestialBody, 'id', celestialSeedModelRevision);
      const markets = await modelsFor('markets', marketAll, marketIds, old?.marketModels || {},
        Market, 'marketId', marketSeedModelRevision);
      const { buildSeedNavigationEvidence } = require('./seed-navigation-evidence');
      prepared.navigationEvidence = buildSeedNavigationEvidence(seed, { bodies, markets });
      stage = 7;
      return { bodies, markets };
    });
  }

  async function putSuccessfulMarker(value) {
    return guarded(async () => {
      if (!prepared || stage !== 7 || value.packageId !== prepared.packageId ||
          value.version !== prepared.version || value.manifestSha256 !== prepared.manifestSha256 ||
          !Number.isFinite(Date.parse(value.appliedAt))) {
        throw new Error('Invalid successful marker or incomplete seed stages');
      }
      const { assertSeedNavigationEvidence } = require('./seed-navigation-evidence');
      assertSeedNavigationEvidence(value.navigationEvidence, value);
      if (!isDeepStrictEqual(value.navigationEvidence, prepared.navigationEvidence)) {
        throw new Error('Successful marker navigation evidence differs from committed models');
      }
      const references = [];
      const advance = seedProgress(progress, 'Saving ownership partitions', prepared.parts.size);
      for (const [systemId, part] of [...prepared.parts].sort(([a], [b]) => a.localeCompare(b))) {
        const entry = {
          schemaVersion: OWNERSHIP_SCHEMA, packageId: value.packageId, version: value.version,
          manifestSha256: value.manifestSha256, systemId,
          systems: [...part.systems].sort(), stars: [...part.stars].sort(),
          bodies: [...part.bodies].sort(), markets: [...part.markets].sort(),
          npcs: [...part.npcs].sort(),
        };
        const key = partitionKey(value, systemId);
        await insert(GameStateDocument, { key, value: entry });
        references.push({ systemId, key, sha256: sha256(entry) });
        advance();
      }
      const stored = { ...value, ownership: { schemaVersion: OWNERSHIP_SCHEMA, partitions: references } };
      if (marker) {
        await update(GameStateDocument, {
          key: MARKER_KEY, 'value.packageId': marker.packageId,
          'value.version': marker.version, 'value.manifestSha256': marker.manifestSha256,
        }, { set: { value: stored } });
      } else {
        await insert(GameStateDocument, { key: MARKER_KEY, value: stored });
      }
      marker = stored;
      stage = 8;
    });
  }

  return {
    getSuccessfulMarker, assertNoLegacySeedData, preflight, applyCatalogs, applyBodies,
    applyMarkets, applyNpcs, reconcileDerivedData, getNavigationModels, putSuccessfulMarker,
  };
}

module.exports = {
  createSeedMongoRepository, MARKER_KEY, OWNERSHIP_SCHEMA, mongoPaths, effective,
  validateRelationships, validatePlacement, deriveSystem, readDeliveryBodies, partitionKey, MANUAL_ACTION,
  changedPlanetCheckpointKeys, assertNoConflictingPlanetCheckpoints,
};
