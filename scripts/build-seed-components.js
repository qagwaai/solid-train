'use strict';

// Reads archived legacy placement projections from stdin and emits JSON.
// The caller supplies and verifies the archive; this process does not use MongoDB.
const {
  buildSol, buildCopperVale, buildLegacyMarkets, buildCatalogs,
} = require('./lib/seed-package-components');
const { buildJaxSeed } = require('../src/model/captain-seed');
const { SHIP_MARKET_CATALOG_BY_ID } = require('../src/model/ship-market-catalog');

async function main() {
  let input = '';
  for await (const chunk of process.stdin) input += chunk;
  if (process.argv[2] === 'jax') {
    const pod = SHIP_MARKET_CATALOG_BY_ID.get('scavenger-pod');
    process.stdout.write(JSON.stringify({
      bust: buildJaxSeed(JSON.parse(input)),
      transponder: pod.starterInventory.find((item) => item.itemType === 'transponder'),
    }));
    return;
  }
  const legacy = buildLegacyMarkets(JSON.parse(input));
  const sol = await buildSol();
  const copper = buildCopperVale();
  const catalogs = buildCatalogs();
  process.stdout.write(JSON.stringify({
    sol: { epoch: sol.epoch, bodies: sol.bodies, markets: sol.markets },
    npcs: { owners: sol.owners, busts: [...sol.busts, buildJaxSeed(sol.epoch)] },
    copperValeSeed: copper.seed,
    copperValeDensity: copper.density,
    legacyMarkets: legacy,
    stars: catalogs.stars,
    solarSystems: catalogs.systems,
  }));
}

if (require.main === module) {
  main().catch((error) => {
    console.error(error.stack || error.message);
    process.exitCode = 1;
  });
}
