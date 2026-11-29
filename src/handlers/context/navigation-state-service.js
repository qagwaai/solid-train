'use strict';

const {
  BASIS_ID,
  MODEL_ID,
  PLACEMENT_RULE,
  revision,
  shipRevision,
} = require('../../model/navigation-placement');
const { SOL_SYSTEM_CATALOG } = require('../../model/sol-system-catalog');
const { computeAbsolutePositionKm } = require('../../model/solar-system-celestial-seed');
const { buildSeededMarketsForSolarSystem } = require('../../model/solar-system-market-seed');
const { normalizeStationPlacement } = require('../../model/station-placement');
const { STARTER_RULE, starterPosition } = require('../../model/starter-belt');
const {
  computeRelativeOrbitPositionKm,
  computeRelativeOrbitPositionAtEpochMs,
} = require('./orbital-math');
const {
  PredictionError,
  keplerSpeedBound,
  keplerChainSpeedBound,
  predictNavigation,
} = require('./navigation-prediction-service');

const MIN_EPOCH_MS = Date.parse('2000-01-01T00:00:00.000Z');
const MAX_EPOCH_MS = Date.parse('2100-01-01T00:00:00.000Z');
const POSITION_TOLERANCE_KM = 0.001;
const CATALOG = new Map(SOL_SYSTEM_CATALOG.map((entry) => [entry.id, entry]));
const STATIONS = new Map(
  buildSeededMarketsForSolarSystem('sol')
    .filter((entry) => entry.siteType === 'station')
    .map((entry) => [entry.marketId, entry])
);
const placements = new WeakMap();
const ORBIT_NUMBERS = [
  'semiMajorAxisKm',
  'eccentricity',
  'inclinationDeg',
  'longitudeOfAscendingNodeDeg',
  'argumentOfPeriapsisDeg',
  'meanAnomalyAtEpochDeg',
  'orbitalPeriodSec',
];

class NavigationUnsupportedError extends Error {
  constructor(reason, message) {
    super(message);
    this.reason = reason;
  }
}

function reject(reason, message) {
  throw new NavigationUnsupportedError(reason, message);
}

function validEpoch(epochMs) {
  return Number.isSafeInteger(epochMs) && epochMs >= MIN_EPOCH_MS && epochMs < MAX_EPOCH_MS;
}

function vector(value) {
  return value && ['x', 'y', 'z'].every((axis) => Number.isFinite(value[axis]));
}

function assertSpatial(spatial) {
  if (!spatial || spatial.solarSystemId !== 'sol' || spatial.frame !== 'barycentric') {
    reject('SYSTEM_MISMATCH', 'A source is not in the supported Sol game-coordinate system');
  }
  if (!validEpoch(spatial.epochMs)) {
    reject(
      'POSITION_EPOCH_UNSUPPORTED',
      'Position epochs must be integer milliseconds in [2000, 2100)'
    );
  }
  if (!vector(spatial.positionKm))
    reject('POSITION_INVALID', 'A position is not a finite km vector');
}

function assertOrbit(orbit, station = false, allowCircularStation = false) {
  if (
    !orbit ||
    !ORBIT_NUMBERS.every((key) => Number.isFinite(orbit[key])) ||
    !Number.isFinite(Date.parse(orbit.epoch)) ||
    orbit.semiMajorAxisKm <= 0 ||
    orbit.eccentricity < 0 ||
    orbit.eccentricity > (station ? 0.99 : 0.999) ||
    Math.abs(orbit.orbitalPeriodSec) < 1 ||
    (station && orbit.orbitalPeriodSec < 1)
  ) {
    reject(
      'EVALUATION_UNSUPPORTED',
      'The source lacks supported finite elliptical orbital elements'
    );
  }
  if (
    station &&
    allowCircularStation &&
    (!['elliptical', 'circular'].includes(orbit.orbitType) ||
      typeof orbit.anchorBodyId !== 'string' ||
      !orbit.anchorBodyId.trim() ||
      (orbit.orbitType === 'circular' && orbit.eccentricity !== 0))
  ) {
    reject(
      'EVALUATION_UNSUPPORTED',
      'The station trajectory must be a supported circular or elliptical orbit'
    );
  }
}

function celestialSeedModelRevision(body) {
  return revision({
    id: body?.id,
    catalogId: body?.catalogId,
    catalogIdentity: body?.catalogIdentity ?? null,
    isCatalogBody: body?.isCatalogBody,
    sourceScanId: body?.sourceScanId,
    createdByCharacterId: body?.createdByCharacterId,
    bodyType: body?.bodyType,
    parentBodyId: body?.parentBodyId ?? null,
    orbitalElements: body?.orbitalElements ?? null,
    spatial: {
      solarSystemId: body?.spatial?.solarSystemId,
      frame: body?.spatial?.frame,
    },
  });
}

