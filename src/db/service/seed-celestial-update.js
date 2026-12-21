'use strict';

const { isDeepStrictEqual } = require('node:util');
const { assertCatalogIdentity } = require('../../model/catalog-identity');
const { assertUniverseMetadata } = require('../../model/celestial-universe-metadata');
const { collectFillMissing } = require('./seed-fill-missing');

const MANAGED_FIELDS = [
  'parentBodyId',
  'displayName',
  'bodyType',
  'surfaceArchetype',
  'catalogSource',
  'catalogName',
  'approximateFields',
  'status',
  'controversial',
  'circumbinary',
  'circumbinaryStarIds',
  'systemRole',
];

const ORBIT_FIELDS = [
  'semiMajorAxisKm',
  'eccentricity',
  'inclinationDeg',
  'longitudeOfAscendingNodeDeg',
  'argumentOfPeriapsisDeg',
  'meanAnomalyAtEpochDeg',
  'orbitalPeriodSec',
  'epoch',
  'anchorBodyId',
  'circumbinary',
  'circumbinaryStarIds',
];

const FILL_MISSING_FIELDS = [
  'physicalCatalog',
  'spectralClass',
  'luminositySolar',
  'physical',
  'hygId',
  'hipId',
  'hdId',
  'catalogIds',
  'externalObjectDescriptor',
  'visualization',
  'atmosphere',
  'discovery',
  'magnitudes',
  'blackHoleProperties',
  'rings',
  'planetType',
];

function setNested(record, path, value) {
  const parts = path.split('.');
  let target = record;
  for (const part of parts.slice(0, -1)) {
    if (target[part] == null) target[part] = {};
    target = target[part];
  }
  target[parts.at(-1)] = structuredClone(value);
}

/**
 * Prepare field-level updates. The caller must validate the resulting body
 * against its system's relationships and orbital geometry before writing.
 */
function prepareCelestialSeedUpdate(existing, seed) {
  if (
    !existing ||
    !seed ||
    typeof seed.id !== 'string' ||
    !seed.id.trim() ||
    typeof seed.catalogId !== 'string' ||
    !seed.catalogId.trim() ||
    existing.id !== seed.id ||
    existing.catalogId !== seed.catalogId ||
    !seed.spatial?.solarSystemId ||
    existing.spatial?.solarSystemId !== seed.spatial.solarSystemId ||
    existing.spatial?.frame !== seed.spatial.frame ||
    existing.isCatalogBody !== true ||
    seed.isCatalogBody !== true ||
    !isDeepStrictEqual(existing.catalogIdentity ?? null, seed.catalogIdentity ?? null)
  ) {
    throw new Error('Celestial seed identity or ownership conflict');
  }
  const before = existing.universeMetadata;
  const after = seed.universeMetadata;
  assertUniverseMetadata(existing);
  if (
    existing.planetType != null &&
    seed.planetType != null &&
    existing.planetType !== seed.planetType &&
    after?.provenance?.fieldSources?.some((entry) => entry.field === 'planetType')
  ) {
    throw new Error(`Celestial ${seed.id} planetType provenance conflicts with existing value`);
  }
  if (
    (before && !after) ||
    (before && after && before.schemaVersion !== after.schemaVersion) ||
    (before?.generation?.seedKey ?? null) !== (after?.generation?.seedKey ?? null) ||
    (before?.population && before.population.id !== after?.population?.id)
  ) {
    throw new Error(`Celestial ${seed.id} metadata identity conflict`);
  }

  const set = {};
  if (Object.hasOwn(seed, 'orbitalElements')) {
    const orbit = seed.orbitalElements;
    const current = existing.orbitalElements;
    if (orbit == null) {
      if (current && Object.keys(current).some((field) => !ORBIT_FIELDS.includes(field))) {
        throw new Error(`Cannot clear celestial ${seed.id} orbit with unclassified fields`);
      }
      if (current != null) set.orbitalElements = null;
    } else {
      if (typeof orbit !== 'object' || Array.isArray(orbit) ||
          (current != null && (typeof current !== 'object' || Array.isArray(current)))) {
        throw new Error(`Invalid celestial ${seed.id} orbit`);
      }
      if (current == null) {
        set.orbitalElements = Object.fromEntries(
          ORBIT_FIELDS.filter((field) => Object.hasOwn(orbit, field)).map((field) => [field, orbit[field]])
        );
      } else {
        for (const field of ORBIT_FIELDS) {
          const value = Object.hasOwn(orbit, field)
            ? orbit[field]
            : field === 'circumbinary' ? false : field === 'circumbinaryStarIds' ? [] : null;
          if ((Object.hasOwn(orbit, field) || field === 'anchorBodyId' ||
               (field.startsWith('circumbinary') && Object.hasOwn(current, field))) &&
              !isDeepStrictEqual(current[field] ?? null, value)) {
            set[`orbitalElements.${field}`] = value;
          }
        }
      }
    }
  }
  for (const field of MANAGED_FIELDS) {
    if (Object.hasOwn(seed, field) && !isDeepStrictEqual(seed[field], existing[field])) {
      set[field] = seed[field];
    }
  }
  for (const field of FILL_MISSING_FIELDS) {
    Object.assign(set, collectFillMissing(existing[field], seed[field], field));
  }
  if (after) {
    if (!before) set['universeMetadata.schemaVersion'] = after.schemaVersion;
    for (const field of ['provenance', 'naming', 'resourceProfile', 'population']) {
      if (Object.hasOwn(after, field) && !isDeepStrictEqual(before?.[field], after[field])) {
        set[`universeMetadata.${field}`] = after[field];
      }
    }
  }

  const result = structuredClone(existing);
  for (const [field, value] of Object.entries(set)) setNested(result, field, value);
  assertCatalogIdentity(result);
  assertUniverseMetadata(result);
  return set;
}

module.exports = { prepareCelestialSeedUpdate };
