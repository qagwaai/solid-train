'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { MessageHandlerContext } = require('../src/handlers/message-handler-context');
const {
  ContactListMessageHandler,
} = require('../src/handlers/contact-list-message-handler');
const {
  prepareNpcOwnerSeedUpdate,
  prepareNpcContactNameUpdate,
} = require('../src/db/service/seed-npc-update');
const {
  getSeededNpcOwners,
} = require('../src/db/service/npc-seed-state-service');
const playerCharacterService = require('../src/db/service/player-character-service');
const {
  upsertCharacterContact,
  deleteCharacterContacts,
  updateNpcContactNames,
  isCharacterContactIndexReady,
} = require('../src/db/service/character-contact-service');

function validPayload(overrides = {}) {
  return {
    playerName: 'PilotOne',
    sessionKey: 'session-1',
    characterId: 'character-1',
    correlationId: randomUUID(),
    requestIdentity: {
      operation: 'contact-list',
      entityType: 'contact',
      containerId: 'character-1',
    },
    search: '',
    offset: 0,
    limit: 100,
    ...overrides,
  };
}

function createHandler({ characters = [], relationships = [], owners = [], ownerError = null }) {
  const context = new MessageHandlerContext({
    registeredPlayers: new Map([
      ['pilotone', { playerName: 'PilotOne', playerId: 'player-1', sessionKey: 'session-1' }],
    ]),
    charactersByPlayer: new Map([['pilotone', characters]]),
  });
  context.databaseService = {
    async getPlayerByName(playerName) {
      return { playerName, playerId: 'player-1', characters };
    },
    communications: {
      async captains() { return []; },
      async contacts(playerId) {
        assert.equal(playerId, 'player-1');
        return relationships.map((entry) => ({ ...entry, saved: true }));
      },
    },
    async getSeededNpcOwners(query) {
      if (ownerError) throw ownerError;
      const ids = new Set(query.npcIds || []);
      return owners.filter((entry) => ids.has(entry.npcId));
    },
  };
  return { context, handler: new ContactListMessageHandler(context) };
}

test('contact list paginates, searches literals, and preserves unavailable relationships', async () => {
  const relationships = [
    { characterId: 'character-1', npcId: 'npc-2', lastKnownName: '[Legacy] Sal 2.0' },
    { characterId: 'character-1', npcId: 'npc-1', lastKnownName: 'Old Elias' },
  ];
  const owners = [{ npcId: 'npc-1', name: 'Elias Fujimoto' }];
  const { handler } = createHandler({ characters: [{ id: 'character-1' }], relationships, owners });

  const first = await handler.buildResponse(validPayload());
  assert.equal(first.success, true);
  assert.equal(first.relationshipCount, 2);
  assert.equal(first.total, 2);
  assert.deepEqual(first.contacts.map((entry) => entry.name), [
    '[Legacy] Sal 2.0',
    'Elias Fujimoto',
  ]);
  assert.equal(first.contacts[0].status, 'unavailable');

  const matched = await handler.buildResponse(validPayload({ search: '[legacy]', offset: 0, limit: 1 }));
  assert.equal(matched.success, true);
  assert.equal(matched.relationshipCount, 2);
  assert.equal(matched.total, 1);
  assert.equal(matched.contacts[0].name, '[Legacy] Sal 2.0');

  const page = await handler.buildResponse(validPayload({ offset: 1, limit: 1 }));
  assert.equal(page.success, true);
  assert.equal(page.offset, 1);
  assert.equal(page.limit, 1);
  assert.equal(page.hasMore, false);
  assert.equal(page.contacts.length, 1);
});

test('contact list shares fleet contacts and distinguishes unavailable from transient lookup failure', async () => {
  const unavailable = createHandler({
    characters: [{ id: 'character-1' }, { id: 'character-2' }],
    relationships: [{ characterId: 'character-1', npcId: 'npc-removed', lastKnownName: 'Retained Name' }],
  });
  const empty = await unavailable.handler.buildResponse(validPayload({
    characterId: 'character-2',
    requestIdentity: {
      operation: 'contact-list',
      entityType: 'contact',
      containerId: 'character-2',
    },
  }));
  assert.equal(empty.success, true, JSON.stringify(empty));
  assert.equal(empty.relationshipCount, 1);
  assert.equal(empty.contacts[0].callReason, 'unavailable');

  const missingRecord = await unavailable.handler.buildResponse(validPayload());
  assert.equal(missingRecord.success, true);
  assert.equal(missingRecord.contacts[0].status, 'unavailable');
  assert.equal(missingRecord.contacts[0].name, 'Retained Name');

  const transient = createHandler({
    characters: [{ id: 'character-1' }],
    relationships: [{ characterId: 'character-1', npcId: 'npc-1', lastKnownName: 'Old Name' }],
    ownerError: new Error('NPC owner lookup timeout'),
  });
  const failure = await transient.handler.buildResponse(validPayload());
  assert.equal(failure.success, false);
  assert.equal(failure.reason, 'internal-error');
  assert.deepEqual(failure.contacts, []);
});