function marketSeedModelRevision(market) {
  return revision({
    marketId: market?.marketId,
    solarSystemId: market?.solarSystemId,
    siteType: market?.siteType,
    parentCelestialBodyId: market?.parentCelestialBodyId ?? null,
    stationPlacement: market?.stationPlacement ?? null,
    trajectory: market?.trajectory ?? null,
    spatial: {
      solarSystemId: market?.spatial?.solarSystemId,
      frame: market?.spatial?.frame,
    },
  });
}

function assertEvidenceMap(value, label) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    reject('SOURCE_UNVERIFIED', `Committed seed evidence is missing ${label} model revisions`);
  }
  for (const [id, digest] of Object.entries(value)) {
    if (!id || typeof digest !== 'string' || !/^[a-f0-9]{64}$/.test(digest)) {
      reject('SOURCE_UNVERIFIED', `Committed seed evidence has an invalid ${label} revision`);
    }
  }
}

/**
 * Coordinator evidence contract (no event timestamp is a trust signal):
 * {
 *   status: 'committed', packageId, version, manifestSha256,
 *   celestialModels: { [id]: celestialSeedModelRevision(committedBody) },
 *   marketModels: { [marketId]: marketSeedModelRevision(committedMarket) }
 * }
 * Attach this only after validated models and the successful package marker
 * have both been committed. The projections exclude spatial.positionKm and
 * spatial.epochMs; orbital/trajectory reference epochs remain committed model data.
 */
function committedSeedModelEvidence(ctx) {
  if (ctx.versionedSeeding !== true) return null;
  const evidence = ctx.committedSeedModelEvidence;
  if (
    !ctx.databaseService ||
    !evidence ||
    evidence.status !== 'committed' ||
    typeof evidence.packageId !== 'string' ||
    !evidence.packageId.trim() ||
    typeof evidence.version !== 'string' ||
    !evidence.version.trim() ||
    typeof evidence.manifestSha256 !== 'string' ||
    !/^[a-f0-9]{64}$/.test(evidence.manifestSha256)
  ) {
    reject(
      'SOURCE_UNVERIFIED',
      'Versioned navigation requires committed package model evidence and database-backed sources'
    );
  }
  assertEvidenceMap(evidence.celestialModels, 'celestial');
  assertEvidenceMap(evidence.marketModels, 'market');
  return evidence;
}

function assertCommittedModel(evidence, collection, id, actualRevision, label) {
  if (
    !evidence ||
    !Object.hasOwn(evidence[collection] || {}, id) ||
    evidence[collection][id] !== actualRevision
  ) {
    reject(
      'SOURCE_UNVERIFIED',
      `Persisted ${label} '${id}' does not match committed seed model evidence`
    );
  }
}

function samePosition(left, right) {
  return Math.hypot(left.x - right.x, left.y - right.y, left.z - right.z) <= POSITION_TOLERANCE_KM;
}

function add(left, right) {
  const result = { x: left.x + right.x, y: left.y + right.y, z: left.z + right.z };
  if (!vector(result)) reject('POSITION_INVALID', 'Evaluated position is not finite');
  return result;
}

function registry(ctx) {
  let entries = placements.get(ctx);
  if (!entries) {
    entries = new Map();
    placements.set(ctx, entries);
  }
  return entries;
}

function placementKey(playerName, shipId) {
  return JSON.stringify([playerName.toLowerCase(), shipId]);
}

function revokeNavigationPlacements(ctx, playerName, shipIds) {
  const entries = placements.get(ctx);
  if (entries) {
    for (const shipId of shipIds) entries.set(placementKey(playerName, shipId), {});
  }
}

async function capture(ctx, playerName) {
  const db = ctx.databaseService;
  const [characters, bodies, markets] = db
    ? await Promise.all([
        db.getCharacters(playerName),
        db.getCelestialBodies({ solarSystemId: 'sol' }),
        db.getMarkets({ solarSystemId: 'sol' }),
      ])
    : [
        ctx.charactersByPlayer.get(ctx.normalizePlayerName(playerName)) || [],
        [...ctx.celestialBodiesById.values()].filter(
          (body) => body.spatial?.solarSystemId === 'sol'
        ),
        [...ctx.marketsByKey.values()].filter((market) => market.solarSystemId === 'sol'),
      ];
  if (![characters, bodies, markets].every(Array.isArray)) {
    throw new Error('Navigation source reads did not return arrays');
  }
  return structuredClone({ characters, bodies, markets });
}

function ownedShip(ctx, snapshot, playerName, shipId) {
  const player = ctx.getPlayer(playerName);
  const matches = snapshot.characters.flatMap((character) =>
    (character.ships || [])
      .filter((ship) => ship.id === shipId)
      .map((ship) => ({ ship, characterId: character.id }))
  );
  if (matches.length !== 1)
    reject('SHIP_NOT_OWNED', 'The departure ship is not uniquely owned by this player');
  const { ship, characterId } = matches[0];
  if (
    ship.ownership?.ownerType !== 'player-character' ||
    ship.ownership.playerId !== player.playerId ||
    ship.ownership.characterId !== characterId
  ) {
    reject('SHIP_NOT_OWNED', 'The departure ship lacks matching player-character ownership');
  }
  return ship;
}

