'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { MissionUpsertMessageHandler } = require('../src/handlers/mission-upsert-message-handler');
const { MISSION_UPSERT_RESPONSE_EVENT } = require('../src/model/mission-upsert');

const {
  createMockSocket,
  createTestContext,
  seedPlayer,
} = require('../test-support/message-handler-test-helpers');

function starterPod(overallStatus) {
  return {
    id: 'character-1-ship-1', shipName: 'RangerOne Ship 1', model: 'Scavenger Pod', tier: 1,
    createdAt: '2026-04-17T00:00:00.000Z', inventory: [],
    spatial: { solarSystemId: 'sol', frame: 'barycentric', positionKm: { x: 1, y: 2, z: 3 }, epochMs: 1776384000000 },
    damageProfile: { overallStatus, summary: 'Cold boot', origin: 'cold-boot-scripted', updatedAt: '2026-04-17T00:00:00.000Z', systems: [] },
    ownership: { ownerType: 'player-character', playerId: 'player-seeded', characterId: 'character-1', npcId: null, factionId: null },
  };
}

function seedMissionPilot(context, missions = [], podStatus = 'intact') {
  seedPlayer(context, {
    playerName: 'MissionPilot',
    sessionKey: 'session-1',
    characters: [
      {
        id: 'character-1',
        characterName: 'RangerOne',
        starterEpochMs: 1776384000000,
        ships: [starterPod(podStatus)],
        missions: missions.some((mission) => mission.missionId === 'first-target')
          ? missions
          : [{ missionId: 'first-target', status: 'available' }, ...missions],
      },
    ],
  });
}

function createRequestIdentity(overrides = {}) {
  return {
    operation: 'mission-upsert',
    entityType: 'mission',
    containerId: 'character-1',
    ...overrides,
  };
}

test('MissionUpsertMessageHandler echoes correlationId and requestIdentity on success and validation error', async () => {
  const context = createTestContext();
  seedMissionPilot(context, []);
  const handler = new MissionUpsertMessageHandler(context);

  const successSocket = createMockSocket();
  const successRequest = {
    playerName: 'MissionPilot',
    characterId: 'character-1',
    missionId: 'first-target',
    status: 'active',
    sessionKey: 'session-1',
    correlationId: 'f5d5cc38-e8f1-4e58-b775-1b86800fbc8c',
    requestIdentity: createRequestIdentity(),
  };
  const successResponse = await handler.handle(successSocket, successRequest);
  assert.equal(successResponse.correlationId, successRequest.correlationId);
  assert.deepEqual(successResponse.requestIdentity, successRequest.requestIdentity);

  const errorSocket = createMockSocket();
  const errorRequest = {
    playerName: 'MissionPilot',
    characterId: 'character-1',
    missionId: 'first-target',
    sessionKey: 'session-1',
    correlationId: '64af3477-f07e-4648-b0f1-fcf1fb646638',
    requestIdentity: createRequestIdentity({ containerId: 'character-9' }),
  };
  const errorResponse = await handler.handle(errorSocket, errorRequest);
  assert.equal(errorResponse.success, false);
  assert.equal(errorResponse.correlationId, errorRequest.correlationId);
  assert.deepEqual(errorResponse.requestIdentity, errorRequest.requestIdentity);
});

test('MissionUpsertMessageHandler upserts mission progress to a character', async () => {
  const context = createTestContext();
  seedMissionPilot(context, []);

  const handler = new MissionUpsertMessageHandler(context);
  const socket = createMockSocket();

  const response = await handler.handle(socket, {
    playerName: 'missionpilot',
    characterId: 'character-1',
    missionId: 'first-target',
    status: 'active',
    sessionKey: 'session-1',
  });

  assert.equal(response.success, true);
  assert.equal(response.message, 'Mission recorded successfully');
  assert.equal(response.playerName, 'MissionPilot');
  assert.equal(response.characterId, 'character-1');
  assert.equal(response.mission.missionId, 'first-target');
  assert.equal(response.mission.status, 'active');
  assert.equal(response.mission.updatedAt, '2026-04-17T00:00:00.000Z');

  const missions = context.getCharacters('missionpilot')[0].missions;
  const mission = missions.find((entry) => entry.missionId === 'first-target');
  assert.ok(mission);
  assert.equal(mission.status, 'active');
  assert.equal(socket.events[0].eventName, MISSION_UPSERT_RESPONSE_EVENT);
  assert.notEqual(socket.events[0].eventName, 'add-mission-response');
});

