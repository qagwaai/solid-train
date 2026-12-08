'use strict';

const { prepareSeedPackage } = require('../src/db/service/seed-package-manifest');
const { validateSeedComponents } = require('../src/db/service/seed-components-validation');
const { validateSeedSchemas } = require('../src/db/service/seed-schema-validation');

async function main() {
  const filePath = process.argv[2];
  if (!filePath || process.argv.length !== 3) {
    throw new Error('Usage: node scripts/validate-seed-package.js <package.zip>');
  }
  const seed = await prepareSeedPackage(filePath, null);
  const progress = (message) => console.log(message);
  const data = await validateSeedComponents(seed.components, progress);
  if (data.fieldPolicy.reviewStatus !== 'complete') {
    throw new Error('Seed package field policy review is incomplete');
  }
  await validateSeedSchemas(data, seed.components.nonSolDelivery, progress);
  console.log(`Validated seed package ${seed.version} without database access`);
}

main().catch((error) => {
  console.error(`Seed package validation failed: ${error.stack || error.message}`);
  process.exitCode = 1;
});