function evaluator(ctx, snapshot, targetEpochMs) {
  const seedEvidence = committedSeedModelEvidence(ctx);
  const versionedSeeds = Boolean(seedEvidence);
  const bodies = new Map();
  const modelCatalog = new Map(CATALOG);
  for (const body of snapshot.bodies) {
    if (bodies.has(body.id)) reject('SOURCE_UNVERIFIED', 'Duplicate celestial source identities');
    bodies.set(body.id, body);
  }
  if (versionedSeeds) {
    for (const [id, entry] of CATALOG) {
      const body = bodies.get(id);
      if (!body) continue;
      modelCatalog.set(id, {
        ...entry,
        bodyType: body.bodyType,
        parentBodyId: body.parentBodyId || null,
        orbit: body.orbitalElements ? { ...body.orbitalElements } : null,
        positionKmAtTimestamp: undefined,
      });
    }
  }
  const validated = new Set();
  const dependencies = new Map();
  const positionCache = new Map();
  function verify(id, visiting = new Set()) {
    if (validated.has(id)) return;
    if (visiting.has(id)) reject('SOURCE_UNVERIFIED', 'A celestial parent cycle is unsupported');
    const entry = CATALOG.get(id);
    const body = bodies.get(id);
    if (
      !entry ||
      !body ||
      typeof entry.positionKmAtTimestamp === 'function' ||
      !['star', 'planet', 'moon', 'dwarf-planet', 'tno'].includes(entry.bodyType)
    ) {
      reject(
        'EVALUATION_UNSUPPORTED',
        `Celestial source '${id}' is unavailable or outside the elliptical Sol model`
      );
    }
    assertSpatial(body.spatial);
    if (
      (!versionedSeeds && body.bodyType !== entry.bodyType) ||
      (!versionedSeeds && body.parentBodyId !== entry.parentBodyId) ||
      body.catalogId !== id ||
      body.isCatalogBody !== true ||
      body.sourceScanId !== 'catalog' ||
      body.createdByCharacterId !== 'system-catalog' ||
      body.state !== 'active'
    ) {
      reject(
        'SOURCE_UNVERIFIED',
        `Celestial source '${id}' is not a supported active catalog record`
      );
    }
    if (versionedSeeds) {
      assertCommittedModel(
        seedEvidence,
        'celestialModels',
        id,
        celestialSeedModelRevision(body),
        'celestial'
      );
    }
    if (versionedSeeds) {
      if (
        !['star', 'planet', 'moon', 'dwarf-planet', 'tno'].includes(body.bodyType) ||
        !Object.hasOwn(body, 'parentBodyId') ||
        (body.parentBodyId !== null && typeof body.parentBodyId !== 'string') ||
        (id === 'sol-sun' && body.parentBodyId !== null) ||
        (id !== 'sol-sun' && body.parentBodyId === null) ||
        (body.parentBodyId != null &&
          (typeof body.parentBodyId !== 'string' ||
            body.parentBodyId === id ||
            !CATALOG.has(body.parentBodyId)))
      ) {
        reject('SOURCE_UNVERIFIED', `Celestial source '${id}' has an unsupported parent or type`);
      }
      if (id === 'sol-sun') {
        if (body.orbitalElements != null) {
          reject('EVALUATION_UNSUPPORTED', 'The Sol root source cannot have an orbital model');
        }
      } else if (body.orbitalElements) {
        assertOrbit(body.orbitalElements);
      } else {
        reject('EVALUATION_UNSUPPORTED', `Celestial source '${id}' has no supported orbital model`);
      }
    } else if (entry.orbit) {
      assertOrbit(body.orbitalElements);
      const expectedAnchor =
        CATALOG.get(entry.parentBodyId)?.bodyType === 'star' ? null : entry.parentBodyId;
      if (
        [...ORBIT_NUMBERS, 'epoch'].some((key) => body.orbitalElements[key] !== entry.orbit[key]) ||
        (body.orbitalElements.anchorBodyId || null) !== expectedAnchor
      ) {
        reject(
          'SOURCE_UNVERIFIED',
          `Celestial source '${id}' does not match the bundled coordinate model`
        );
      }
    } else if (id !== 'sol-sun' || body.orbitalElements != null) {
      reject('EVALUATION_UNSUPPORTED', `Celestial source '${id}' has no supported orbital model`);
    }
    visiting.add(id);
    const parentBodyId = versionedSeeds ? body.parentBodyId : entry.parentBodyId;
    if (parentBodyId) verify(parentBodyId, visiting);
    visiting.delete(id);
    if (versionedSeeds && body.orbitalElements) {
      const parent = parentBodyId ? bodies.get(parentBodyId) : null;
      const expectedAnchor = parent?.bodyType === 'star' ? null : parentBodyId || null;
      if ((body.orbitalElements.anchorBodyId || null) !== expectedAnchor) {
        reject('SOURCE_UNVERIFIED', `Celestial source '${id}' has an inconsistent orbital host`);
      }
    }
    const expected = computeAbsolutePositionKm(
      modelCatalog.get(id),
      body.spatial.epochMs,
      new Map(),
      modelCatalog
    );
    if (!vector(expected) || (!versionedSeeds && !samePosition(expected, body.spatial.positionKm))) {
      reject(
        'SOURCE_UNVERIFIED',
        `Celestial source '${id}' does not match its stored position epoch`
      );
    }
    dependencies.set(id, body);
    validated.add(id);
  }
  function bodyPosition(id) {
    verify(id);
    const positionKm = computeAbsolutePositionKm(
      modelCatalog.get(id),
      targetEpochMs,
      positionCache,
      modelCatalog
    );
    if (!vector(positionKm)) reject('POSITION_INVALID', 'Evaluated body position is not finite');
    return { bodyId: id, positionKm, sourceEpochMs: bodies.get(id).spatial.epochMs };
  }
  function stationPosition(marketId) {
    const matches = snapshot.markets.filter((market) => market.marketId === marketId);
    if (matches.length !== 1)
      reject('STATION_HOST_UNVERIFIED', 'The destination station is unavailable or ambiguous');
    const market = matches[0];
    const seed = STATIONS.get(marketId);
    if (
      !seed ||
      market.siteType !== 'station' ||
      market.solarSystemId !== 'sol' ||
      market.trajectory?.kind !== 'orbital-elements'
    ) {
      reject(
        'STATION_PLACEMENT_UNSUPPORTED',
        'Only bundled Sol orbital station trajectories are supported'
      );
    }
    if (versionedSeeds) {
      assertCommittedModel(
        seedEvidence,
        'marketModels',
        marketId,
        marketSeedModelRevision(market),
        'market'
      );
    }
    const orbit = market.trajectory.orbit;
    assertOrbit(orbit, true, versionedSeeds);
    if (
      !versionedSeeds &&
      ['anchorBodyId', 'orbitType', ...ORBIT_NUMBERS, 'epoch'].some(
        (key) => orbit[key] !== seed.trajectory.orbit[key]
      )
    ) {
      reject(
        'STATION_HOST_UNVERIFIED',
        'The station trajectory does not match its exact bundled anchor/model'
      );
    }
    if (versionedSeeds) assertSpatial(market.spatial);
    let placement;
    try {
      placement = normalizeStationPlacement(market.stationPlacement, market.trajectory);
    } catch (error) {
      if (!['MARKET_PLACEMENT_INVALID', 'MARKET_PLACEMENT_UNSUPPORTED'].includes(error.code))
        throw error;
      reject('STATION_PLACEMENT_UNSUPPORTED', error.message);
    }
    if (
      placement &&
      (placement.activation !== 'active' ||
        !['body-orbit', 'stellar-orbit'].includes(placement.kind) ||
        placement.primaryBodyId !== orbit.anchorBodyId ||
        (placement.kind === 'stellar-orbit' &&
          (versionedSeeds
            ? bodies.get(orbit.anchorBodyId)?.bodyType
            : CATALOG.get(orbit.anchorBodyId)?.bodyType) !== 'star') ||
        (versionedSeeds &&
          placement.kind === 'body-orbit' &&
          bodies.get(orbit.anchorBodyId)?.bodyType === 'star'))
    ) {
      reject(
        'STATION_PLACEMENT_UNSUPPORTED',
        'The station placement has no supported active exact-host evaluator'
      );
    }
    if (
      versionedSeeds &&
      market.parentCelestialBodyId != null &&
      market.parentCelestialBodyId !== orbit.anchorBodyId
    ) {
      reject('STATION_HOST_UNVERIFIED', 'The station parent and trajectory host do not match');
    }
    const host = bodyPosition(orbit.anchorBodyId);
    const hostRadius = CATALOG.get(orbit.anchorBodyId)?.physical?.meanRadiusKm;
    if (
      versionedSeeds &&
      Number.isFinite(hostRadius) &&
      orbit.semiMajorAxisKm * (1 - orbit.eccentricity) <= hostRadius &&
      !(sameSeedStationOrbit(marketId, orbit) && invalidStation(marketId))
    ) {
      reject(
        'STATION_PLACEMENT_UNSUPPORTED',
        'The updated station trajectory intersects its host catalog mean-radius profile'
      );
    }
    dependencies.set(`station:${marketId}`, market);
    return {
      marketId,
      hostBodyId: host.bodyId,
      positionKm: add(
        host.positionKm,
        computeRelativeOrbitPositionKm(ctx, orbit, new Date(targetEpochMs).toISOString())
      ),
      hostPositionKm: host.positionKm,
      hostSourceEpochMs: host.sourceEpochMs,
      orbitalReferenceEpoch: orbit.epoch,
      placementKind: placement?.kind || null,
      association: 'verified-exact-anchor',
    };
  }
  function stationTarget(state) {
    const allowedIds = new Set(dependencies.keys());
    function requireDependency(id) {
      if (!allowedIds.has(id) || !dependencies.has(id)) {
        throw new PredictionError(
          'failed',
          'PREDICTION_SOURCE_MISMATCH',
          'Prediction may use only the verified departure-epoch dependencies'
        );
      }
      return dependencies.get(id);
    }
    function catalogBody(id) {
      requireDependency(id);
      return modelCatalog.get(id);
    }
    const marketId = state.destination.marketId;
    const orbit = requireDependency(`station:${marketId}`).trajectory.orbit;
    const destinationBound =
      keplerChainSpeedBound(orbit.anchorBodyId, catalogBody) + keplerSpeedBound(orbit, true);
    function bodyAt(id, epochMs, cache) {
      requireDependency(id);
      return computeAbsolutePositionKm(modelCatalog.get(id), epochMs, cache, modelCatalog);
    }
    return {
      speedBoundKmPerSec: destinationBound,
      atEpoch: (epochMs) => {
        const hostPositionKm = bodyAt(orbit.anchorBodyId, epochMs, new Map());
        const offset = computeRelativeOrbitPositionAtEpochMs(ctx, orbit, epochMs);
        return {
          marketId,
          hostBodyId: orbit.anchorBodyId,
          hostPositionKm,
          positionKm: {
            x: hostPositionKm.x + offset.x,
            y: hostPositionKm.y + offset.y,
            z: hostPositionKm.z + offset.z,
          },
        };
      },
    };
  }
  function predictionTargets(state) {
    const candidateId = state.candidates[0].bodyId;
    const allowedIds = new Set(dependencies.keys());
    function catalogBody(id) {
      if (!allowedIds.has(id) || !dependencies.has(id)) {
        throw new PredictionError(
          'failed',
          'PREDICTION_SOURCE_MISMATCH',
          'Prediction dependencies changed'
        );
      }
      return modelCatalog.get(id);
    }
    return {
      candidate: {
        speedBoundKmPerSec: keplerChainSpeedBound(candidateId, catalogBody),
        atEpoch: (epochMs) => ({
          bodyId: candidateId,
          positionKm: computeAbsolutePositionKm(
            catalogBody(candidateId),
            epochMs,
            new Map(),
            modelCatalog
          ),
        }),
      },
      destination: stationTarget(state),
      assertSources: () => {
        if (dependencyRevision(dependencies) !== state.provenance.sourceRevision) {
          throw new PredictionError(
            'failed',
            'PREDICTION_SOURCE_MISMATCH',
            'Prediction dependencies changed during evaluation'
          );
        }
      },
    };
  }
  return { bodyPosition, stationPosition, dependencies, predictionTargets, stationTarget };
}