test('MissionUpsertMessageHandler updates existing mission (upsert)', async () => {
  const context = createTestContext();
  seedMissionPilot(context, [
    {
      missionId: 'first-target',
      status: 'active',
      updatedAt: '2026-04-01T00:00:00.000Z',
    },
  ]);

  const handler = new MissionUpsertMessageHandler(context);
  const socket = createMockSocket();

  const response = await handler.handle(socket, {
    playerName: 'MissionPilot',
    characterId: 'character-1',
    missionId: 'first-target',
    status: 'completed',
    sessionKey: 'session-1',
  });

  assert.equal(response.success, true);
  assert.equal(response.mission.status, 'completed');
  assert.equal(response.mission.updatedAt, '2026-04-17T00:00:00.000Z');

  const mission = context
    .getCharacters('missionpilot')[0]
    .missions.find((entry) => entry.missionId === 'first-target');
  assert.ok(mission);
  assert.equal(mission.status, 'completed');
  assert.equal(socket.events[0].eventName, MISSION_UPSERT_RESPONSE_EVENT);
});

test('MissionUpsertMessageHandler requires status field', async () => {
  const context = createTestContext();
  seedMissionPilot(context, []);

  const handler = new MissionUpsertMessageHandler(context);
  const socket = createMockSocket();

  const response = await handler.handle(socket, {
    playerName: 'MissionPilot',
    characterId: 'character-1',
    missionId: 'first-target',
    sessionKey: 'session-1',
    // status omitted intentionally
  });

  assert.equal(response.success, false);
  assert.equal(response.message, 'playerName, characterId, missionId, and status are required');
  assert.equal(socket.events[0].eventName, MISSION_UPSERT_RESPONSE_EVENT);
});

test('MissionUpsertMessageHandler buildResponse rejects unregistered player', () => {
  const context = createTestContext();
  // No player seeded — validate buildResponse path directly

  const handler = new MissionUpsertMessageHandler(context);

  const response = handler.buildResponse({
    playerName: 'UnknownPlayer',
    characterId: 'character-1',
    missionId: 'first-target',
    status: 'available',
    sessionKey: 'session-1',
  });

  assert.equal(response.success, false);
  assert.equal(response.message, 'Player is not registered');
});

test('MissionUpsertMessageHandler rejects unknown character', async () => {
  const context = createTestContext();
  seedMissionPilot(context, []);

  const handler = new MissionUpsertMessageHandler(context);
  const socket = createMockSocket();

  const response = await handler.handle(socket, {
    playerName: 'MissionPilot',
    characterId: 'no-such-character',
    missionId: 'first-target',
    status: 'available',
    sessionKey: 'session-1',
  });

  assert.equal(response.success, false);
  assert.equal(response.message, 'Character is not in player list');
  assert.equal(socket.events[0].eventName, MISSION_UPSERT_RESPONSE_EVENT);
});

test('MissionUpsertMessageHandler handles all canonical status values', async () => {
  const canonicalStatuses = ['available', 'active', 'completed'];

  for (const status of canonicalStatuses) {
    const context = createTestContext();
    seedMissionPilot(context, [{ missionId: 'm-01', status: 'available' }]);

    const handler = new MissionUpsertMessageHandler(context);
    const socket = createMockSocket();

    const response = await handler.handle(socket, {
      playerName: 'MissionPilot',
      characterId: 'character-1',
      missionId: 'm-01',
      status,
      sessionKey: 'session-1',
    });

    assert.equal(response.success, true, `Expected success for status "${status}"`);
    assert.equal(response.mission.status, status);
  }
});

