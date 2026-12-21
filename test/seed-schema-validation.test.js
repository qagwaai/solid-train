'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { CelestialBody, Market } = require('../src/db/models');
const { buildSol } = require('../scripts/lib/seed-package-components');
const { validateSeedDocument } = require('../src/db/service/seed-schema-validation');

test('seed schema validation rejects invalid market records before writing', async () => {
  const { markets } = await buildSol();
  const market = markets[0];
  await assert.doesNotReject(validateSeedDocument(Market, market, market.marketId));
  const invalid = { ...market, inventory: [{ ...market.inventory[0], stock: -1 }] };
  await assert.rejects(validateSeedDocument(Market, invalid, invalid.marketId), /Invalid Market/);
});

test('seed schema validation also applies canonical celestial rules', async () => {
  const { bodies } = await buildSol();
  const body = bodies.find((entry) => entry.orbitalElements);
  await assert.doesNotReject(validateSeedDocument(CelestialBody, body, body.id));
  const invalid = { ...body, orbitalElements: { ...body.orbitalElements, eccentricity: 1.1 } };
  await assert.rejects(
    validateSeedDocument(CelestialBody, invalid, invalid.id),
    /Invalid canonical celestial/
  );
});

test('seed source metadata survives Mongo model casting', async () => {
  const { bodies, markets } = await buildSol();
  const body = bodies.find((entry) => entry.orbitalElements);
  const seededBody = {
    ...body,
    orbitalElements: {
      ...body.orbitalElements,
      circumbinary: true,
      circumbinaryStarIds: ['star-a', 'star-b'],
    },
  };
  const market = {
    ...markets[0],
    provenance: { origin: 'hypothetical', policyVersion: 'v1' },
  };
  await validateSeedDocument(CelestialBody, seededBody, seededBody.id);
  await validateSeedDocument(Market, market, market.marketId);
  assert.deepEqual(new CelestialBody(seededBody).toObject().orbitalElements.circumbinaryStarIds, [
    'star-a', 'star-b',
  ]);
  assert.deepEqual(new Market(market).toObject().provenance, market.provenance);
});