function dependencyRevision(dependencies) {
  return revision([...dependencies.entries()].sort(([left], [right]) => left.localeCompare(right)));
}

function modelRevision(dependencies) {
  return revision(
    [...dependencies.entries()]
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([id, source]) => [
        id,
        id.startsWith('station:')
          ? {
              solarSystemId: source.solarSystemId,
              siteType: source.siteType,
              trajectory: source.trajectory,
              stationPlacement: source.stationPlacement || null,
            }
          : {
              id: source.id,
              parentBodyId: source.parentBodyId,
              bodyType: source.bodyType,
              orbitalElements: source.orbitalElements || null,
              catalogId: source.catalogId,
              sourceScanId: source.sourceScanId,
              createdByCharacterId: source.createdByCharacterId,
              isCatalogBody: source.isCatalogBody,
            },
      ])
  );
}

function invalidStation(marketId) {
  const station = STATIONS.get(marketId);
  const orbit = station?.trajectory.orbit;
  const radiusKm = CATALOG.get(orbit?.anchorBodyId)?.physical?.meanRadiusKm;
  return Number.isFinite(radiusKm) && orbit.semiMajorAxisKm * (1 - orbit.eccentricity) <= radiusKm;
}

function versionedSeedingEnabled(ctx) {
  return ctx.versionedSeeding === true;
}