test('real NPC owner lookup rejects blank matching name and preserves unrelated invalid records', async () => {
  const ctx = new MessageHandlerContext();
  const GameStateDocument = {
    findOne(query) {
      return {
        lean: async () => ({
          key: query.key,
          value: {
            owners: [
              {
                npcId: 'npc-blank',
                solarSystemId: 'sol',
                marketId: 'market-blank',
                marketName: 'Market',
                locationName: 'Station',
                name: '   ',
                seededAt: '2026-01-01',
                updatedAt: '2026-01-01',
                credits: { current: 1, seeded: 1, variableRange: { min: 0, max: 10 } },
              },
              {
                npcId: 'npc-valid',
                solarSystemId: 'sol',
                marketId: 'market-valid',
                marketName: 'Market',
                locationName: 'Station',
                name: 'Valid Name',
                seededAt: '2026-01-01',
                updatedAt: '2026-01-01',
                credits: { current: 1, seeded: 1, variableRange: { min: 0, max: 10 } },
              },
            ],
          },
        }),
      };
    },
  };

  await assert.rejects(
    getSeededNpcOwners(ctx, GameStateDocument, { npcIds: ['npc-blank'] }),
    /authoritative name/
  );

  const validOnly = await getSeededNpcOwners(ctx, GameStateDocument, { npcIds: ['npc-valid'] });
  assert.equal(validOnly.length, 1);
  assert.equal(validOnly[0].name, 'Valid Name');

  const unrelated = await getSeededNpcOwners(ctx, GameStateDocument, { npcIds: ['npc-valid'] });
  assert.equal(unrelated.length, 1);
});

test('real NPC owner service failure is internal-error in contact handler', async () => {
  const context = new MessageHandlerContext({
    registeredPlayers: new Map([
      ['pilotone', { playerName: 'PilotOne', playerId: 'player-1', sessionKey: 'session-1' }],
    ]),
    charactersByPlayer: new Map([['pilotone', [{ id: 'character-1' }]]]),
  });
  const GameStateDocument = {
    findOne() {
      return {
        lean: async () => ({
          key: 'market-owner-state-v1',
          value: {
            owners: [{
              npcId: 'npc-1',
              solarSystemId: 'sol',
              marketId: 'market-1',
              marketName: 'Market',
              locationName: 'Station',
              name: ' ',
              seededAt: '2026-01-01',
              updatedAt: '2026-01-01',
              credits: { current: 1, seeded: 1, variableRange: { min: 0, max: 10 } },
            }],
          },
        }),
      };
    },
  };
  context.databaseService = {
    async getPlayerByName() {
      return { playerName: 'PilotOne', playerId: 'player-1', characters: [{ id: 'character-1' }] };
    },
    communications: {
      async captains() { return []; },
      async contacts() { return [{ saved: true, npcId: 'npc-1', lastKnownName: 'Old Name' }]; },
    },
    async getSeededNpcOwners(query) {
      return getSeededNpcOwners(context, GameStateDocument, query);
    },
  };
  const response = await new ContactListMessageHandler(context).buildResponse(validPayload());
  assert.equal(response.success, false);
  assert.equal(response.reason, 'internal-error');
});

test('contact list rejects auth scope mismatch and invalid paging', async () => {
  const { handler } = createHandler({ characters: [{ id: 'character-1' }] });
  const mismatch = await handler.buildResponse(validPayload({
    characterId: 'character-1',
    requestIdentity: {
      operation: 'contact-list',
      entityType: 'contact',
      containerId: 'character-2',
    },
  }));
  assert.equal(mismatch.reason, 'invalid-request');

  const unknown = await handler.buildResponse(validPayload({ characterId: 'character-3',
    requestIdentity: { operation: 'contact-list', entityType: 'contact', containerId: 'character-3' } }));
  assert.equal(unknown.reason, 'character-not-found');

  const invalidPaging = await handler.buildResponse(validPayload({ offset: -1 }));
  assert.equal(invalidPaging.reason, 'invalid-request');
});

test('seed rename updates canonical owner fields and retained contact name', () => {
  const before = {
    npcId: 'npc-1',
    solarSystemId: 'sol',
    marketId: 'market-1',
    marketName: 'Market',
    locationName: 'Station',
    name: 'Old Name',
    credits: { current: 50, seeded: 50, variableRange: { min: 0, max: 100 } },
  };
  const seed = structuredClone(before);
  seed.name = 'José 2';
  assert.deepEqual(prepareNpcOwnerSeedUpdate(before, seed), {
    name: 'José 2',
    nameHistory: ['Old Name', 'José 2'],
    nameRevision: 1,
  });

  const nameUpdate = prepareNpcContactNameUpdate('npc-1', 'José 2');
  assert.equal(nameUpdate.lastKnownName, 'José 2');
  assert.equal(nameUpdate.nameNormalized, 'josé 2');
  assert.equal(nameUpdate.nameSortKey, 'jose 2');
});

