'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { prepareCelestialSeedUpdate } = require('../src/db/service/seed-celestial-update');

function body() {
  return {
    id: 'planet-1',
    catalogId: 'planet-1',
    isCatalogBody: true,
    bodyType: 'planet',
    displayName: 'Old name',
    spatial: { solarSystemId: 'system-1', frame: 'barycentric', epochMs: 1 },
    motion: { speed: 5 },
    orbitalElements: { epoch: 'old' },
    physical: { estimatedMassKg: 0, estimatedDiameterM: null },
    state: 'active',
  };
}

test('celestial seed changes approved fields and fills null facts without overwriting gameplay', () => {
  const existing = body();
  const seed = body();
  seed.displayName = 'New name';
  seed.orbitalElements = { epoch: 'new' };
  seed.spatial.epochMs = 99;
  seed.motion = { speed: 9 };
  seed.physical = { estimatedMassKg: 100, estimatedDiameterM: 25 };
  seed.state = 'destroyed';
  assert.deepEqual(prepareCelestialSeedUpdate(existing, seed), {
    displayName: 'New name',
    'orbitalElements.epoch': 'new',
    'physical.estimatedDiameterM': 25,
  });

  assert.equal(existing.spatial.epochMs, 1);
});

test('planet seed fills missing classification and provenance while preserving gameplay', () => {
  const existing = body();
  existing.planetType = null;
  const seed = structuredClone(existing);
  seed.planetType = 'rocky';
  seed.universeMetadata = {
    schemaVersion: 'non-sol-universe-v1',
    provenance: {
      origin: 'unknown',
      sourceReferences: [],
      fieldSources: [
        { field: 'planetType', derivation: 'estimated', reference: 'planet-physical-family-v1',
          uncertainty: 'Modeled from radius.' },
      ],
    },
  };
  seed.state = 'destroyed';
  assert.deepEqual(prepareCelestialSeedUpdate(existing, seed), {
    planetType: 'rocky',
    'universeMetadata.schemaVersion': 'non-sol-universe-v1',
    'universeMetadata.provenance': seed.universeMetadata.provenance,
  });
  existing.planetType = 'hot-jupiter';
  assert.throws(() => prepareCelestialSeedUpdate(existing, seed), /planetType provenance conflicts/);
});

test('celestial orbit updates preserve unclassified nested fields', () => {
  const existing = body();
  existing.orbitalElements = { epoch: 'old', anchorBodyId: 'old-parent', custom: 'preserve' };
  const seed = structuredClone(existing);
  seed.orbitalElements = { epoch: 'new', custom: 'do not apply' };
  assert.deepEqual(prepareCelestialSeedUpdate(existing, seed), {
    'orbitalElements.epoch': 'new',
    'orbitalElements.anchorBodyId': null,
  });
  seed.orbitalElements = null;
  assert.throws(() => prepareCelestialSeedUpdate(existing, seed), /unclassified fields/);
});

test('celestial orbit updates include circumbinary metadata and clear it when removed', () => {
  const existing = body();
  existing.orbitalElements = { epoch: 'old', circumbinary: true, circumbinaryStarIds: ['a', 'b'] };
  const seed = structuredClone(existing);
  seed.orbitalElements = { epoch: 'old' };
  assert.deepEqual(prepareCelestialSeedUpdate(existing, seed), {
    'orbitalElements.circumbinary': false,
    'orbitalElements.circumbinaryStarIds': [],
  });
  seed.orbitalElements = { epoch: 'old', circumbinary: true, circumbinaryStarIds: ['a', 'c'] };
  assert.deepEqual(prepareCelestialSeedUpdate(existing, seed), {
    'orbitalElements.circumbinaryStarIds': ['a', 'c'],
  });
});

test('celestial seed rejects identity, frame and ownership conflicts', () => {
  const seed = body();
  seed.catalogId = 'different';
  assert.throws(() => prepareCelestialSeedUpdate(body(), seed), /identity or ownership/);
  seed.catalogId = 'planet-1';
  seed.spatial.frame = 'other';
  assert.throws(() => prepareCelestialSeedUpdate(body(), seed), /identity or ownership/);
  seed.spatial.frame = 'barycentric';
  seed.isCatalogBody = false;
  assert.throws(() => prepareCelestialSeedUpdate(body(), seed), /identity or ownership/);
});

test('celestial seed updates protected naming and authoritative source metadata, preserving lifecycle', () => {
  const existing = body();
  existing.universeMetadata = {
    schemaVersion: 'non-sol-universe-v1',
    provenance: {
      origin: 'hypothetical',
      sourceReferences: ['reference-1'],
      fieldSources: [{ field: 'displayName', derivation: 'authored', reference: 'reference-1' }],
      rationale: 'Seeded system',
    },
    generation: { generatorVersion: 'v1', seedKey: 'key-1', sourceSha256: 'a'.repeat(64) },
    naming: {
      preferredName: 'Old name',
      aliases: [],
      lane: 'protected',
      language: null,
      motivation: null,
      policyVersion: 'v1',
    },
    lifecycle: { status: 'active', retiredAt: null, reason: null },
  };
  const seed = structuredClone(existing);
  seed.displayName = 'New name';
  seed.universeMetadata.naming.preferredName = 'New name';
  seed.universeMetadata.provenance.fieldSources = [];
  seed.universeMetadata.generation.generatorVersion = 'v2';
  seed.universeMetadata.lifecycle = null;
  assert.deepEqual(prepareCelestialSeedUpdate(existing, seed), {
    displayName: 'New name',
    'universeMetadata.provenance': seed.universeMetadata.provenance,
    'universeMetadata.naming': seed.universeMetadata.naming,
  });
  seed.universeMetadata.generation.seedKey = 'key-2';
  assert.throws(() => prepareCelestialSeedUpdate(existing, seed), /metadata identity conflict/);
});

test('celestial seed does not discard unclassified metadata when replacing source metadata', () => {
  const existing = body();
  existing.universeMetadata = {
    schemaVersion: 'non-sol-universe-v1',
    provenance: { origin: 'catalog', sourceReferences: [], fieldSources: [], custom: 'preserve' },
  };
  const seed = structuredClone(existing);
  delete seed.universeMetadata.provenance.custom;
  assert.throws(() => prepareCelestialSeedUpdate(existing, seed), /metadata invalid/);
});