function sameSeedStationOrbit(marketId, orbit) {
  const seedOrbit = STATIONS.get(marketId)?.trajectory.orbit;
  return Boolean(
    seedOrbit &&
      orbit &&
      ['anchorBodyId', 'orbitType', ...ORBIT_NUMBERS, 'epoch'].every(
        (key) => orbit[key] === seedOrbit[key]
      )
  );
}

function previewEligibility(
  sourceMarketId,
  destinationMarketId,
  markets = [],
  versionedSeeds = false
) {
  function hasKnownInvalidGeometry(marketId) {
    if (!versionedSeeds) return invalidStation(marketId);
    const market = markets.find((entry) => entry.marketId === marketId);
    const orbit = market?.trajectory?.orbit;
    const radiusKm = CATALOG.get(orbit?.anchorBodyId)?.physical?.meanRadiusKm;
    return (
      Number.isFinite(radiusKm) &&
      orbit.semiMajorAxisKm * (1 - orbit.eccentricity) <= radiusKm &&
      sameSeedStationOrbit(marketId, orbit) &&
      invalidStation(marketId)
    );
  }
  if (hasKnownInvalidGeometry(destinationMarketId)) {
    return { status: 'ineligible', reason: 'KNOWN_INVALID_DESTINATION' };
  }
  if (hasKnownInvalidGeometry(sourceMarketId)) {
    return { status: 'ineligible', reason: 'KNOWN_INVALID_SOURCE' };
  }
  return { status: 'eligible-with-warnings', reason: 'CLEARANCE_UNVERIFIED' };
}

