'use strict';

const { createHash } = require('node:crypto');
const { JAX_ID } = require('../../model/captain-seed');
const { calculateDistanceKm } = require('./orbital-math');
const { isTriple } = require('./normalizers');

const SCAN_RANGES_KM = [
  100, 250, 750, 2500, 7500, 25000, 75000, 250000, 750000, 2000000,
  5000000, 12000000, 25000000, 45000000, 70000000, 95000000, 115000000,
  130000000, 142000000, 150000000,
];
const LIGHT_KM_PER_SECOND = 299792.458;

function distanceAtShipEpoch(ship, target) {
  const source = ship?.spatial;
  if (!source?.solarSystemId || source.solarSystemId !== target?.solarSystemId ||
      ![source, target].every((point) => point.frame === 'barycentric' &&
        Number.isFinite(point.epochMs) && isTriple(null, point.positionKm))) return null;
  // The encounter is stationary. Its coordinates are unchanged at the ship sample epoch.
  const distance = calculateDistanceKm(null, source.positionKm, target.positionKm);
  return Number.isFinite(distance) ? distance : null;
}

function encounterFor(origin, { npcId, captain }, ship, contact) {
  const { solarSystemId, offsetKm, model, tier, label, ownerType } = captain;
  const key = createHash('sha256').update(JSON.stringify([origin.id, npcId])).digest('hex');
  const spatial = {
    solarSystemId, frame: 'barycentric', epochMs: origin.epochMs,
    positionKm: { x: origin.x + offsetKm.x, y: origin.y + offsetKm.y, z: origin.z + offsetKm.z },
  };
  const encounterId = `encounter-${key}`;
  const identified = contact?.encounterId === encounterId;
  return {
    encounterId, shipId: `npc-ship-${key}`, model, tier, label, ownerType, spatial,
    distanceKm: distanceAtShipEpoch(ship, spatial),
    broadcast: identified ? contact.broadcast : null,
    saved: identified && contact.saved === true,
  };
}

async function loadFleet(ctx, payload) {
  const player = await ctx.getPlayerAsync(payload.playerName, { strict: true });
  const character = player?.characters?.find((entry) => entry.id === payload.characterId);
  if (!player?.playerId || !character) return { reason: 'character-not-found' };
  const ship = character.ships?.find((entry) => entry.id === payload.shipId &&
    entry.ownership?.ownerType === 'player-character' &&
    entry.ownership.playerId === player.playerId && entry.ownership.characterId === character.id);
  if (payload.shipId && !ship) return { reason: 'ship-not-found' };
  const store = ctx.databaseService.communications;
  const [seeds, relationships] = await Promise.all([
    store.captains(), store.contacts(player.playerId),
  ]);
  const contacts = new Map(relationships.map((entry) => [entry.npcId, entry]));
  const targets = new Map();
  if (player.encounterOrigin) {
    for (const seed of seeds) {
      const encounter = encounterFor(player.encounterOrigin, seed, ship, contacts.get(seed.npcId));
      targets.set(seed.npcId, { ...seed, encounter });
    }
  }
  return { player, character, ship, store, contacts, targets };
}

function eligibility(fleet, npcId) {
  const target = fleet.targets.get(npcId);
  const distanceKm = target?.encounter.distanceKm ?? null;
  const oneWaySeconds = distanceKm === null ? null : distanceKm / LIGHT_KM_PER_SECOND;
  const firstCall = fleet.player.firstCall;
  let callReason = null;
  if (!fleet.contacts.get(npcId)?.saved) callReason = 'not-saved';
  else if (!target) callReason = 'unavailable';
  else if (npcId !== JAX_ID) callReason = 'not-callable';
  else if (!fleet.ship) callReason = 'ship-required';
  else if (!firstCall) callReason = 'first-target-required';
  else if (!firstCall.completed && firstCall.assigneeCharacterId !== fleet.character.id) {
    callReason = 'wrong-speaker';
  } else if (distanceKm === null) callReason = 'position-unavailable';
  else if (distanceKm > 2 * LIGHT_KM_PER_SECOND) callReason = 'out-of-range';
  return { callable: callReason === null, callReason, distanceKm, oneWaySeconds };
}

