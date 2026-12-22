'use strict';

const { MARKET_OWNER_STATE_KEY } = require('../../model/solar-system-npc-seed');

function normalizeName(value) {
  return typeof value === 'string'
    ? value.normalize('NFC').trim().replace(/\s+/gu, ' ').toLocaleLowerCase('en-US')
    : '';
}

function sortKey(value) {
  return normalizeName(value).normalize('NFD').replace(/\p{M}/gu, '');
}

async function upsertCharacterContact(
  ctx,
  CharacterContact,
  GameStateDocument,
  Player,
  relationship,
  playerName
) {
  try {
    if (!relationship) {
      relationship = GameStateDocument;
      GameStateDocument = null;
    }
    const characterId = ctx.toNonEmptyString(relationship?.characterId);
    const npcId = ctx.toNonEmptyString(relationship?.npcId);
    const lastKnownName = ctx.toNonEmptyString(relationship?.lastKnownName);
    if (!characterId || !npcId || !lastKnownName) return null;
    if (Player && playerName) {
      const normalizedPlayerName = ctx.normalizePlayerName(playerName);
      const player = await Player.findOne(
        ctx.buildPlayerNameQuery(normalizedPlayerName)
      ).lean();
      if (
        !player ||
        !Array.isArray(player.characters) ||
        !player.characters.some((character) => character.id === characterId)
      ) {
        return null;
      }
    }
    if (!GameStateDocument) {
      const nameNormalized = normalizeName(lastKnownName);
      const now = new Date();
      return CharacterContact.findOneAndUpdate(
        { characterId, npcId },
        {
          $set: {
            characterId,
            npcId,
            lastKnownName,
            nameNormalized,
            nameSortKey: sortKey(lastKnownName),
            updatedAt: now,
          },
          $setOnInsert: { createdAt: now },
        },
        { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true, runValidators: true }
      ).lean();
    }

    try {
      const state = await GameStateDocument.findOne({ key: MARKET_OWNER_STATE_KEY }).lean();
      const rawOwners = Array.isArray(state?.value?.owners) ? state.value.owners : [];
      const rawOwner = rawOwners.find((owner) => ctx.toNonEmptyString(owner?.npcId) === npcId);
      let retainedName = lastKnownName;
      if (rawOwner) {
        retainedName = ctx.toNonEmptyString(rawOwner.name);
        if (!retainedName) throw new Error(`NPC ${npcId} has a blank authoritative name`);
      }

      const nameNormalized = normalizeName(retainedName);
      const now = new Date();
      const result = await CharacterContact.findOneAndUpdate(
        { characterId, npcId },
        {
          $set: {
            characterId,
            npcId,
            lastKnownName: retainedName,
            nameNormalized,
            nameSortKey: sortKey(retainedName),
            updatedAt: now,
          },
          $setOnInsert: { createdAt: now },
        },
        {
          upsert: true,
          returnDocument: 'after',
          setDefaultsOnInsert: true,
          runValidators: true,
        }
      ).lean();
      return result;
    } catch (error) {
      throw error;
    }
  } catch (error) {
    ctx.log(`[db-service] Error upserting character contact: ${error.message}`);
    throw error;
  }
}

async function listCharacterContacts(ctx, CharacterContact, characterId) {
  try {
    const normalizedCharacterId = ctx.toNonEmptyString(characterId);
    if (!normalizedCharacterId) return [];
    return CharacterContact.find({ characterId: normalizedCharacterId })
      .lean()
      .sort({ nameSortKey: 1, npcId: 1 });
  } catch (error) {
    ctx.log(`[db-service] Error listing character contacts: ${error.message}`);
    throw error;
  }
}

async function deleteCharacterContacts(ctx, CharacterContact, characterId) {
  try {
    const normalizedCharacterId = ctx.toNonEmptyString(characterId);
    if (!normalizedCharacterId) return 0;
    const result = await CharacterContact.deleteMany({ characterId: normalizedCharacterId });
    return result.deletedCount || 0;
  } catch (error) {
    ctx.log(`[db-service] Error deleting character contacts: ${error.message}`);
    throw error;
  }
}

async function updateNpcContactNames(ctx, CharacterContact, npcId, name) {
  try {
    const normalizedNpcId = ctx.toNonEmptyString(npcId);
    const lastKnownName = ctx.toNonEmptyString(name);
    if (!normalizedNpcId || !lastKnownName) return 0;
    const result = await CharacterContact.updateMany(
      { npcId: normalizedNpcId },
      {
        $set: {
          lastKnownName,
          nameNormalized: normalizeName(lastKnownName),
          nameSortKey: sortKey(lastKnownName),
          updatedAt: new Date(),
        },
      },
      { runValidators: true }
    );
    return result.modifiedCount || 0;
  } catch (error) {
    ctx.log(`[db-service] Error updating NPC contact names: ${error.message}`);
    throw error;
  }
}

async function isCharacterContactIndexReady(ctx, CharacterContact) {
    try {
      if (!CharacterContact.collection || typeof CharacterContact.collection.indexes !== 'function') {
        return false;
      }
      const indexes = await CharacterContact.collection.indexes();
      return indexes.some(
        (index) =>
          index.unique === true &&
          index.sparse !== true &&
          !index.partialFilterExpression &&
          index.hidden !== true &&
          JSON.stringify(index.key) === JSON.stringify({ characterId: 1, npcId: 1 })
      );
    } catch (error) {
      ctx.log(`[db-service] Failed to read character contact indexes: ${error.message}`);
      return false;
    }
}

module.exports = {
  normalizeName,
  sortKey,
  upsertCharacterContact,
  listCharacterContacts,
  deleteCharacterContacts,
  updateNpcContactNames,
  isCharacterContactIndexReady,
};