async function preparePurchasedNavigationPlacementAsync(
  ctx,
  playerName,
  marketId,
  solarSystemId,
  epochMs
) {
  try {
    if (solarSystemId !== 'sol')
      reject('SYSTEM_UNSUPPORTED', 'Purchase placement evaluation supports Sol only');
    if (!validEpoch(epochMs))
      reject('POSITION_EPOCH_UNSUPPORTED', 'Purchase placement epoch is unsupported');
    const snapshot = await capture(ctx, playerName);
    const evaluation = evaluator(ctx, snapshot, epochMs);
    const source = evaluation.stationPosition(marketId);
    if (invalidStation(marketId))
      reject(
        'KNOWN_INVALID_SOURCE',
        'The station orbit intersects its catalog mean-radius profile'
      );
    if (revision(snapshot) !== revision(await capture(ctx, playerName))) {
      reject('SOURCES_CHANGED', 'Purchase placement inputs changed during evaluation');
    }
    return {
      status: 'supported',
      spatial: {
        solarSystemId: 'sol',
        frame: 'barycentric',
        epochMs,
        positionKm: source.positionKm,
      },
      sourceMarketId: marketId,
      sourceHostBodyId: source.hostBodyId,
      sourceModelRevision: modelRevision(evaluation.dependencies),
    };
  } catch (error) {
    if (!(error instanceof NavigationUnsupportedError)) {
      ctx.log(`[navigation-placement] Purchase placement evaluation failed: ${error.message}`);
      throw error;
    }
    return { status: 'unsupported', reason: error.reason, message: error.message };
  }
}

async function commitPurchasedNavigationPlacementAsync(
  ctx,
  playerName,
  characterId,
  ship,
  transactionId,
  prepared
) {
  const attestation = {
    version: 1,
    status: 'committed',
    lineageId: ctx.createId(),
    shipId: ship.id,
    coordinateBasisId: BASIS_ID,
    evaluationModelId: MODEL_ID,
    placementRule: PLACEMENT_RULE,
    transactionId,
    sourceMarketId: prepared.sourceMarketId,
    sourceHostBodyId: prepared.sourceHostBodyId,
    sourceModelRevision: prepared.sourceModelRevision,
    shipRevision: shipRevision(ship),
    epochMs: ship.spatial.epochMs,
    issuedAt: ctx.getCurrentTimestamp(),
  };
  const snapshot = await capture(ctx, playerName);
  const stored = ownedShip(ctx, snapshot, playerName, ship.id);
  if (shipRevision(stored) !== attestation.shipRevision || stored.navigationPlacement) {
    reject('BASIS_UNKNOWN', 'Purchased ship changed before placement completion');
  }
  const evaluation = evaluator(ctx, snapshot, ship.spatial.epochMs);
  const source = evaluation.stationPosition(prepared.sourceMarketId);
  if (
    modelRevision(evaluation.dependencies) !== prepared.sourceModelRevision ||
    !samePosition(stored.spatial.positionKm, source.positionKm)
  ) {
    reject('SOURCE_UNVERIFIED', 'Purchase placement sources changed before completion');
  }
  if (ctx.databaseService) {
    const result = await ctx.databaseService.commitNavigationPlacement(
      playerName,
      characterId,
      stored,
      attestation
    );
    if (!result)
      reject('BASIS_UNKNOWN', 'Purchase placement completion conflicted with persisted state');
    ctx.cacheCharacters(playerName, result.characters);
  } else {
    const character = ctx.findCharacter(playerName, characterId);
    const current = character?.ships.find((entry) => entry.id === ship.id);
    if (!current || shipRevision(current) !== attestation.shipRevision) {
      reject('BASIS_UNKNOWN', 'Purchased ship changed before placement completion');
    }
    current.navigationPlacement = structuredClone(attestation);
  }
  return { status: 'supported', lineageId: attestation.lineageId };
}

