'use strict';

const EARTH_RADIUS_KM = 6371;
const POLICY = 'planet-physical-family-v1';
const SOL_FAMILIES = Object.freeze({
  'sol-mercury': 'rocky',
  'sol-venus': 'rocky',
  'sol-earth': 'rocky',
  'sol-mars': 'rocky',
  'sol-jupiter': 'gas-giant',
  'sol-saturn': 'gas-giant',
  'sol-uranus': 'ice-giant',
  'sol-neptune': 'ice-giant',
});

function classifySeedPlanet(body) {
  if (body.bodyType !== 'planet') return body;

  const result = structuredClone(body);
  if (!result.universeMetadata) {
    result.universeMetadata = {
      schemaVersion: 'non-sol-universe-v1',
      provenance: { origin: 'unknown', sourceReferences: [], fieldSources: [] },
    };
  }
  const fields = result.universeMetadata.provenance.fieldSources;
  const fieldFor = (name) => fields.find((entry) => entry.field === name);
  if (!fieldFor('surfaceArchetype')) {
    fields.push({
      field: 'surfaceArchetype',
      derivation: 'unknown',
      reference: null,
      uncertainty: 'The original appearance decision is not recorded.',
    });
  }

  if (result.planetType != null) {
    if (typeof result.planetType !== 'string' || !result.planetType.trim()) {
      throw new Error(`Invalid existing planetType: ${result.id}`);
    }
    if (!fieldFor('planetType')) {
      fields.push({
        field: 'planetType',
        derivation: 'unknown',
        reference: null,
        uncertainty: 'The original physical classification decision is not recorded.',
      });
    }
    return result;
  }
  if (fieldFor('planetType')) {
    throw new Error(`Missing planetType has existing provenance: ${result.id}`);
  }

  const radiusKm = result.physicalCatalog?.meanRadiusKm;
  let family;
  let uncertainty;
  if (result.spatial?.solarSystemId === 'sol' && Object.hasOwn(SOL_FAMILIES, result.id)) {
    family = SOL_FAMILIES[result.id];
    uncertainty = 'Curated Sol planet family; this category does not establish surface composition.';
  } else if (typeof radiusKm === 'number' && Number.isFinite(radiusKm) && radiusKm > 0) {
    const radiusEarth = radiusKm / EARTH_RADIUS_KM;
    family =
      radiusEarth < 2
        ? 'rocky'
        : radiusEarth < 4
          ? 'sub-neptune'
          : radiusEarth < 6
            ? 'ice-giant'
            : 'gas-giant';
    uncertainty =
      'Game model based on physicalCatalog.meanRadiusKm; radius alone does not establish composition.';
  } else {
    family = 'unclassified';
    uncertainty = 'No positive finite physicalCatalog.meanRadiusKm is available.';
  }
  result.planetType = family;
  fields.push({
    field: 'planetType',
    derivation: family === 'unclassified' ? 'unknown' : 'estimated',
    reference: POLICY,
    uncertainty,
  });
  return result;
}

module.exports = { classifySeedPlanet, POLICY };
