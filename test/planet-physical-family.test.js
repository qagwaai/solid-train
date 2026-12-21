'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { classifySeedPlanet, POLICY } = require('../src/model/planet-physical-family');
const { assertUniverseMetadata } = require('../src/model/celestial-universe-metadata');
const { validateCelestialBody } = require('../src/model/celestial-body-validation');
const { createCelestialBody } = require('../test-support/message-handler-test-helpers');

function planet(radiusEarth) {
  return {
    id: 'planet-1',
    bodyType: 'planet',
    surfaceArchetype: 'lava',
    planetType: null,
    spatial: { solarSystemId: 'system-1' },
    physicalCatalog: { meanRadiusKm: radiusEarth == null ? null : radiusEarth * 6371 },
  };
}

test('physical family uses radius boundaries without changing appearance or inputs', () => {
  for (const [radius, expected] of [
    [1.999, 'rocky'],
    [2, 'sub-neptune'],
    [4, 'ice-giant'],
    [6, 'gas-giant'],
  ]) {
    const input = planet(radius);
    const result = classifySeedPlanet(input);
    assert.equal(result.planetType, expected);
    assert.equal(result.surfaceArchetype, 'lava');
    assert.equal(input.planetType, null);
    assert.equal(result.universeMetadata.provenance.origin, 'unknown');
    assert.deepEqual(result.universeMetadata.provenance.fieldSources.map((x) => x.derivation),
      ['unknown', 'estimated']);
    assert.equal(result.universeMetadata.provenance.fieldSources[1].reference, POLICY);
    assertUniverseMetadata(result);
  }
});

test('known Sol families and existing classifications are preserved', () => {
  const neptune = planet(3.86);
  neptune.id = 'sol-neptune';
  neptune.spatial.solarSystemId = 'sol';
  assert.equal(classifySeedPlanet(neptune).planetType, 'ice-giant');
  const existing = planet(3);
  existing.planetType = 'hot-jupiter';
  const result = classifySeedPlanet(existing);
  assert.equal(result.planetType, 'hot-jupiter');
  assert.equal(result.universeMetadata.provenance.fieldSources[1].derivation, 'unknown');
});

test('unusable radius is explicitly unclassified with a reason', () => {
  const result = classifySeedPlanet(planet(null));
  assert.equal(result.planetType, 'unclassified');
  const source = result.universeMetadata.provenance.fieldSources[1];
  assert.equal(source.derivation, 'unknown');
  assert.match(source.uncertainty, /No positive finite/);
  assertUniverseMetadata(result);
  source.uncertainty = null;
  assert.throws(() => assertUniverseMetadata(result), /unknown provenance reason/);
});

test('canonical body schema requires a reason for unclassified planets', () => {
  const input = createCelestialBody({ bodyType: 'planet', surfaceArchetype: 'rocky' });
  const result = classifySeedPlanet(input);
  assert.equal(validateCelestialBody(result), true);
  result.universeMetadata.provenance.fieldSources[1].uncertainty = null;
  assert.equal(validateCelestialBody(result), false);
  delete result.universeMetadata;
  assert.equal(validateCelestialBody(result), false);
});

test('existing field sources and non-planets are preserved', () => {
  const input = planet(1);
  input.universeMetadata = {
    schemaVersion: 'non-sol-universe-v1',
    provenance: {
      origin: 'hypothetical',
      sourceReferences: ['source'],
      fieldSources: [{ field: 'surfaceArchetype', derivation: 'estimated', reference: 'source' }],
      rationale: 'Seeded',
    },
    generation: { generatorVersion: 'v1', seedKey: 'key', sourceSha256: 'a'.repeat(64) },
  };
  const result = classifySeedPlanet(input);
  assert.deepEqual(result.universeMetadata.provenance.fieldSources[0],
    input.universeMetadata.provenance.fieldSources[0]);
  assertUniverseMetadata(result);
  const moon = { id: 'moon', bodyType: 'moon' };
  assert.equal(classifySeedPlanet(moon), moon);
});

test('unknown origins cannot authorize retirement', () => {
  const body = classifySeedPlanet(planet(1));
  body.isCatalogBody = true;
  body.universeMetadata.generation = {
    generatorVersion: 'v1',
    seedKey: 'key',
    sourceSha256: 'a'.repeat(64),
  };
  body.universeMetadata.lifecycle = {
    status: 'retired',
    retiredAt: '2026-12-08T00:00:00Z',
    reason: 'test',
  };
  assert.throws(() => assertUniverseMetadata(body), /Only generated/);
});