function validateSelectors(navigation) {
  if (
    !navigation ||
    typeof navigation !== 'object' ||
    Array.isArray(navigation) ||
    Object.keys(navigation).some(
      (key) => !['shipId', 'destinationMarketId', 'candidateBodyId'].includes(key)
    ) ||
    !['shipId', 'destinationMarketId'].every(
      (key) => typeof navigation[key] === 'string' && navigation[key].trim()
    ) ||
    (navigation.candidateBodyId !== undefined &&
      (typeof navigation.candidateBodyId !== 'string' || !navigation.candidateBodyId.trim()))
  ) {
    reject(
      'NAVIGATION_REQUEST_INVALID',
      'navigation requires shipId, destinationMarketId, and at most one optional candidateBodyId'
    );
  }
}

// Trusted server placement operations may call this; no socket request can issue a proof.
async function registerTrustedNavigationPlacementAsync(ctx, request) {
  validateSelectors({ shipId: request.shipId, destinationMarketId: request.sourceMarketId });
  if (!vector(request.offsetKm))
    reject('POSITION_INVALID', 'A trusted placement requires an explicit finite offset');
  const entries = registry(ctx);
  const key = placementKey(request.playerName, request.shipId);
  const previous = entries.get(key);
  const snapshot = await capture(ctx, request.playerName);
  const ship = ownedShip(ctx, snapshot, request.playerName, request.shipId);
  assertSpatial(ship.spatial);
  const evaluation = evaluator(ctx, snapshot, ship.spatial.epochMs);
  const source = evaluation.stationPosition(request.sourceMarketId);
  if (!samePosition(ship.spatial.positionKm, add(source.positionKm, request.offsetKm))) {
    reject(
      'SOURCE_UNVERIFIED',
      'The ship position does not match the trusted source placement at its epoch'
    );
  }
  const after = await capture(ctx, request.playerName);
  if (revision(snapshot) !== revision(after))
    reject('SOURCES_CHANGED', 'Placement sources changed during certification');
  if (entries.get(key) !== previous)
    reject('BASIS_UNKNOWN', 'Placement lineage changed during certification');
  entries.set(key, {
    proof: {
      shipRevision: shipRevision(ship),
      sourceMarketId: request.sourceMarketId,
      offsetKm: structuredClone(request.offsetKm),
      sourceRevision: dependencyRevision(evaluation.dependencies),
    },
  });
  return { coordinateBasisId: BASIS_ID, epochMs: ship.spatial.epochMs };
}

