'use strict';

const { revokeNavigationPlacements } = require('./navigation-state-service');
const { preserveNavigationPlacements } = require('../../model/navigation-placement');

const { isCanonicalMissionStatus, MISSION_STATUS_VALUES, assignFirstCall } = require('../../model/mission');

/**
 * Resolve player from DB when available, then hydrate in-memory cache.
 * @param {Object} ctx
 * @param {string} playerName
 * @returns {Promise<Object|null>}
 */
async function getPlayerAsync(ctx, playerName, options = {}) {
  const read = options.strict ? ctx.withDb.bind(ctx) : ctx.withDbOrNull.bind(ctx);
  const player = await read('fetching player from DB', (databaseService) =>
    databaseService.getPlayerByName(playerName)
  );
  if (player) {
    ctx.cachePlayer(player);
    return player;
  }
  if (options.strict && ctx.databaseService) return null;
  return ctx.getPlayer(playerName);
}

/**
 * Resolve characters with DB-first semantics and update cache when found.
 * @param {Object} ctx
 * @param {string} playerName
 * @returns {Promise<Object[]>}
 */
async function getCharactersAsync(ctx, playerName, options = {}) {
  const read = options.strict ? ctx.withDb.bind(ctx) : ctx.withDbOrNull.bind(ctx);
  const characters = await read('fetching characters from DB', (databaseService) =>
    databaseService.getCharacters(playerName)
  );
  if (Array.isArray(characters)) {
    return ctx.cacheCharacters(playerName, characters);
  }
  if (options.strict && ctx.databaseService) {
    throw new Error('Character storage returned no roster');
  }
  const normalizedPlayerName = ctx.normalizePlayerName(playerName);
  return ctx.getCharacters(normalizedPlayerName);
}

async function registerPlayerAsync(ctx, playerData) {
  const result = await ctx.withDb('registering player in DB', (databaseService) =>
    databaseService.registerPlayer(playerData)
  );

  const normalizedPlayerName = playerData.playerName.toLowerCase();
  ctx.registeredPlayers.set(normalizedPlayerName, {
    ...playerData,
    sessionKey: null,
    socketId: null,
  });
  ctx.charactersByPlayer.set(normalizedPlayerName, []);
  return result || playerData;
}

async function updatePlayerAsync(ctx, playerName, updates) {
  await ctx.withDb('updating player in DB', (databaseService) =>
    databaseService.updatePlayer(playerName, updates)
  );

  const player = ctx.getPlayer(playerName);
  if (player) {
    Object.assign(player, updates);
  }
}

async function addCharacterAsync(ctx, playerName, characterData) {
  const character = ctx.normalizeCharacter(characterData);
  await ctx.withDb('adding character in DB', (databaseService) =>
    databaseService.addCharacter(playerName, character)
  );
  const normalizedPlayerName = ctx.normalizePlayerName(playerName);
  const characters = ctx.getCharacters(normalizedPlayerName);
  characters.push(character);
  ctx.setCharacters(normalizedPlayerName, characters);
}

async function addStarterCharacterAsync(ctx, playerName, characterData) {
  const character = ctx.normalizeCharacter(characterData);
  const starter = characterData.ships[0].navigationPlacement;
  character.ships[0].navigationPlacement = structuredClone(starter);
  const result = await ctx.withDb('adding character in DB', (databaseService) =>
    databaseService.addStarterCharacter(playerName, character)
  );
  if (ctx.databaseService && !result) throw new Error('Character storage returned no player');
  const player = ctx.getPlayer(playerName);
  const { epochMs, positionKm } = character.ships[0].spatial;
  player.encounterOrigin ??= result?.encounterOrigin || { id: character.id, epochMs, ...positionKm };

  const normalizedPlayerName = ctx.normalizePlayerName(playerName);
  const characters = ctx.getCharacters(normalizedPlayerName);
  characters.push(character);
  ctx.setCharacters(normalizedPlayerName, characters);
}

async function deleteCharacterAsync(ctx, playerName, characterId) {
  await ctx.withDb('deleting character in DB', (databaseService) =>
    databaseService.deleteCharacter(playerName, characterId)
  );

  const normalizedPlayerName = ctx.normalizePlayerName(playerName);
  const characters = ctx.getCharacters(normalizedPlayerName);
  const filtered = characters.filter((c) => c.id !== characterId);
  ctx.setCharacters(normalizedPlayerName, filtered);
}