test('MissionUpsertMessageHandler rejects unknown mission ids', async () => {
  const context = createTestContext();
  seedMissionPilot(context, []);

  const handler = new MissionUpsertMessageHandler(context);
  const socket = createMockSocket();

  const response = await handler.handle(socket, {
    playerName: 'MissionPilot',
    characterId: 'character-1',
    missionId: 'not-in-catalog',
    status: 'available',
    sessionKey: 'session-1',
  });

  assert.equal(response.success, false);
  assert.ok(response.message.includes('missionId must be one of'));
});

test('first-target does not generate a field when its storage query fails', async () => {
  const context = createTestContext({ seedDefaults: false });
  context.databaseService = {
    async getCelestialBodies() {
      throw new Error('storage unavailable');
    },
  };
  const handler = new MissionUpsertMessageHandler(context);
  await assert.rejects(
    handler.ensureStarterMissionAsteroidsAsync({
      missionId: 'first-target',
      status: 'active',
      characterId: 'character-1',
    }),
    /storage unavailable/
  );
  assert.equal(context.celestialBodiesById.size, 0);
});

test('MissionUpsertMessageHandler seeds first-target asteroid field on mission start', async () => {
  const context = createTestContext();
  seedMissionPilot(context, []);

  const handler = new MissionUpsertMessageHandler(context);
  const socket = createMockSocket();

  const response = await handler.handle(socket, {
    playerName: 'MissionPilot',
    characterId: 'character-1',
    missionId: 'first-target',
    status: 'active',
    sessionKey: 'session-1',
  });

  assert.equal(response.success, true);

  const seededField = await context.getCelestialBodiesAsync({
    createdByCharacterId: 'character-1',
    missionId: 'first-target',
  });

  assert.equal(seededField.length, 10);
  assert.ok(seededField.every((body) => body.state === 'unscanned'));
  assert.ok(seededField.every((body) => body.missionId === 'first-target'));
  assert.ok(seededField.every((body) => body.sourceScanId));
  assert.ok(seededField.every((body) => body.bodyType === 'asteroid'));
  for (const [index, body] of seededField.entries()) {
    const radiusKm = Math.hypot(body.localOffsetKm.x, body.localOffsetKm.z);
    assert.ok(radiusKm >= 6 - 1e-9 && radiusKm <= 20 + 1e-9);
    assert.ok(Math.abs(body.localOffsetKm.y) <= 4);
    assert.equal(body.spatial.epochMs, 1776384000000);
    assert.equal(body.spatial.frame, 'barycentric');
    assert.ok(
      Math.abs(body.localOffsetKm.x - (body.spatial.positionKm.x - body.clusterCenterKm.x)) < 1e-6
    );
    assert.ok(
      Math.abs(body.localOffsetKm.y - (body.spatial.positionKm.y - body.clusterCenterKm.y)) < 1e-6
    );
    assert.ok(
      Math.abs(body.localOffsetKm.z - (body.spatial.positionKm.z - body.clusterCenterKm.z)) < 1e-6
    );
  }
  assert.ok(seededField.every((body) => typeof body.clusterId === 'string' && body.clusterId));
  assert.ok(
    seededField.every(
      (body) =>
        body.clusterCenterKm &&
        Math.hypot(body.clusterCenterKm.x, body.clusterCenterKm.y) > 2.1 * 149597870.7
    )
  );
  assert.ok(seededField.every((body) => typeof body.distanceFromClusterCenterKm === 'number'));
  assert.ok(
    seededField.every(
      (body) =>
        body.physicalCatalog &&
        typeof body.physicalCatalog.estimatedDiameterM === 'number' &&
        typeof body.physicalCatalog.estimatedMassKg === 'number' &&
        typeof body.physicalCatalog.radiusKm === 'number'
    )
  );
  assert.ok(
    seededField.every(
      (body) =>
        body.visualization &&
        typeof body.visualization.colorHex === 'string' &&
        typeof body.visualization.textureKey === 'string'
    )
  );
});