async function getNavigationStateAsync(ctx, playerName, solarSystemId, navigation, options = {}) {
  let snapshot;
  try {
    validateSelectors(navigation);
    if (solarSystemId !== 'sol')
      reject('SYSTEM_UNSUPPORTED', 'Navigation evaluation currently supports Sol only');
    snapshot = await capture(ctx, playerName);
    const ship = ownedShip(ctx, snapshot, playerName, navigation.shipId);
    const durable = ship.navigationPlacement;
    const starter = durable?.placementRule === STARTER_RULE;
    const proof = durable || placements.get(ctx)?.get(placementKey(playerName, ship.id))?.proof;
    if (!proof) reject('BASIS_UNKNOWN', 'The owned ship has no trusted server placement lineage');
    if (
      durable &&
      (durable.version !== 1 ||
        durable.status !== 'committed' ||
        durable.shipId !== ship.id ||
        durable.coordinateBasisId !== BASIS_ID ||
        durable.evaluationModelId !== MODEL_ID ||
        (!starter && durable.placementRule !== PLACEMENT_RULE) ||
        durable.epochMs !== ship.spatial.epochMs ||
        !durable.lineageId ||
        (!starter && !durable.transactionId) ||
        (versionedSeedingEnabled(ctx) &&
          !starter &&
          (typeof durable.sourceModelRevision !== 'string' ||
            !/^[a-f0-9]{64}$/.test(durable.sourceModelRevision) ||
            typeof durable.sourceHostBodyId !== 'string' ||
            typeof durable.sourceMarketId !== 'string')))
    ) {
      reject('BASIS_UNKNOWN', 'The stored placement attestation is unsupported or invalid');
    }
    assertSpatial(ship.spatial);
    if (proof.shipRevision !== shipRevision(ship)) {
      revokeNavigationPlacements(ctx, playerName, [ship.id]);
      reject('BASIS_UNKNOWN', 'The ship changed since its trusted placement was recorded');
    }
    const evaluation = evaluator(ctx, snapshot, ship.spatial.epochMs);
    const source = starter
      ? { positionKm: starterPosition(ship.ownership.characterId) }
      : evaluation.stationPosition(proof.sourceMarketId);
    const offsetKm = durable ? { x: 0, y: 0, z: 0 } : proof.offsetKm;
    const versionedModelChanged =
      versionedSeedingEnabled(ctx) &&
      durable &&
      !starter &&
      modelRevision(evaluation.dependencies) !== durable.sourceModelRevision;
    // A prior durable placement certifies the preserved ship snapshot. After an
    // approved model update, retain that proof only if its ship revision and
    // station host still match; the new model supplies subsequent calculations.
    if (
      (!starter &&
        (durable
          ? (!versionedModelChanged &&
              modelRevision(evaluation.dependencies) !== durable.sourceModelRevision) ||
            source.hostBodyId !== durable.sourceHostBodyId
          : dependencyRevision(evaluation.dependencies) !== proof.sourceRevision)) ||
      (!versionedModelChanged &&
        !samePosition(ship.spatial.positionKm, add(source.positionKm, offsetKm)))
    ) {
      reject(
        'SOURCE_UNVERIFIED',
        'The trusted placement sources no longer match the recorded lineage'
      );
    }
    const destination = evaluation.stationPosition(navigation.destinationMarketId);
    const candidates = navigation.candidateBodyId
      ? [evaluation.bodyPosition(navigation.candidateBodyId)]
      : [];
    if (options.routeCandidateBodyIds) {
      for (const id of options.routeCandidateBodyIds) evaluation.bodyPosition(id);
    }
    if (
      candidates.some(
        (body) =>
          !['planet', 'moon'].includes(
            versionedSeedingEnabled(ctx)
              ? snapshot.bodies.find((entry) => entry.id === body.bodyId)?.bodyType
              : CATALOG.get(body.bodyId)?.bodyType
          )
      )
    ) {
      reject('EVALUATION_UNSUPPORTED', 'A navigation candidate must be a supported planet or moon');
    }
    const navigationState = {
      status: 'supported',
      solarSystemId: 'sol',
      coordinateBasisId: BASIS_ID,
      epochMs: ship.spatial.epochMs,
      driveProfile: ship.driveProfile ? structuredClone(ship.driveProfile) : null,
      driveProfileRevision: ship.driveProfile ? revision(ship.driveProfile) : null,
      departure: {
        shipId: ship.id,
        positionKm: ship.spatial.positionKm,
        provenance: {
          kind: durable ? 'trusted-persisted-placement' : 'trusted-runtime-placement',
          ...(durable ? { lineageId: durable.lineageId } : {}),
          ...(starter ? { sourceKind: 'starter-belt' } : { sourceMarketId: proof.sourceMarketId }),
          offsetKm,
          shipRevision: proof.shipRevision,
        },
      },
      destination,
      candidates,
      provenance: {
        evaluationModelId: MODEL_ID,
        sourceRevision: dependencyRevision(evaluation.dependencies),
        positionToleranceKm: POSITION_TOLERANCE_KM,
      },
      previewEligibility: previewEligibility(
        proof.sourceMarketId,
        navigation.destinationMarketId,
        snapshot.markets,
        versionedSeedingEnabled(ctx)
      ),
      motion: { status: 'unsupported' },
      clearance: { status: 'unsupported' },
      gravityAssist: { status: 'unsupported' },
    };
    const predictionResult = options.prediction
      ? predictNavigation(ctx, navigationState, options.prediction, () =>
          evaluation.predictionTargets(navigationState)
        )
      : undefined;
    const after = await capture(ctx, playerName);
    if (revision(snapshot) !== revision(after))
      reject('SOURCES_CHANGED', 'Navigation inputs changed during evaluation');
    if (!durable && placements.get(ctx)?.get(placementKey(playerName, ship.id))?.proof !== proof) {
      reject('BASIS_UNKNOWN', 'Placement lineage changed during evaluation');
    }
    return {
      bodies: snapshot.bodies,
      navigationState,
      ...(options.routeCandidateBodyIds
        ? { routeTarget: evaluation.stationTarget(navigationState) }
        : {}),
      ...(predictionResult ? { predictionResult } : {}),
    };
  } catch (error) {
    if (!(error instanceof NavigationUnsupportedError)) {
      ctx.log(`[navigation-state] Read/evaluation failed: ${error.message}`);
      throw error;
    }
    return {
      bodies: snapshot?.bodies || [],
      navigationState: { status: 'unsupported', reason: error.reason, message: error.message },
    };
  }
}

module.exports = {
  BASIS_ID,
  MODEL_ID,
  MIN_EPOCH_MS,
  MAX_EPOCH_MS,
  POSITION_TOLERANCE_KM,
  celestialSeedModelRevision,
  marketSeedModelRevision,
  getNavigationStateAsync,
  registerTrustedNavigationPlacementAsync,
  revokeNavigationPlacements,
  preparePurchasedNavigationPlacementAsync,
  commitPurchasedNavigationPlacementAsync,
};
