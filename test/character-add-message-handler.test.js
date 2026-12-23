'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { CharacterAddMessageHandler } = require('../src/handlers/character-add-message-handler');
const { CHARACTER_ADD_RESPONSE_EVENT } = require('../src/model/character-add');
const { starterPosition } = require('../src/model/starter-belt');

const {
  createMockSocket,
  createTestContext,
  seedPlayer,
} = require('../test-support/message-handler-test-helpers');

test('CharacterAddMessageHandler adds a character and emits response', async () => {
  const context = createTestContext();
  context.gameClock = {
    read: () => ({
      status: 'supported',
      durability: 'durable-mongo-game-state',
      timeScaleId: 'stellar:unix-ms-uniform:v1',
      epochMs: 1776384000000,
      generation: 1,
      lineage: 'test-clock',
      running: true,
    }),
    persistAsync: async () => true,
  };
  seedPlayer(context, {
    playerName: 'BuilderPilot',
    sessionKey: 'session-1',
  });
  const handler = new CharacterAddMessageHandler(context);
  const socket = createMockSocket();

  const response = await handler.handle(socket, {
    playerName: 'builderpilot',
    sessionKey: 'session-1',
    characterName: 'RangerOne',
  });

  assert.deepEqual(response, {
    success: true,
    message: 'Character added successfully',
    playerName: 'BuilderPilot',
    characterName: 'RangerOne',
    characterId: 'player-1',
  });
  assert.equal(socket.events[0].eventName, CHARACTER_ADD_RESPONSE_EVENT);
  const characters = context.getCharacters('builderpilot');
  assert.equal(characters.length, 1);
  assert.equal(characters[0].id, 'player-1');
  assert.equal(characters[0].characterName, 'RangerOne');
  assert.equal(characters[0].createdAt, '2026-04-17T00:00:00.000Z');
  const { navigationPlacement, ...starterShip } = characters[0].ships[0];
  assert.equal(navigationPlacement.placementRule, 'starter-belt-sol-xy-v1');
  assert.deepEqual(
    [starterShip],
    [
      {
        id: 'player-1-ship-1',
        name: 'RangerOne Ship 1',
        model: 'Scavenger Pod',
        tier: 1,
        createdAt: '2026-04-17T00:00:00.000Z',
        inventory: [
          {
            itemId: 'player-1-ship-1-item-1',
            itemType: 'expendable-dart-drone',
          },
          {
            itemId: 'player-1-ship-1-starter-propulsion-manifold',
            itemType: 'propulsion-manifold',
          },
          {
            itemId: 'player-1-ship-1-starter-sensor-array',
            itemType: 'sensor-array',
          },
          {
            itemId: 'player-1-ship-1-starter-transponder',
            itemType: 'transponder',
          },
          {
            itemId: 'player-1-ship-1-starter-power-distribution-bus',
            itemType: 'power-distribution-bus',
          },
          {
            itemId: 'player-1-ship-1-starter-ship-tractor-beam',
            itemType: 'ship-tractor-beam',
          },
        ],
        status: null,
        spatial: {
          solarSystemId: 'sol',
          frame: 'barycentric',
          positionKm: starterPosition('player-1'),
          epochMs: 1776384000000,
        },
        launchable: true,
        damageProfile: null,
        ownership: {
          ownerType: 'player-character',
          playerId: 'player-seeded',
          characterId: 'player-1',
          npcId: null,
          factionId: null,
        },
      },
    ]
  );
  assert.deepEqual(characters[0].missions, [
    {
      missionId: 'first-target',
      status: 'available',
      updatedAt: '2026-04-17T00:00:00.000Z',
    },
  ]);
  assert.deepEqual(characters[0].creditLedger, [
    {
      id: characters[0].creditLedger[0].id,
      type: 'put',
      amount: 425,
      description: 'Starting credits',
      timestamp: '2026-04-17T00:00:00.000Z',
      referenceId: null,
    },
  ]);
  assert.ok(characters[0].creditLedger[0].id);
  assert.deepEqual(context.getItem('player-1-ship-1-item-1'), {
    id: 'player-1-ship-1-item-1',
    itemType: 'expendable-dart-drone',
    displayName: 'Expendable Dart Drone',
    state: 'contained',
    damageStatus: 'intact',
    container: {
      containerType: 'ship',
      containerId: 'player-1-ship-1',
    },
    owningPlayerId: 'player-seeded',
    owningCharacterId: 'player-1',
    ownership: {
      ownerType: 'player-character',
      playerId: 'player-seeded',
      characterId: 'player-1',
      npcId: null,
      factionId: null,
    },
    spatial: null,
    createdAt: '2026-04-17T00:00:00.000Z',
    updatedAt: '2026-04-17T00:00:00.000Z',
    destroyedAt: null,
    destroyedReason: null,
    tier: 1,
    launchable: true,
    quantity: 1,
  });
  for (const type of ['sensor-array', 'transponder']) {
    const item = context.getItem(`player-1-ship-1-starter-${type}`);
    assert.equal(item.tier, 1);
    assert.equal(item.damageStatus, 'intact');
  }
  assert.deepEqual(context.getItem('player-1-ship-1-starter-propulsion-manifold'), {
    id: 'player-1-ship-1-starter-propulsion-manifold',
    itemType: 'propulsion-manifold',
    displayName: 'Propulsion Manifold',
    state: 'contained',
    damageStatus: 'damaged',
    container: {
      containerType: 'ship',
      containerId: 'player-1-ship-1',
    },
    owningPlayerId: 'player-seeded',
    owningCharacterId: 'player-1',
    ownership: {
      ownerType: 'player-character',
      playerId: 'player-seeded',
      characterId: 'player-1',
      npcId: null,
      factionId: null,
    },
    spatial: null,
    createdAt: '2026-04-17T00:00:00.000Z',
    updatedAt: '2026-04-17T00:00:00.000Z',
    destroyedAt: null,
    destroyedReason: null,
    tier: 1,
    launchable: false,
    quantity: 1,
  });
  assert.deepEqual(context.getItem('player-1-ship-1-starter-ship-tractor-beam'), {
    id: 'player-1-ship-1-starter-ship-tractor-beam',
    itemType: 'ship-tractor-beam',
    displayName: 'Tractor Beam',
    state: 'contained',
    damageStatus: 'damaged',
    container: {
      containerType: 'ship',
      containerId: 'player-1-ship-1',
    },
    owningPlayerId: 'player-seeded',
    owningCharacterId: 'player-1',
    ownership: {
      ownerType: 'player-character',
      playerId: 'player-seeded',
      characterId: 'player-1',
      npcId: null,
      factionId: null,
    },
    spatial: null,
    createdAt: '2026-04-17T00:00:00.000Z',
    updatedAt: '2026-04-17T00:00:00.000Z',
    destroyedAt: null,
    destroyedReason: null,
    tier: 1,
    launchable: false,
    quantity: 1,
  });
});
