'use strict';

const { selectSeedPackage } = require('./seed-package-selection');
const { prepareSeedPackage } = require('./seed-package-manifest');
const { validateSeedComponents } = require('./seed-components-validation');
const { validateSeedSchemas } = require('./seed-schema-validation');
const {
  buildSeedNavigationEvidence,
  assertSeedNavigationEvidence,
} = require('./seed-navigation-evidence');

async function coordinateSeedStartup({
  directory,
  repository,
  logger,
  selectPackage = selectSeedPackage,
  preparePackage = prepareSeedPackage,
  validateComponents = validateSeedComponents,
  validateSchemas = validateSeedSchemas,
}) {
  for (const method of [
    'getSuccessfulMarker',
    'assertNoLegacySeedData',
    'preflight',
    'applyCatalogs',
    'applyBodies',
    'applyMarkets',
    'applyNpcs',
    'reconcileDerivedData',
    'getNavigationModels',
    'putSuccessfulMarker',
  ]) {
    if (typeof repository?.[method] !== 'function') {
      throw new Error(`Seed repository is missing ${method}`);
    }
  }
  const selected = await selectPackage(directory);
  const marker = await repository.getSuccessfulMarker();
  const seed = await preparePackage(selected.filePath, marker);
  if (seed.version !== selected.version) throw new Error('Selected seed package version changed');
  if (seed.status === 'current') {
    const navigationEvidence = assertSeedNavigationEvidence(marker?.navigationEvidence, seed);
    logger.info(`[seed] Package ${seed.version} is current`);
    return { status: 'current', version: seed.version, navigationEvidence };
  }
  if (seed.status !== 'apply' || !seed.components) {
    throw new Error('Seed package preparation returned an invalid state');
  }
  if (!marker) await repository.assertNoLegacySeedData();
  logger.info(`[seed] Validating package ${seed.version}`);
  const progress = (message) => logger.info(message);
  const data = await validateComponents(seed.components, progress);
  if (data.fieldPolicy.reviewStatus !== 'complete') {
    throw new Error('Seed package field policy review is incomplete; startup stopped');
  }
  await validateSchemas(data, seed.components.nonSolDelivery, progress);
  logger.info('[seed] Checking seed updates against MongoDB');
  await repository.preflight(data, seed);
  for (const [label, apply] of [
    ['catalogs', repository.applyCatalogs],
    ['celestial bodies', repository.applyBodies],
    ['markets', repository.applyMarkets],
    ['NPCs', repository.applyNpcs],
    ['derived data', repository.reconcileDerivedData],
  ]) {
    logger.info(`[seed] Applying ${label} for ${seed.version}`);
    await apply.call(repository, data, seed);
  }
  logger.info('[seed] Reading navigation evidence');
  const navigationEvidence = buildSeedNavigationEvidence(
    seed,
    await repository.getNavigationModels(data, seed, marker)
  );
  await repository.putSuccessfulMarker({
    packageId: seed.packageId,
    version: seed.version,
    manifestSha256: seed.manifestSha256,
    navigationEvidence,
    appliedAt: new Date().toISOString(),
  });
  logger.info(`[seed] Package ${seed.version} applied successfully`);
  return { status: 'applied', version: seed.version, navigationEvidence };
}

module.exports = { coordinateSeedStartup };
