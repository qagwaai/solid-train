'use strict';

const { CelestialBody, Market, NpcBust, SolarSystem, Star } = require('../models');
const { openSeedArchiveBuffer } = require('./seed-archive');
const { parseSeedJson } = require('./seed-package-manifest');
const { seedProgress } = require('./seed-progress');
const { validateCelestialBody } = require('../../model/celestial-body-validation');
const { validateOrbitalElements } = require('../../model/celestial-orbital-elements');
const {
  hasValidBodyClassification,
  CELESTIAL_BODY_STATE_VALUES,
} = require('../../model/celestial-body-upsert');

async function validateSeedDocument(Model, value, identity) {
  if (
    Model === CelestialBody &&
    (!hasValidBodyClassification(value) ||
      !CELESTIAL_BODY_STATE_VALUES.includes(value.state) ||
      !validateOrbitalElements(value.orbitalElements ?? null) ||
      !value.spatial ||
      !value.observability ||
      (value.state !== 'unscanned' && !value.composition) ||
      !validateCelestialBody(value))
  ) {
    throw new Error(`Invalid canonical celestial seed record ${identity}`);
  }
  const document = new Model(value);
  try {
    await document.validate();
  } catch (error) {
    throw new Error(`Invalid ${Model.modelName} seed record ${identity}: ${error.message}`, {
      cause: error,
    });
  }
}

async function validateSeedSchemas(data, nonSolDelivery, progress = () => {}) {
  for (const star of data.stars) await validateSeedDocument(Star, star, star.starId);
  for (const system of data.solarSystems) await validateSeedDocument(SolarSystem, system, system.id);
  for (const body of [...data.sol.bodies, ...data.copperValeSeed.bodies]) {
    await validateSeedDocument(CelestialBody, body, body.id);
  }
  for (const market of [
    ...data.sol.markets,
    data.copperValeSeed.market,
    ...data.copperValeDensity.markets,
    ...data.legacyMarkets,
  ]) {
    await validateSeedDocument(Market, market, market.marketId);
  }
  for (const bust of data.npcs.busts) await validateSeedDocument(NpcBust, bust, bust.npcId);
  const archive = await openSeedArchiveBuffer(nonSolDelivery);
  try {
    const entries = [...archive.entries].filter(([name]) =>
      name.endsWith('.json') &&
      (name.startsWith('artifacts/non-sol-bulk-v1-delivery/') ||
       name.startsWith('artifacts/non-sol-market-density-v2/')));
    const advance = seedProgress(progress, 'Checking archived plan schemas', entries.length);
    for (const [name, entry] of entries) {
      const plan = parseSeedJson(await archive.read(name, entry.uncompressedSize));
      if (!plan?.systemId || plan.status !== 'ready') {
        advance();
        continue;
      }
      if (plan.schemaVersion === 'non-sol-bulk-hypothetical-v1') {
        for (const body of [...plan.baseBodies, ...plan.generatedBodies]) {
          await validateSeedDocument(CelestialBody, body, body.id);
        }
        await validateSeedDocument(Market, plan.market, plan.market.marketId);
      } else if (plan.schemaVersion === 'non-sol-market-density-v2') {
        for (const market of plan.markets) await validateSeedDocument(Market, market, market.marketId);
      }
      advance();
    }
  } finally {
    archive.close();
  }
}

module.exports = { validateSeedDocument, validateSeedSchemas };