async function updateCharacterAsync(ctx, playerName, characterId, updates, options = {}) {
  if (Array.isArray(updates?.ships)) {
    revokeNavigationPlacements(
      ctx,
      playerName,
      updates.ships.map((ship) => ship.id)
    );
    updates = {
      ...updates,
      ships: preserveNavigationPlacements(
        ctx.findCharacter(playerName, characterId)?.ships,
        updates.ships
      ),
    };
  }
  const isVersionConflict = (error) => {
    const message = ctx.toNonEmptyString(error?.message).toLowerCase();
    return message.includes('no matching document found') && message.includes('version');
  };
  const correlationId = ctx.toNonEmptyString(options?.correlationId) || '-';

  let attemptsUsed = 0;
  let attemptsRemaining = 2;
  while (attemptsRemaining > 0) {
    attemptsUsed += 1;
    try {
      await ctx.withDb('updating character in DB', (databaseService) =>
        databaseService.updateCharacter(playerName, characterId, updates)
      );

      if (attemptsUsed > 1) {
        ctx.log(
          `[concurrency] update-character-recovered correlationId=${correlationId} player=${ctx.toNonEmptyString(playerName) || '-'} characterId=${ctx.toNonEmptyString(characterId) || '-'} attempts=${attemptsUsed}`,
          { level: 'error' }
        );
      }
      break;
    } catch (error) {
      attemptsRemaining -= 1;
      if (attemptsRemaining > 0 && isVersionConflict(error)) {
        ctx.log(
          `[concurrency] update-character-conflict correlationId=${correlationId} player=${ctx.toNonEmptyString(playerName) || '-'} characterId=${ctx.toNonEmptyString(characterId) || '-'} action=retry attemptsUsed=${attemptsUsed} error=${error.message}`,
          { level: 'error' }
        );
        continue;
      }

      if (isVersionConflict(error)) {
        ctx.log(
          `[concurrency] update-character-conflict correlationId=${correlationId} player=${ctx.toNonEmptyString(playerName) || '-'} characterId=${ctx.toNonEmptyString(characterId) || '-'} action=fail attemptsUsed=${attemptsUsed} error=${error.message}`,
          { level: 'error' }
        );
      }
      throw error;
    }
  }

  const character = ctx.findCharacter(playerName, characterId);
  if (character) {
    Object.assign(character, updates);
  }
}

async function addShipAsync(ctx, playerName, characterId, shipData) {
  shipData = preserveNavigationPlacements([], [shipData])[0];
  await ctx.withDb('adding ship in DB', (databaseService) =>
    databaseService.addShip(playerName, characterId, shipData)
  );

  const character = ctx.findCharacter(playerName, characterId);
  if (character) {
    if (!character.ships) {
      character.ships = [];
    }
    character.ships.push(shipData);
  }
}

async function updateCharacterBustAsync(ctx, playerName, characterId, descriptor) {
  await ctx.withDb('updating character bust in DB', (databaseService) =>
    databaseService.upsertCharacterBust(playerName, characterId, descriptor)
  );

  const character = ctx.findCharacter(playerName, characterId);
  if (character) {
    character.bust = descriptor;
  }
}

async function getCharacterBustAsync(ctx, playerName, characterId) {
  const descriptor = await ctx.withDbOrNull('fetching character bust from DB', (databaseService) =>
    databaseService.getCharacterBust(playerName, characterId)
  );

  if (descriptor) {
    const character = ctx.findCharacter(playerName, characterId);
    if (character) {
      character.bust = descriptor;
    }
    return descriptor;
  }

  const character = ctx.findCharacter(playerName, characterId);
  return character?.bust || null;
}

async function upsertNpcBustAsync(ctx, npcId, deterministicSeed, descriptor, appliedOverrides) {
  await ctx.withDb('upserting NPC bust in DB', (databaseService) =>
    databaseService.upsertNpcBust(npcId, deterministicSeed, descriptor, appliedOverrides)
  );

  const normalizedNpcId = ctx.toNonEmptyString(npcId);
  if (!normalizedNpcId) {
    return;
  }

  ctx.npcBustsById.set(normalizedNpcId, {
    npcId: normalizedNpcId,
    deterministicSeed,
    descriptor,
    appliedOverrides: Array.isArray(appliedOverrides) ? appliedOverrides : [],
  });
}

async function getNpcBustAsync(ctx, npcId) {
  if (ctx.versionedSeeding && !ctx.databaseService) {
    throw new Error('NPC bust storage is unavailable');
  }
  const read = ctx.versionedSeeding ? ctx.withDb.bind(ctx) : ctx.withDbOrNull.bind(ctx);
  const record = await read('fetching NPC bust from DB', (databaseService) =>
    databaseService.getNpcBust(npcId)
  );

  if (record) {
    const normalizedNpcId = ctx.toNonEmptyString(record.npcId || npcId);
    if (normalizedNpcId) {
      ctx.npcBustsById.set(normalizedNpcId, {
        npcId: normalizedNpcId,
        deterministicSeed: record.deterministicSeed,
        descriptor: record.descriptor,
        appliedOverrides: Array.isArray(record.appliedOverrides) ? record.appliedOverrides : [],
      });
    }

    return {
      npcId: normalizedNpcId,
      deterministicSeed: record.deterministicSeed,
      descriptor: record.descriptor,
      appliedOverrides: Array.isArray(record.appliedOverrides) ? record.appliedOverrides : [],
    };
  }

  const normalizedNpcId = ctx.toNonEmptyString(npcId);
  if (!normalizedNpcId) {
    return null;
  }

  return ctx.versionedSeeding ? null : ctx.npcBustsById.get(normalizedNpcId) || null;
}

