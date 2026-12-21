'use strict';

const {
  celestialSeedModelRevision,
  marketSeedModelRevision,
} = require('../../handlers/context/navigation-state-service');

function revisions(records, key, revision) {
  if (!Array.isArray(records) || !records.length) {
    throw new Error(`Missing committed navigation ${key} records`);
  }
  const entries = new Map();
  for (const record of records) {
    const id = record?.[key];
    if (
      typeof id !== 'string' ||
      !id.trim() ||
      entries.has(id) ||
      (key === 'id' ? record.spatial?.solarSystemId : record.solarSystemId) !== 'sol'
    ) {
      throw new Error(`Invalid committed navigation ${key}: ${id}`);
    }
    entries.set(id, revision(record));
  }
  return Object.fromEntries(entries);
}

function buildSeedNavigationEvidence(seed, models) {
  if (
    !seed ||
    typeof seed.packageId !== 'string' ||
    !seed.packageId.trim() ||
    typeof seed.version !== 'string' ||
    !seed.version.trim() ||
    typeof seed.manifestSha256 !== 'string' ||
    !/^[a-f0-9]{64}$/.test(seed.manifestSha256) ||
    !models
  ) throw new Error('Invalid seed identity or committed navigation models');
  return {
    status: 'committed',
    packageId: seed.packageId,
    version: seed.version,
    manifestSha256: seed.manifestSha256,
    celestialModels: revisions(models.bodies, 'id', celestialSeedModelRevision),
    marketModels: revisions(models.markets, 'marketId', marketSeedModelRevision),
  };
}

function assertSeedNavigationEvidence(evidence, seed) {
  if (
    !evidence ||
    evidence.status !== 'committed' ||
    evidence.packageId !== seed.packageId ||
    evidence.version !== seed.version ||
    evidence.manifestSha256 !== seed.manifestSha256
  ) throw new Error('Committed navigation evidence does not match the successful seed marker');
  for (const key of ['celestialModels', 'marketModels']) {
    const records = evidence[key];
    if (
      !records ||
      typeof records !== 'object' ||
      Array.isArray(records) ||
      !Object.keys(records).length ||
      Object.entries(records).some(([id, hash]) =>
        !id.trim() || typeof hash !== 'string' || !/^[a-f0-9]{64}$/.test(hash)
      )
    ) throw new Error(`Invalid committed seed navigation evidence: ${key}`);
  }
  return evidence;
}

module.exports = { buildSeedNavigationEvidence, assertSeedNavigationEvidence };
