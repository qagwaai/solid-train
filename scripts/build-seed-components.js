'use strict';

// Reads archived legacy placement projections from stdin and emits JSON.
// The caller supplies and verifies the archive; this process does not use MongoDB.
const {
  buildSol, buildCopperVale, buildLegacyMarkets, buildCatalogs,
} = require('./lib/seed-package-components');

async function main() {
  let input = '';
  for await (const chunk of process.stdin) input += chunk;
  const legacy = buildLegacyMarkets(JSON.parse(input));
  const sol = await buildSol();
  const copper = buildCopperVale();
  const catalogs = buildCatalogs();
  process.stdout.write(JSON.stringify({
    sol: { epoch: sol.epoch, bodies: sol.bodies, markets: sol.markets },
    npcs: { owners: sol.owners, busts: sol.busts },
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
