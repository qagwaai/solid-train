'use strict';

const { isDeepStrictEqual } = require('node:util');
const { collectFillMissing } = require('./seed-fill-missing');

const STAR_FILL = [
  'hygId',
  'hipId',
  'hdId',
  'raHours',
  'decDeg',
  'positionPc',
  'distanceParsec',
  'apparentMagnitude',
  'absoluteMagnitude',
  'spectralType',
  'spectralClass',
  'spectralSubclass',
  'colorIndexBv',
  'colorHex',
  'luminositySolar',
  'massSolar',
  'radiusSolar',
  'radiusKm',
  'massKg',
];
const STAR_MANAGED = ['properName', 'systemRole', 'catalogSource', 'catalogName', 'approximate'];
const SYSTEM_FILL = ['hygSystemId', 'positionPc', 'distanceParsec'];
const SYSTEM_MANAGED = [
  'displayName',
  'settlementName',
  'aliases',
  'catalogName',
  'source',
  'isMultiStar',
  'declaredStarCount',
  'distanceApproximate',
  'catalogSnapshotDate',
];

function collectCatalogChanges(existing, seed, managedFields, fillFields) {
  const set = {};
  for (const field of managedFields) {
    if (Object.hasOwn(seed, field) && !isDeepStrictEqual(existing[field], seed[field])) {
      set[field] = seed[field];
    }
  }
  for (const field of fillFields) {
    Object.assign(set, collectFillMissing(existing[field], seed[field], field));
  }
  return set;
}

function prepareStarSeedUpdate(existing, seed) {
  if (
    !existing ||
    !seed ||
    typeof seed.starId !== 'string' ||
    !seed.starId.trim() ||
    typeof seed.systemId !== 'string' ||
    !seed.systemId.trim() ||
    existing.starId !== seed.starId ||
    existing.systemId !== seed.systemId
  ) {
    throw new Error('Star seed identity conflict');
  }
  return collectCatalogChanges(existing, seed, STAR_MANAGED, STAR_FILL);
}

function prepareSystemSeedUpdate(existing, seed) {
  if (
    !existing ||
    !seed ||
    typeof seed.id !== 'string' ||
    !seed.id.trim() ||
    existing.id !== seed.id
  ) {
    throw new Error('Solar system seed identity conflict');
  }
  if (
    existing.generationSeed != null &&
    seed.generationSeed != null &&
    existing.generationSeed !== seed.generationSeed
  ) {
    throw new Error(`Solar system ${seed.id} generation seed conflict`);
  }
  return collectCatalogChanges(existing, seed, SYSTEM_MANAGED, SYSTEM_FILL);
}

module.exports = { prepareStarSeedUpdate, prepareSystemSeedUpdate };
