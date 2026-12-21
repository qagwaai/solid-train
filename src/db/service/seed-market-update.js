'use strict';

const { isDeepStrictEqual } = require('node:util');

const MARKET_SEED_FIELDS = [
  'marketName',
  'siteName',
  'siteType',
  'parentCelestialBodyId',
  'isStarterMarket',
  'priceMultiplier',
  'driftPercentPerHour',
  'restockIntervalMinutes',
];

const INVENTORY_SEED_FIELDS = [
  'maxStock',
  'restockPerInterval',
  'marketCanBuy',
  'marketCanSell',
];

const PLACEMENT_FIELDS = [
  'kind',
  'primaryBodyId',
  'secondaryBodyId',
  'region',
  'activation',
  'stationKeeping',
  'provenance',
  'reason',
];
const PROVENANCE_FIELDS = ['origin', 'policyVersion'];
const ORBIT_FIELDS = [
  'anchorBodyId',
  'anchorBodyName',
  'orbitType',
  'semiMajorAxisKm',
  'eccentricity',
  'inclinationDeg',
  'longitudeOfAscendingNodeDeg',
  'argumentOfPeriapsisDeg',
  'meanAnomalyAtEpochDeg',
  'orbitalPeriodSec',
  'epoch',
];

function updateManagedObject(existing, seed, path, fields, set, unset) {
  if (seed === null) {
    if (existing && Object.keys(existing).some((field) => !fields.includes(field))) {
      throw new Error(`Cannot clear ${path} while unclassified fields exist`);
    }
    if (existing !== null) set[path] = null;
    return;
  }
  if (typeof seed !== 'object' || Array.isArray(seed)) {
    throw new Error(`Invalid market seed ${path}`);
  }
  if (existing != null && (typeof existing !== 'object' || Array.isArray(existing))) {
    throw new Error(`Invalid existing market ${path}`);
  }
  if (existing == null) {
    set[path] = Object.fromEntries(
      fields.filter((field) => Object.hasOwn(seed, field)).map((field) => [field, seed[field]])
    );
    return;
  }
  for (const field of fields) {
    const key = `${path}.${field}`;
    if (Object.hasOwn(seed, field)) {
      if (!isDeepStrictEqual(seed[field], existing?.[field])) set[key] = seed[field];
    } else if (existing && Object.hasOwn(existing, field)) {
      unset.push(key);
    }
  }
}

function assertInventory(inventory, label) {
  if (!Array.isArray(inventory)) {
    throw new Error(`${label} inventory must be an array`);
  }
  const entries = new Map();
  for (const entry of inventory) {
    if (!entry || typeof entry.itemId !== 'string' || !entry.itemId.trim()) {
      throw new Error(`${label} inventory itemId is required`);
    }
    if (entries.has(entry.itemId)) {
      throw new Error(`${label} inventory has duplicate itemId ${entry.itemId}`);
    }
    if (
      !Number.isInteger(entry.stock) ||
      entry.stock < 0 ||
      !Number.isInteger(entry.maxStock) ||
      entry.maxStock < 0 ||
      entry.stock > entry.maxStock ||
      !Number.isInteger(entry.restockPerInterval) ||
      entry.restockPerInterval < 0 ||
      typeof entry.marketCanBuy !== 'boolean' ||
      typeof entry.marketCanSell !== 'boolean'
    ) {
      throw new Error(`${label} inventory item ${entry.itemId} has invalid stock or settings`);
    }
    entries.set(entry.itemId, entry);
  }
  return entries;
}

/**
 * Prepare field-level updates for an existing market without replacing its
 * gameplay state. Relationship and trajectory validation is the caller's duty.
 */
function prepareMarketSeedUpdate(existing, seed) {
  if (
    !existing ||
    !seed ||
    typeof seed.marketId !== 'string' ||
    !seed.marketId.trim() ||
    existing.marketId !== seed.marketId ||
    typeof seed.solarSystemId !== 'string' ||
    !seed.solarSystemId.trim() ||
    existing.solarSystemId !== seed.solarSystemId
  ) {
    throw new Error('Market seed identity conflict');
  }
  for (const field of ['frame', 'solarSystemId']) {
    if (
      seed.spatial?.[field] != null &&
      existing.spatial?.[field] !== seed.spatial[field]
    ) {
      throw new Error(`Market ${seed.marketId} spatial ${field} conflict`);
    }
  }

  const currentInventory = assertInventory(existing.inventory, 'Existing market');
  const seedInventory = assertInventory(seed.inventory, 'Seed market');
  const set = {};
  const unset = [];
  for (const field of MARKET_SEED_FIELDS) {
    if (Object.hasOwn(seed, field) && !isDeepStrictEqual(seed[field], existing[field])) {
      set[field] = seed[field];
    }
  }
  if (Object.hasOwn(seed, 'stationPlacement')) {
    updateManagedObject(
      existing.stationPlacement,
      seed.stationPlacement,
      'stationPlacement',
      PLACEMENT_FIELDS,
      set,
      unset
    );
  }
  if (Object.hasOwn(seed, 'provenance')) {
    updateManagedObject(
      existing.provenance,
      seed.provenance,
      'provenance',
      PROVENANCE_FIELDS,
      set,
      unset
    );
  }
  if (Object.hasOwn(seed, 'trajectory')) {
    if (!seed.trajectory || typeof seed.trajectory !== 'object' || Array.isArray(seed.trajectory)) {
      throw new Error('Invalid market seed trajectory');
    }
    if (existing.trajectory == null) {
      const trajectory = {};
      if (Object.hasOwn(seed.trajectory, 'kind')) trajectory.kind = seed.trajectory.kind;
      if (Object.hasOwn(seed.trajectory, 'orbit')) {
        const orbit = {};
        updateManagedObject(null, seed.trajectory.orbit, 'orbit', ORBIT_FIELDS, orbit, []);
        trajectory.orbit = orbit.orbit;
      }
      set.trajectory = trajectory;
    } else {
      if (
        Object.hasOwn(seed.trajectory, 'kind') &&
        !isDeepStrictEqual(seed.trajectory.kind, existing.trajectory.kind)
      ) {
        set['trajectory.kind'] = seed.trajectory.kind;
      }
      if (Object.hasOwn(seed.trajectory, 'orbit')) {
        updateManagedObject(
          existing.trajectory.orbit,
          seed.trajectory.orbit,
          'trajectory.orbit',
          ORBIT_FIELDS,
          set,
          unset
        );
      }
    }
  }
  const inventoryUpdates = [];
  const inventoryAdditions = [];
  for (const [itemId, seeded] of seedInventory) {
    const current = currentInventory.get(itemId);
    if (!current) {
      inventoryAdditions.push({ ...seeded });
      continue;
    }
    if (current.stock > seeded.maxStock) {
      throw new Error(
        `Market ${seed.marketId} item ${itemId} stock exceeds the new maximum`
      );
    }
    const fields = {};
    for (const field of INVENTORY_SEED_FIELDS) {
      if (!isDeepStrictEqual(current[field], seeded[field])) {
        fields[field] = seeded[field];
      }
    }
    if (Object.keys(fields).length) inventoryUpdates.push({ itemId, fields });
  }

  return { set, unset, inventoryUpdates, inventoryAdditions };
}

module.exports = { prepareMarketSeedUpdate };