test('MissionUpsertMessageHandler does not duplicate first-target asteroid field on repeated start', async () => {
  const context = createTestContext();
  seedMissionPilot(context, []);

  const handler = new MissionUpsertMessageHandler(context);
  const socket = createMockSocket();

  await handler.handle(socket, {
    playerName: 'MissionPilot',
    characterId: 'character-1',
    missionId: 'first-target',
    status: 'active',
    sessionKey: 'session-1',
  });

  await handler.handle(socket, {
    playerName: 'MissionPilot',
    characterId: 'character-1',
    missionId: 'first-target',
    status: 'active',
    sessionKey: 'session-1',
  });

  const seededField = await context.getCelestialBodiesAsync({
    createdByCharacterId: 'character-1',
    missionId: 'first-target',
  });

  assert.equal(seededField.length, 10);
});

test('MissionUpsertMessageHandler rejects non-canonical status with structured message', async () => {
  const context = createTestContext();
  seedMissionPilot(context, []);

  const handler = new MissionUpsertMessageHandler(context);
  const response = await handler.handle(createMockSocket(), {
    playerName: 'MissionPilot',
    characterId: 'character-1',
    missionId: 'm-01',
    status: 'paused',
    sessionKey: 'session-1',
  });

  assert.equal(response.success, false);
  assert.equal(response.message, 'status must be one of: available, active, completed');
});

test('MissionUpsertMessageHandler surfaces persistence unsupported-status failures without generic fallback', async () => {
  const context = createTestContext();
  seedMissionPilot(context, [{ missionId: 'm-01', status: 'available' }]);
  context.addOrUpdateMissionAsync = async () => {
    throw new Error(
      'Mission persistence rejected unsupported status: accepted. Allowed values: available, active, completed'
    );
  };

  const handler = new MissionUpsertMessageHandler(context);
  const response = await handler.handle(createMockSocket(), {
    playerName: 'MissionPilot',
    characterId: 'character-1',
    missionId: 'm-01',
    status: 'active',
    sessionKey: 'session-1',
  });

  assert.equal(response.success, false);
  assert.equal(
    response.message,
    'Mission persistence rejected unsupported status: accepted. Allowed values: available, active, completed'
  );
});

test('MissionUpsertMessageHandler completing first-target unlocks dependent missions once', async () => {
  const context = createTestContext();
  seedMissionPilot(context, []);
  const handler = new MissionUpsertMessageHandler(context);

  const payload = {
    playerName: 'MissionPilot',
    characterId: 'character-1',
    missionId: 'first-target',
    status: 'completed',
    sessionKey: 'session-1',
  };

  const firstResponse = await handler.handle(createMockSocket(), payload);
  assert.equal(firstResponse.success, true);

  const secondResponse = await handler.handle(createMockSocket(), payload);
  assert.equal(secondResponse.success, true);

  const missions = context.getCharacters('missionpilot')[0].missions;
  const missionIds = missions.map((mission) => mission.missionId);

  assert.equal(missionIds.includes('m-01'), false);
  assert.equal(missionIds.filter((missionId) => missionId === 'jax-first-call').length, 1);
  assert.equal(missionIds.filter((missionId) => missionId === 'sq-02').length, 1);
  assert.equal(missionIds.filter((missionId) => missionId === 'sq-03').length, 1);

  const firstCall = missions.find((mission) => mission.missionId === 'jax-first-call');
  const sq02 = missions.find((mission) => mission.missionId === 'sq-02');
  const sq03 = missions.find((mission) => mission.missionId === 'sq-03');
  assert.equal(firstCall.status, 'active');
  for (const missionId of ['m-01', 'jax-first-call']) {
    const rejected = await handler.handle(createMockSocket(), { ...payload, missionId });
    assert.equal(rejected.success, false);
    assert.equal(rejected.reason, missionId === 'm-01' ? 'first-call-required' : 'server-managed');
  }
  assert.equal(sq02.status, 'available');
  assert.equal(sq03.status, 'available');
});