async function addOrUpdateMissionAsync(ctx, playerName, characterId, missionData, options = {}) {
  const status = ctx.toNonEmptyString(missionData?.status);
  if (!isCanonicalMissionStatus(status)) {
    throw new Error(
      `Mission persistence rejected unsupported status: ${status || '(empty)'}. Allowed values: ${MISSION_STATUS_VALUES.join(', ')}`
    );
  }

  const result = await ctx.withDb('adding/updating mission in DB', (databaseService) =>
    databaseService.addOrUpdateMission(playerName, characterId, missionData)
  );
  if (options.strict && ctx.databaseService && !result) {
    throw new Error('Mission storage returned no updated character');
  }

  const character = ctx.findCharacter(playerName, characterId);
  if (!character) {
    return;
  }

  if (!Array.isArray(character.missions)) {
    character.missions = [];
  }

  const missionIndex = character.missions.findIndex(
    (mission) => mission.missionId === missionData.missionId
  );
  if (missionIndex >= 0) {
    character.missions[missionIndex] = missionData;
  } else {
    character.missions.push(missionData);
  }
  if (missionData.missionId === 'first-target' && status === 'completed') {
    const player = ctx.getPlayer(playerName);
    if (result?.firstCall) {
      player.firstCall = result.firstCall;
      ctx.cacheCharacters(playerName, result.characters);
    } else if (!ctx.databaseService) {
      assignFirstCall(player, character, missionData.updatedAt);
    }
  }
}

async function getMissionsAsync(ctx, playerName, characterId, options = {}) {
  const read = options.strict ? ctx.withDb.bind(ctx) : ctx.withDbOrNull.bind(ctx);
  const missions = await read('fetching missions from DB', (databaseService) =>
    databaseService.getMissions(playerName, characterId)
  );

  if (Array.isArray(missions)) {
    const character = ctx.findCharacter(playerName, characterId);
    const normalizedMissions = missions.map((mission) => ctx.normalizeMission(mission));

    if (character) {
      character.missions = normalizedMissions;
    }

    return normalizedMissions;
  }

  if (options.strict && ctx.databaseService) {
    throw new Error('Mission storage returned no mission list');
  }
  const character = ctx.findCharacter(playerName, characterId);
  if (!character || !Array.isArray(character.missions)) {
    return [];
  }

  return character.missions.map((mission) => ctx.normalizeMission(mission));
}

async function ensurePlayerLoadedAsync(ctx, playerName) {
  const normalizedPlayerName = ctx.normalizePlayerName(playerName);
  if (!normalizedPlayerName) {
    return null;
  }

  let player = ctx.getPlayer(normalizedPlayerName);
  if (!ctx.databaseService || (player && ctx.charactersByPlayer.has(normalizedPlayerName))) {
    return player;
  }

  // After a restart a still-valid session reaches handlers before login or character-list,
  // so hydrate the persisted roster once. An existing cached roster is never replaced.
  const loaded = await getPlayerAsync(ctx, normalizedPlayerName);
  if (loaded && !ctx.charactersByPlayer.has(normalizedPlayerName)) {
    ctx.cacheCharacters(normalizedPlayerName, Array.isArray(loaded.characters) ? loaded.characters : []);
  }
  player = ctx.getPlayer(normalizedPlayerName);
  return player;
}

/**
 * Session validation helper used by handlers to enforce authenticated operations.
 * @param {Object} ctx
 * @param {Object} payload
 * @returns {Promise<boolean>}
 */
async function hasValidSessionAsync(ctx, payload) {
  const sessionKey = ctx.toNonEmptyString(payload?.sessionKey);
  if (!sessionKey) {
    return false;
  }

  const player = await ensurePlayerLoadedAsync(ctx, payload?.playerName);
  if (!player || !player.sessionKey) {
    return false;
  }

  return player.sessionKey === sessionKey;
}

module.exports = {
  getPlayerAsync,
  getCharactersAsync,
  registerPlayerAsync,
  updatePlayerAsync,
  addCharacterAsync,
  addStarterCharacterAsync,
  deleteCharacterAsync,
  updateCharacterAsync,
  updateCharacterBustAsync,
  getCharacterBustAsync,
  upsertNpcBustAsync,
  getNpcBustAsync,
  addShipAsync,
  addOrUpdateMissionAsync,
  getMissionsAsync,
  ensurePlayerLoadedAsync,
  hasValidSessionAsync,
};