async function firstCallProgress(ctx, player) {
  if (!player.firstCall) return undefined;
  const store = ctx.databaseService.communications;
  const [seeds, contacts] = await Promise.all([store.captains(), store.contacts(player.playerId)]);
  const jax = seeds.find((entry) => entry.npcId === JAX_ID);
  if (!jax || !player.encounterOrigin) throw new Error('Jax encounter seed is unavailable');
  const contact = contacts.find((entry) => entry.npcId === JAX_ID);
  const encounter = encounterFor(player.encounterOrigin, jax, null, contact);
  return {
    assigneeCharacterId: player.firstCall.assigneeCharacterId,
    encounterId: encounter.encounterId,
    objective: player.firstCall.completed ? 'completed'
      : encounter.saved ? 'call' : encounter.broadcast ? 'add' : 'scan',
  };
}

async function scanTarget(ctx, fleet, { targetType, targetId }) {
  // Read persisted equipment directly: hydration may backfill missing items.
  const items = await ctx.databaseService.getItemsByContainer('ship', fleet.ship.id);
  const sensors = items.filter((item) => item.itemType === 'sensor-array' &&
    item.container?.containerType === 'ship' && item.container.containerId === fleet.ship.id &&
    item.owningPlayerId === fleet.player.playerId && item.owningCharacterId === fleet.character.id &&
    item.state === 'contained' && !item.destroyedAt);
  if (!sensors.length) return { reason: 'scanner-missing' };
  const tier = sensors.reduce((best, item) => item.damageStatus === 'intact'
    ? Math.max(best, Math.min(20, Math.max(1, Math.trunc(item.tier || 1)))) : best, 0);
  if (!tier) return { reason: 'scanner-damaged' };
  let body;
  let target;
  let distanceKm;
  if (targetType === 'asteroid') {
    body = await ctx.databaseService.getCelestialBodyById(targetId);
    if (body?.bodyType !== 'asteroid' || body.destroyedAt || body.state === 'destroyed' ||
        body.observability?.visibility !== 'visible') return { reason: 'target-not-found' };
    distanceKm = distanceAtShipEpoch(fleet.ship, body.spatial);
  } else {
    target = [...fleet.targets.values()].find((entry) => entry.encounter.encounterId === targetId);
    if (!target) return { reason: 'target-not-found' };
    distanceKm = target.encounter.distanceKm;
  }
  if (distanceKm === null) return { reason: 'position-unavailable' };
  if (distanceKm > SCAN_RANGES_KM[tier - 1]) return { reason: 'out-of-range' };
  const scan = { message: 'Scan complete', targetType, targetId, distanceKm };
  if (body) {
    if (body.observability.scanState !== 'scanned') {
      const confirmed = await ctx.databaseService.confirmAsteroidScan(body, ctx.getCurrentTimestamp());
      if (!confirmed) return { reason: 'target-not-found' };
      ctx.celestialBodiesById.set(body.id, ctx.normalizeCelestialBody(confirmed));
    }
    return scan;
  }
  const { captain, npcId, encounter } = target;
  const { transponder, shipName, homePort, destination, name } = captain;
  if (transponder?.itemType !== 'transponder' || transponder.damageStatus !== 'intact' ||
      !npcId || !name) {
    return { ...scan, encounter: { ...encounter, broadcast: null, saved: false } };
  }
  const broadcast = { shipName, homePort, destination, npcId, captainName: name };
  const row = await fleet.store.identify(fleet.player.playerId, targetId, broadcast);
  return { ...scan, encounter: { ...encounter, broadcast, saved: row.saved === true } };
}

async function saveCaptain(fleet, { encounterId, npcId }) {
  const target = [...fleet.targets.values()].find((entry) => entry.encounter.encounterId === encounterId);
  if (!target) {
    return { reason: fleet.contacts.get(npcId)?.encounterId === encounterId
      ? 'broadcast-changed' : 'target-not-found' };
  }
  if (!target.encounter.broadcast) return { reason: 'not-identified' };
  if (target.npcId !== npcId || target.encounter.broadcast.npcId !== npcId) {
    return { reason: 'broadcast-changed' };
  }
  const saved = await fleet.store.saveContact(fleet.player.playerId, encounterId, npcId);
  if (!saved) return { reason: 'not-identified' };
  return { message: 'Contact saved', npcId, saved: true };
}

module.exports = { loadFleet, eligibility, scanTarget, saveCaptain, firstCallProgress, distanceAtShipEpoch };
