'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { navigationFixture } = require('../test-support/navigation-test-helpers');
const {
  BASIS_ID,
  MODEL_ID,
  celestialSeedModelRevision,
  getNavigationStateAsync,
  marketSeedModelRevision,
  preparePurchasedNavigationPlacementAsync,
} = require('../src/handlers/context/navigation-state-service');
const { PLACEMENT_RULE, shipRevision } = require('../src/model/navigation-placement');
const { computeRelativeOrbitPositionKm } = require('../src/handlers/context/orbital-math');
const {
  computeAbsolutePositionKm,
} = require('../src/model/solar-system-celestial-seed');
const { SOL_SYSTEM_CATALOG } = require('../src/model/sol-system-catalog');

function useOfflinePersistence(ctx) {
  ctx.databaseService = {
    async getCharacters(playerName) {
      return ctx.charactersByPlayer.get(ctx.normalizePlayerName(playerName)) || [];
    },
    async getCelestialBodies({ solarSystemId }) {
      return [...ctx.celestialBodiesById.values()].filter(
        (body) => body.spatial?.solarSystemId === solarSystemId
      );
    },
    async getMarkets({ solarSystemId }) {
      return [...ctx.marketsByKey.values()].filter(
        (market) => market.solarSystemId === solarSystemId
      );
    },
  };
}

function attachCommittedModelEvidence(ctx) {
  ctx.committedSeedModelEvidence = {
    status: 'committed',
    packageId: 'stellar-universe',
    version: '1.0.0',
    manifestSha256: 'a'.repeat(64),
    celestialModels: Object.fromEntries(
      [...ctx.celestialBodiesById].map(([id, body]) => [id, celestialSeedModelRevision(body)])
    ),
    marketModels: Object.fromEntries(
      [...ctx.marketsByKey.values()].map((market) => [
        market.marketId,
        marketSeedModelRevision(market),
      ])
    ),
  };
}

async function installPersistedPlacement(fixture) {
  const { ctx, ship, request } = fixture;
  useOfflinePersistence(ctx);
  const prepared = await preparePurchasedNavigationPlacementAsync(
    ctx,
    request.playerName,
    'sol-mars-orbit',
    'sol',
    ship.spatial.epochMs
  );
  assert.equal(prepared.status, 'supported');
  assert.match(prepared.sourceModelRevision, /^[a-f0-9]{64}$/);
  assert.equal(prepared.sourceHostBodyId, 'sol-mars');
  ship.navigationPlacement = {
    version: 1,
    status: 'committed',
    lineageId: 'offline-seed-update-test-lineage',
    shipId: ship.id,
    coordinateBasisId: BASIS_ID,
    evaluationModelId: MODEL_ID,
    placementRule: PLACEMENT_RULE,
    transactionId: 'offline-seed-update-test-transaction',
    sourceMarketId: 'sol-mars-orbit',
    sourceHostBodyId: prepared.sourceHostBodyId,
    sourceModelRevision: prepared.sourceModelRevision,
    shipRevision: shipRevision(ship),
    epochMs: ship.spatial.epochMs,
    issuedAt: '2026-11-28T00:00:00.000Z',
  };
}

function mutateApprovedModels(fixture) {
  const source = fixture.markets.find((market) => market.marketId === 'sol-mars-orbit');
  const destination = fixture.markets.find((market) => market.marketId === 'sol-pluto-orbit');
  const earth = fixture.bodies.find((body) => body.id === 'sol-earth');
  source.trajectory.orbit.semiMajorAxisKm += 250;
  destination.trajectory.orbit.semiMajorAxisKm += 125;
  earth.orbitalElements.semiMajorAxisKm += 100000;
  return { source, destination, earth };
}

test('versioned persisted orbit updates drive navigation while preserving existing snapshots', async () => {
  const fixture = await navigationFixture('sol-mars-orbit');
  await installPersistedPlacement(fixture);
  const oldShipSpatial = structuredClone(fixture.ship.spatial);
  const sourceSnapshot = structuredClone(fixture.source.spatial);
  const destinationSnapshot = structuredClone(
    fixture.markets.find((market) => market.marketId === 'sol-pluto-orbit').spatial
  );
  const { source, destination, earth } = mutateApprovedModels(fixture);
  attachCommittedModelEvidence(fixture.ctx);
  fixture.ctx.versionedSeeding = true;
  const epoch = fixture.ship.spatial.epochMs;
  const catalogById = new Map(SOL_SYSTEM_CATALOG.map((entry) => [entry.id, entry]));
  const expectedPlutoHost = computeAbsolutePositionKm(
    catalogById.get('sol-pluto'),
    epoch,
    new Map(),
    catalogById
  );
  const expectedDestinationOffset = computeRelativeOrbitPositionKm(
    fixture.ctx,
    destination.trajectory.orbit,
    new Date(epoch).toISOString()
  );

  const result = await getNavigationStateAsync(fixture.ctx, 'FixturePilot', 'sol', {
    shipId: fixture.ship.id,
    destinationMarketId: destination.marketId,
    candidateBodyId: earth.id,
  });

  assert.equal(
    result.navigationState.status,
    'supported',
    JSON.stringify({ state: result.navigationState, placement: fixture.ship.navigationPlacement })
  );
  assert.deepEqual(fixture.ship.spatial, oldShipSpatial);
  assert.deepEqual(source.spatial, sourceSnapshot);
  assert.deepEqual(destination.spatial, destinationSnapshot);
  assert.equal(result.navigationState.departure.positionKm.x, oldShipSpatial.positionKm.x);
  assert.equal(result.navigationState.destination.hostBodyId, 'sol-pluto');
  assert.equal(
    result.navigationState.destination.orbitalReferenceEpoch,
    destination.trajectory.orbit.epoch
  );
  assert.deepEqual(
    result.navigationState.candidates[0].positionKm,
    computeRelativeOrbitPositionKm(
      fixture.ctx,
      earth.orbitalElements,
      new Date(epoch).toISOString()
    )
  );
  assert.deepEqual(result.navigationState.destination.positionKm, {
    x: expectedPlutoHost.x + expectedDestinationOffset.x,
    y: expectedPlutoHost.y + expectedDestinationOffset.y,
    z: expectedPlutoHost.z + expectedDestinationOffset.z,
  });
  assert.notDeepEqual(
    result.navigationState.destination.positionKm,
    destinationSnapshot.positionKm
  );
  assert.ok(source.trajectory.orbit.semiMajorAxisKm > 3800);
});