test('character contact unique index readiness is read-only and fail-closed', async () => {
  const ctx = new MessageHandlerContext();
  const ready = {
    collection: {
      indexes: async () => [
        { key: { characterId: 1, npcId: 1 }, unique: true, name: 'character-npc-unique' },
      ],
    },
  };
  assert.equal(await isCharacterContactIndexReady(ctx, ready), true);

  const missing = {
    collection: {
      indexes: async () => [{ key: { characterId: 1 }, unique: false }],
    },
  };
  assert.equal(await isCharacterContactIndexReady(ctx, missing), false);

  const sparse = {
    collection: {
      indexes: async () => [
        { key: { characterId: 1, npcId: 1 }, unique: true, sparse: true },
      ],
    },
  };
  assert.equal(await isCharacterContactIndexReady(ctx, sparse), false);

  const partial = {
    collection: {
      indexes: async () => [
        {
          key: { characterId: 1, npcId: 1 },
          unique: true,
          partialFilterExpression: { npcId: { $exists: true } },
        },
      ],
    },
  };
  assert.equal(await isCharacterContactIndexReady(ctx, partial), false);

  const hidden = {
    collection: {
      indexes: async () => [
        { key: { characterId: 1, npcId: 1 }, unique: true, hidden: true },
      ],
    },
  };
  assert.equal(await isCharacterContactIndexReady(ctx, hidden), false);
});

test('character deletion is ownership-scoped and does not remove another character', async () => {
  const ctx = new MessageHandlerContext();
  ctx.buildPlayerNameQuery = () => ({ playerNameNormalized: 'pilotone' });
  ctx.toNonEmptyString = (value) => typeof value === 'string' && value.trim() ? value.trim() : '';
  const Player = {
    findOne() {
      return {
        lean: async () => ({ characters: [{ id: 'character-1' }, { id: 'character-2' }] }),
      };
    },
  };
  Player.findOneAndUpdate = async () => null;
  const noOwnership = await playerCharacterService.deleteCharacter(
    ctx,
    Player,
    'PilotOne',
    'character-999'
  );
  assert.equal(noOwnership, null);

  Player.findOneAndUpdate = () => ({
    characters: [{ id: 'character-2' }],
    toObject: () => ({ characters: [{ id: 'character-2' }] }),
  });
  const deleted = await playerCharacterService.deleteCharacter(
    ctx,
    Player,
    'PilotOne',
    'character-1'
  );
  assert.equal(deleted.characters.length, 1);
  assert.equal(deleted.characters[0].id, 'character-2');
});

test('relationship upsert is ownership scoped and rejects deleted character', async () => {
  const ctx = new MessageHandlerContext();
  ctx.normalizePlayerName = () => 'pilotone';
  ctx.buildPlayerNameQuery = () => ({ playerNameNormalized: 'pilotone' });
  const Player = {
    findOne() {
      return {
        lean: async () => ({ characters: [] }),
      };
    },
  };
  const CharacterContact = {
    findOneAndUpdate() {
      throw new Error('orphan upsert must not reach relationship storage');
    },
  };
  const result = await upsertCharacterContact(
    ctx,
    CharacterContact,
    null,
    Player,
    { characterId: 'character-deleted', npcId: 'npc-1', lastKnownName: 'NPC' },
    'PilotOne'
  );
  assert.equal(result, null);
});

test('relationship upsert is unique, rename propagation updates snapshots, and character deletion removes rows', async () => {
  const ctx = new MessageHandlerContext();
  const rows = new Map();
  const CharacterContact = {
    findOneAndUpdate(filter, update) {
      const key = `${filter.characterId}:${filter.npcId}`;
      const previous = rows.get(key);
      const next = {
        ...previous,
        characterId: filter.characterId,
        npcId: filter.npcId,
        ...update.$set,
      };
      rows.set(key, next);
      return { lean: async () => structuredClone(next) };
    },
  };

  await upsertCharacterContact(ctx, CharacterContact, null, null, {
    characterId: 'character-1',
    npcId: 'npc-1',
    lastKnownName: 'Old Name',
  });
  await upsertCharacterContact(ctx, CharacterContact, null, null, {
    characterId: 'character-1',
    npcId: 'npc-1',
    lastKnownName: 'Old Name',
  });
  assert.equal(rows.size, 1);

  CharacterContact.updateMany = async (filter, update) => {
    for (const [key, row] of rows) {
      if (row.npcId === filter.npcId) {
        rows.set(key, { ...row, ...update.$set });
      }
    }
    return { modifiedCount: rows.size };
  };
  await updateNpcContactNames(ctx, CharacterContact, 'npc-1', 'New Name');
  assert.equal([...rows.values()][0].lastKnownName, 'New Name');

  CharacterContact.deleteMany = async (filter) => {
    let deleted = 0;
    for (const [key, row] of rows) {
      if (row.characterId === filter.characterId) {
        rows.delete(key);
        deleted++;
      }
    }
    return { deletedCount: deleted };
  };
  assert.equal(await deleteCharacterContacts(ctx, CharacterContact, 'character-1'), 1);
  assert.equal(rows.size, 0);
});