test('first-target completion requires the persisted starter Pod repair and stays idempotent', async () => {
  const context = createTestContext();
  seedMissionPilot(context, [{ missionId: 'first-target', status: 'active' }], 'damaged');
  const handler = new MissionUpsertMessageHandler(context);
  const payload = {
    playerName: 'MissionPilot', characterId: 'character-1', missionId: 'first-target',
    status: 'completed', sessionKey: 'session-1', statusDetail: JSON.stringify({ repair_scavenger_pod: 'completed' }),
  };
  const missions = () => context.getCharacters('missionpilot')[0].missions;

  const socket = createMockSocket();
  const rejected = await handler.handle(socket, payload);
  assert.equal(rejected.reason, 'repair-required');
  assert.equal(rejected.success, false);
  assert.equal('mission' in rejected, false);
  assert.deepEqual(socket.events.map((e) => [e.eventName, e.payload.reason]),
    [[MISSION_UPSERT_RESPONSE_EVENT, 'repair-required']]);
  assert.deepEqual(missions().map((m) => [m.missionId, m.status]), [['first-target', 'active']]);
  assert.equal(context.getPlayer('missionpilot').firstCall, undefined);

  const pod = context.getCharacters('missionpilot')[0].ships[0];
  pod.damageProfile.overallStatus = 'intact';
  assert.equal((await handler.handle(createMockSocket(), payload)).success, true);
  assert.equal(context.getPlayer('missionpilot').firstCall.assigneeCharacterId, 'character-1');

  pod.damageProfile.overallStatus = 'damaged';
  assert.equal((await handler.handle(createMockSocket(), payload)).success, true);
  const ids = missions().map((m) => m.missionId);
  assert.equal(ids.filter((id) => id === 'jax-first-call').length, 1);
  assert.equal(ids.includes('m-01'), false);
});

test('repaired starter Pod proves repair only with positive matching ownership', async () => {
  const payload = {
    playerName: 'MissionPilot', characterId: 'character-1', missionId: 'first-target',
    status: 'completed', sessionKey: 'session-1',
  };
  const owner = starterPod('intact').ownership;
  for (const [label, ownership] of [
    ['missing', undefined], ['null', null], ['npc', { ...owner, ownerType: 'npc-pirate' }],
    ['other player', { ...owner, playerId: 'player-other' }],
    ['other character', { ...owner, characterId: 'character-2' }],
  ]) {
    const context = createTestContext();
    seedMissionPilot(context, [{ missionId: 'first-target', status: 'active' }]);
    const pod = context.getCharacters('missionpilot')[0].ships[0];
    if (ownership === undefined) delete pod.ownership;
    else pod.ownership = ownership;
    const response = await new MissionUpsertMessageHandler(context).handle(createMockSocket(), payload);
    assert.equal(response.reason, 'repair-required', label);
    assert.equal(context.getPlayer('missionpilot').firstCall, undefined, label);
  }
  const context = createTestContext();
  seedMissionPilot(context, [{ missionId: 'first-target', status: 'completed' }]);
  delete context.getCharacters('missionpilot')[0].ships[0].ownership;
  assert.equal((await new MissionUpsertMessageHandler(context).handle(createMockSocket(), payload)).success, true);
});

test('MissionUpsertMessageHandler echoes requestId when present', async () => {
  const context = createTestContext();
  seedMissionPilot(context, [{ missionId: 'm-01', status: 'available' }]);
  const handler = new MissionUpsertMessageHandler(context);

  const response = await handler.handle(createMockSocket(), {
    playerName: 'MissionPilot',
    characterId: 'character-1',
    missionId: 'm-01',
    status: 'active',
    requestId: 'req-123',
    sessionKey: 'session-1',
  });

  assert.equal(response.success, true);
  assert.equal(response.requestId, 'req-123');
});

test('MissionUpsertMessageHandler emits mission-upsert-response and never add-mission-response', async () => {
  const context = createTestContext();
  seedMissionPilot(context, []);

  const handler = new MissionUpsertMessageHandler(context);
  const socket = createMockSocket();

  await handler.handle(socket, {
    playerName: 'MissionPilot',
    characterId: 'character-1',
    missionId: 'first-target',
    status: 'active',
    sessionKey: 'session-1',
    correlationId: 'e1297d52-37b0-4420-a5a3-4535a634ee29',
    requestIdentity: createRequestIdentity(),
  });

  assert.equal(socket.events.length, 1);
  assert.equal(socket.events[0].eventName, 'mission-upsert-response');
  assert.notEqual(socket.events[0].eventName, 'add-mission-response');
});