test('versioned persisted updates still reject invalid relationships, geometry, and finite data', async () => {
  for (const [corrupt, reason] of [
    [({ earth }) => (earth.parentBodyId = 'sol-jupiter'), 'SOURCE_UNVERIFIED'],
    [({ destination }) => (destination.parentCelestialBodyId = 'sol-earth'), 'STATION_HOST_UNVERIFIED'],
    [({ earth }) => (earth.orbitalElements.semiMajorAxisKm = Number.POSITIVE_INFINITY), 'EVALUATION_UNSUPPORTED'],
    [({ destination }) => (destination.trajectory.orbit.semiMajorAxisKm = 1000), 'STATION_PLACEMENT_UNSUPPORTED'],
    [({ destination }) => (destination.spatial.positionKm.x = Number.NaN), 'POSITION_INVALID'],
  ]) {
    const fixture = await navigationFixture('sol-mars-orbit');
    await installPersistedPlacement(fixture);
    const changed = mutateApprovedModels(fixture);
    corrupt(changed);
    attachCommittedModelEvidence(fixture.ctx);
    fixture.ctx.versionedSeeding = true;
    const result = await getNavigationStateAsync(fixture.ctx, 'FixturePilot', 'sol', {
      shipId: fixture.ship.id,
      destinationMarketId: 'sol-pluto-orbit',
      candidateBodyId: 'sol-earth',
    });
    assert.equal(result.navigationState.status, 'unsupported');
    assert.equal(result.navigationState.reason, reason);
  }
});

test('without the successful versioned-seeding flag, changed celestial models remain rejected', async () => {
  const fixture = await navigationFixture('sol-mars-orbit');
  fixture.bodies.find((body) => body.id === 'sol-earth').orbitalElements.semiMajorAxisKm += 100000;

  const result = await getNavigationStateAsync(fixture.ctx, 'FixturePilot', 'sol', {
    shipId: fixture.ship.id,
    destinationMarketId: 'sol-pluto-orbit',
    candidateBodyId: 'sol-earth',
  });

  assert.equal(result.navigationState.status, 'unsupported');
  assert.equal(result.navigationState.reason, 'SOURCE_UNVERIFIED');
});

test('a later valid-looking mutation cannot supersede committed model evidence', async () => {
  const fixture = await navigationFixture('sol-mars-orbit');
  await installPersistedPlacement(fixture);
  const { source } = mutateApprovedModels(fixture);
  attachCommittedModelEvidence(fixture.ctx);
  fixture.ctx.versionedSeeding = true;
  source.trajectory.orbit.semiMajorAxisKm += 10;

  const result = await getNavigationStateAsync(fixture.ctx, 'FixturePilot', 'sol', {
    shipId: fixture.ship.id,
    destinationMarketId: 'sol-pluto-orbit',
  });

  assert.equal(result.navigationState.status, 'unsupported');
  assert.equal(result.navigationState.reason, 'SOURCE_UNVERIFIED');
});

test('versioned navigation fails closed when committed model evidence is absent', async () => {
  const fixture = await navigationFixture('sol-mars-orbit');
  await installPersistedPlacement(fixture);
  fixture.ctx.versionedSeeding = true;

  const result = await getNavigationStateAsync(fixture.ctx, 'FixturePilot', 'sol', {
    shipId: fixture.ship.id,
    destinationMarketId: 'sol-pluto-orbit',
  });

  assert.equal(result.navigationState.status, 'unsupported');
  assert.equal(result.navigationState.reason, 'SOURCE_UNVERIFIED');
});

test('versioned station evaluation accepts validated circular orbits; legacy remains exact-model gated', async () => {
  const versioned = await navigationFixture('sol-mars-orbit');
  await installPersistedPlacement(versioned);
  const { destination } = mutateApprovedModels(versioned);
  destination.trajectory.orbit.orbitType = 'circular';
  destination.trajectory.orbit.eccentricity = 0;
  attachCommittedModelEvidence(versioned.ctx);
  versioned.ctx.versionedSeeding = true;
  const supported = await getNavigationStateAsync(versioned.ctx, 'FixturePilot', 'sol', {
    shipId: versioned.ship.id,
    destinationMarketId: destination.marketId,
  });
  assert.equal(supported.navigationState.status, 'supported');

  const legacy = await navigationFixture('sol-mars-orbit');
  const legacyDestination = legacy.markets.find(
    (market) => market.marketId === 'sol-pluto-orbit'
  );
  legacyDestination.trajectory.orbit.orbitType = 'circular';
  legacyDestination.trajectory.orbit.eccentricity = 0;
  const unsupported = await getNavigationStateAsync(legacy.ctx, 'FixturePilot', 'sol', {
    shipId: legacy.ship.id,
    destinationMarketId: legacyDestination.marketId,
  });
  assert.equal(unsupported.navigationState.status, 'unsupported');
  assert.equal(unsupported.navigationState.reason, 'STATION_HOST_UNVERIFIED');
});
