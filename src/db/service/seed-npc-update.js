'use strict';

const { isDeepStrictEqual } = require('node:util');

const DESCRIPTOR_FIELDS = [
  'schemaVersion',
  'presetVersion',
  'faceShape',
  'skinTone',
  'hairStyle',
  'hairColor',
  'eyeStyle',
  'eyeColor',
  'expressionPreset',
  'apparelAccent',
  'facialHair',
  'scar',
  'tattoo',
];

function prepareNpcOwnerSeedUpdate(existing, seed) {
  if (
    !existing ||
    !seed ||
    typeof seed.npcId !== 'string' ||
    !seed.npcId.trim() ||
    existing.npcId !== seed.npcId ||
    typeof seed.solarSystemId !== 'string' ||
    !seed.solarSystemId.trim() ||
    existing.solarSystemId !== seed.solarSystemId
  ) {
    throw new Error('NPC seed identity conflict');
  }
  const { current } = existing.credits || {};
  const { seeded, variableRange } = seed.credits || {};
  const { min, max } = variableRange || {};
  if (
    !Number.isFinite(current) ||
    !Number.isFinite(seeded) ||
    !Number.isFinite(min) ||
    !Number.isFinite(max) ||
    min > max ||
    seeded < min ||
    seeded > max ||
    current < min ||
    current > max
  ) {
    throw new Error(`NPC ${seed.npcId} has an incompatible credit range`);
  }
  const set = {};
  for (const field of ['marketId', 'marketName', 'locationName', 'name']) {
    if (typeof seed[field] !== 'string' || !seed[field].trim()) {
      throw new Error(`NPC ${seed.npcId} ${field} is required`);
    }
    if (seed[field] !== existing[field]) set[field] = seed[field];
  }
  if (seed.name !== existing.name) {
    const history = Array.isArray(existing.nameHistory)
      ? [...existing.nameHistory]
      : [existing.name];
    if (!history.includes(existing.name)) history.push(existing.name);
    if (!history.includes(seed.name)) history.push(seed.name);
    set.nameHistory = history;
    set.nameRevision = (Number.isSafeInteger(existing.nameRevision) ? existing.nameRevision : 0) + 1;
  }
  for (const [field, value, previous] of [
    ['credits.seeded', seeded, existing.credits.seeded],
    ['credits.variableRange.min', min, existing.credits.variableRange?.min],
    ['credits.variableRange.max', max, existing.credits.variableRange?.max],
  ]) {
    if (!isDeepStrictEqual(value, previous)) set[field] = value;
  }
  return set;
}

function prepareNpcBustSeedUpdate(existing, seed) {
  if (
    !existing ||
    !seed ||
    typeof seed.npcId !== 'string' ||
    !seed.npcId.trim() ||
    existing.npcId !== seed.npcId
  ) {
    throw new Error('NPC bust seed identity conflict');
  }
  if (
    typeof seed.deterministicSeed !== 'string' ||
    !seed.deterministicSeed.trim() ||
    !seed.descriptor ||
    typeof seed.descriptor !== 'object' ||
    Array.isArray(seed.descriptor) ||
    !Array.isArray(seed.appliedOverrides)
  ) {
    throw new Error(`NPC ${seed.npcId} appearance is invalid`);
  }
  const set = {};
  for (const field of ['deterministicSeed', 'appliedOverrides']) {
    if (!isDeepStrictEqual(seed[field], existing[field])) set[field] = seed[field];
  }
  for (const field of DESCRIPTOR_FIELDS) {
    if (Object.hasOwn(seed.descriptor, field) &&
        !isDeepStrictEqual(seed.descriptor[field], existing.descriptor?.[field])) {
      set[`descriptor.${field}`] = seed.descriptor[field];
    }
  }
  return set;
}

function prepareNpcContactNameUpdate(npcId, name) {
  if (typeof npcId !== 'string' || !npcId.trim()) {
    throw new Error('NPC contact identity is required');
  }
  if (typeof name !== 'string' || !name.trim()) {
    throw new Error('NPC contact name is required');
  }
  const normalized = name.normalize('NFC').trim().replace(/\s+/gu, ' ')
    .toLocaleLowerCase('en-US');
  return {
    npcId: npcId.trim(),
    lastKnownName: name.trim().replace(/\s+/gu, ' '),
    nameNormalized: normalized,
    nameSortKey: normalized.normalize('NFD').replace(/\p{M}/gu, ''),
  };
}

module.exports = {
  prepareNpcOwnerSeedUpdate,
  prepareNpcBustSeedUpdate,
  prepareNpcContactNameUpdate,
};
