'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { BSON } = require('mongoose').mongo;
const { MessageHandlerContext } = require('../src/handlers/message-handler-context');
const {
  registerSocketHandlers,
  emitLogLevel,
  SOCKET_HANDLER_REGISTRY,
} = require('../src/handlers/socket-handler-registry');
const { communicationHandlers } = require('../src/handlers/communications-message-handler');
const { ContactListMessageHandler } = require('../src/handlers/contact-list-message-handler');
const { MissionListMessageHandler } = require('../src/handlers/mission-list-message-handler');
const { MissionUpsertMessageHandler } = require('../src/handlers/mission-upsert-message-handler');
const {
  CharacterDeleteMessageHandler,
} = require('../src/handlers/character-delete-message-handler');
const { buildJaxSeed, JAX_ID } = require('../src/model/captain-seed');
const { createSchemaValidator } = require('../src/model/schema-validator');
const { DatabaseService } = require('../src/db/service');
const { createCommunicationStore } = require('../src/db/service/communications');
const { assignFirstCall } = require('../src/model/mission');
const { createCelestialBody } = require('../test-support/message-handler-test-helpers');
const models = require('../src/db/models');

const schemas = createSchemaValidator({ allErrors: true });
for (const name of ['spatial-state', 'communications', 'contact-list-response']) {
  schemas.addSchema(require(`../api/schemas/${name}.schema.json`), `${name}.schema.json`);
}

// Keep the Mongoose casts, guards and validators in the test path, without opening a connection.
function mockCollection(t, Model) {
  const rows = new Map();
  const matching = (filter) =>
    [...rows.values()].filter((row) =>
      Object.entries(filter).every(([key, value]) => row[key] === value)
    );
  const updateRow = async (filter, update, options) => {
    let row = matching(filter)[0];
    if (!row && options.upsert) row = { _id: filter._id, ...update.$setOnInsert };
    if (!row) return null;
    Object.assign(row, update.$set);
    if (update.$inc) row.revision += update.$inc.revision;
    if (update.$max) row.lastSeen = Math.max(row.lastSeen, update.$max.lastSeen);
    const stored = BSON.deserialize(BSON.serialize(row));
    rows.set(row._id, stored);
    return structuredClone(stored);
  };
  t.mock.method(Model.collection, 'findOneAndUpdate', updateRow);
  t.mock.method(Model.collection, 'updateOne', async (...args) => {
    await updateRow(...args);
    return { acknowledged: true };
  });
  t.mock.method(Model.collection, 'findOne', async (filter) =>
    structuredClone(matching(filter).at(-1) || null)
  );
  t.mock.method(Model.collection, 'find', (filter, options) => ({
    async toArray() {
      const result = matching(filter)
        .reverse()
        .slice(options.skip || 0);
      return structuredClone(options.limit ? result.slice(0, options.limit) : result);
    },
  }));
  return rows;
}

function fixture(t) {
  t.mock.timers.enable({ apis: ['Date'], now: 1800000000000 });
  const contacts = mockCollection(t, models.FleetContact);
  const calls = mockCollection(t, models.NpcCall);
  const turns = mockCollection(t, models.NpcTurn);
  const jax = buildJaxSeed(new Date());
  const captains = [jax];
  const origin = { id: 'c1', epochMs: Date.now(), x: 9, y: -1.4, z: -5.5 };
  const spatial = (x) => ({
    solarSystemId: 'sol',
    frame: 'barycentric',
    epochMs: Date.now(),
    positionKm: { x, y: 0, z: 0 },
  });
  const player = {
    playerName: 'Pilot',
    playerId: 'p1',
    sessionKey: 'ok',
    encounterOrigin: origin,
    characters: ['c1', 'c2'].map((id) => ({
      id,
      characterName: `Pilot ${id}`,
      missions: [{ missionId: 'first-target', status: 'completed' }],
      ships: [
        {
          id: `ship-${id}`,
          shipName: 'Pod',
          spatial: spatial(100),
          ownership: { ownerType: 'player-character', playerId: 'p1', characterId: id },
        },
      ],
    })),
  };
  const items = [
    {
      itemType: 'sensor-array',
      tier: 1,
      state: 'contained',
      damageStatus: 'intact',
      container: { containerId: 'ship-c1', containerType: 'ship' },
      owningPlayerId: 'p1',
      owningCharacterId: 'c1',
    },
  ];
  const body = createCelestialBody({
    id: 'rock',
    bodyType: 'asteroid',
    state: 'unscanned',
    observability: { visibility: 'visible', scanState: 'unscanned' },
    spatial: spatial(100),
  });
  const playerDocument = () =>
    Object.assign(structuredClone(player), {
      increment() {},
      markModified() {},
      async save() {
        Object.assign(player, { characters: this.characters, firstCall: this.firstCall });
      },
      toObject() {
        return structuredClone(player);
      },
    });
  const store = createCommunicationStore({
    ...models,
    Player: {
      async findOne({ playerId }) {
        assert.equal(playerId, player.playerId);
        return playerDocument();
      },
    },
  });
  store.captains = async () => structuredClone(captains);
  const db = {
    communications: store,
    async getPlayerByName() {
      return structuredClone(player);
    },
    async getItemsByContainer() {
      return items;
    },
    async getCelestialBodyById(id) {
      return body.id === id ? body : null;
    },
    async confirmAsteroidScan(rock) {
      rock.observability.scanState = 'scanned';
      return rock;
    },
    async getSeededNpcOwners() {
      return [];
    },
  };
  const ctx = new MessageHandlerContext({ databaseService: db, log: () => {} });
  ctx.cachePlayer(player);
  ctx.cacheCharacters(player.playerName, player.characters);
  ctx.getMarketsAsync = async () => [
    { siteType: 'station', siteName: 'Ceres', spatial: spatial(50) },
  ];
  const request = async (operation, fields = {}, characterId = 'c1') => {
    const listeners = new Map();
    const replies = [];
    const socket = {
      on: (name, listener) => listeners.set(name, listener),
      emit: (name, data) => replies.push({ name, data }),
    };
    registerSocketHandlers(
      socket,
      {
        ...communicationHandlers(ctx),
        contactListMessageHandler: new ContactListMessageHandler(ctx),
      },
      ctx
    );
    const payload = {
      playerName: 'Pilot',
      sessionKey: 'ok',
      characterId,
      shipId: `ship-${characterId}`,
      correlationId: randomUUID(),
      requestIdentity: { operation, entityType: 'contact', containerId: characterId },
      ...fields,
    };
    await listeners.get(`${operation}-request`)(payload);
    const { name, data } = replies.at(-1);
    assert.equal(name, `${operation}-response`);
    assert.equal(data.correlationId, payload.correlationId);
    assert.deepEqual(data.requestIdentity, payload.requestIdentity);
    const validator = schemas.getSchema(
      operation === 'contact-list'
        ? 'contact-list-response.schema.json'
        : `communications.schema.json#/definitions/${operation.replace(/-([a-z])/g, (_, c) => c.toUpperCase())}Response`
    );
    assert.ok(validator(data), schemas.errorsText(validator.errors));
    return data;
  };
  const progress = (characterId = 'c1') =>
    new MissionListMessageHandler(ctx).buildResponse({ playerName: 'Pilot', characterId });
  const callId = randomUUID();
  const call = (action, fields = {}, id) =>
    request('npc-call', { action, callId, npcId: JAX_ID, ...fields }, id);
  const assign = () => assignFirstCall(player, player.characters[0], new Date().toISOString());
  const discover = async () => {
    const [target] = (await request('encounter-list')).encounters;
    const { encounter } = await request('target-scan', {
      targetType: 'ship',
      targetId: target.encounterId,
    });
    assert.equal(encounter.broadcast.npcId, JAX_ID);
    const saved = await request('contact-add', { encounterId: target.encounterId, npcId: JAX_ID });
    assert.equal(saved.saved, true);
  };
  return {
    ctx,
    player,
    playerDocument,
    items,
    captains,
    body,
    spatial,
    contacts,
    calls,
    turns,
    request,
    progress,
    call,
    callId,
    assign,
    discover,
    tick: (ms) => t.mock.timers.tick(ms),
  };
}

test('fleet identification, separate save, cross-speaker retry, account isolation and mission guidance', async (t) => {
  const f = fixture(t);
  const { request, progress } = f;
  assert.equal((await request('encounter-list', { sessionKey: 'bad' })).reason, 'invalid-session');
  assert.equal((await request('encounter-list', { shipId: 'ship-c2' })).reason, 'ship-not-found');
  assert.equal(
    (await request('encounter-list', { correlationId: 'bad' })).reason,
    'invalid-request'
  );
  const [target] = (await request('encounter-list')).encounters;
  assert.equal(target.broadcast, null);
  assert.deepEqual(target.spatial.positionKm, { x: 0, y: 0, z: 0 });
  assert.equal((await request('encounter-list', {}, 'c2')).encounters[0].shipId, target.shipId);
  const add = { encounterId: target.encounterId, npcId: JAX_ID };
  assert.equal((await request('contact-add', add)).reason, 'not-identified');
  assert.equal((await progress()).firstCall, undefined);
  f.assign();
  assert.equal((await progress()).firstCall.objective, 'scan');
  const scan = await request('target-scan', { targetType: 'ship', targetId: target.encounterId });
  assert.equal(scan.encounter.broadcast.shipName, 'Prospector\u2019s Luck');
  assert.equal((await progress()).firstCall.objective, 'add');
  assert.equal((await request('contact-list')).total, 0);
  assert.equal(
    (await request('contact-add', { ...add, npcId: 'other' })).reason,
    'broadcast-changed'
  );
  assert.deepEqual(
    (await request('encounter-list', {}, 'c2')).encounters[0].broadcast,
    scan.encounter.broadcast
  );
  await Promise.all([request('contact-add', add, 'c2'), request('contact-add', add)]);
  assert.equal(f.contacts.size, 1);
  assert.equal((await progress()).firstCall.objective, 'call');
  assert.equal((await request('contact-list', {}, 'c2')).contacts[0].callReason, 'wrong-speaker');
  assert.equal((await request('contact-list')).contacts[0].callable, true);
  f.captains.length = 0;
  const unavailable = (await request('contact-list')).contacts[0];
  assert.equal(unavailable.name, 'Jax');
  assert.equal(unavailable.status, 'unavailable');
  f.player.playerId = 'other-player';
  f.player.characters[0].ships[0].ownership.playerId = f.player.playerId;
  assert.equal((await request('contact-list')).total, 0);
});

test('both target types require a real operating scanner and use the best working tier', async (t) => {
  const f = fixture(t);
  const { items, request, body, captains } = f;
  f.player.characters[0].ships[0].spatial = f.spatial(0);
  captains.push({ ...structuredClone(captains[0]), npcId: 'another-miner' });
  const targetId = (await request('encounter-list')).encounters[1].encounterId;
  const rock = () => request('target-scan', { targetId: 'rock', targetType: 'asteroid' });
  const ship = () => request('target-scan', { targetId, targetType: 'ship' });
  const scanner = items.pop();
  assert.equal((await ship()).reason, 'scanner-missing');
  assert.equal((await rock()).reason, 'scanner-missing');
  items.push({ ...scanner, damageStatus: 'damaged', tier: 20 });
  assert.equal((await ship()).reason, 'scanner-damaged');
  assert.equal((await rock()).reason, 'scanner-damaged');
  assert.equal(body.observability.scanState, 'unscanned');
  items.push(scanner);
  assert.equal((await rock()).distanceKm, 100);
  assert.equal(body.observability.scanState, 'scanned');
  body.spatial = f.spatial(100.001);
  assert.equal((await rock()).reason, 'out-of-range');
  items.push({ ...scanner, tier: 2 });
  body.spatial = f.spatial(250);
  assert.equal((await rock()).success, true);
  body.spatial = f.spatial(250.001);
  assert.equal((await rock()).reason, 'out-of-range');
  captains[1].captain.transponder.damageStatus = 'damaged';
  assert.equal((await ship()).encounter.broadcast, null);
  assert.equal(f.contacts.size, 0);
  captains[1].captain.transponder.damageStatus = 'intact';
  assert.equal((await ship()).encounter.broadcast.npcId, 'another-miner');
});

test('only the recorded answer releases M-01; retries, cancellation and expiry cannot skip the gate', async (t) => {
  const f = fixture(t);
  await f.discover();
  assert.equal((await f.call('dial')).reason, 'first-target-required');
  f.assign();
  const blocked = await new CharacterDeleteMessageHandler(f.ctx).handle(
    { emit() {} },
    { playerName: 'Pilot', characterId: 'c1' }
  );
  assert.equal(blocked.reason, 'first-call-required');
  assert.equal((await f.call('dial', {}, 'c2')).reason, 'wrong-speaker');
  const refused = { callId: randomUUID() };
  await f.call('dial', refused);
  const captain = f.captains.pop();
  const ineligible = await f.call('dial', { callId: randomUUID() });
  assert.equal(ineligible.reason, 'unavailable');
  assert.equal(ineligible.call, undefined);
  assert.equal(f.calls.size, 1);
  f.tick(1);
  const outcome = (await f.call('poll', refused)).call;
  assert.equal(outcome.state, 'refused');
  assert.equal(outcome.notice, 'unavailable');
  f.captains.push(captain);
  assert.equal((await f.call('poll', refused)).call.state, 'refused');
  assert.equal((await f.request('call-log')).entries[0].answeredAt, null);
  assert.equal(f.player.firstCall.completed, false);
  const cancelled = { callId: randomUUID() };
  await f.call('dial', cancelled);
  assert.equal((await f.call('hang-up', cancelled)).call.state, 'cancelled');
  f.tick(100);
  assert.equal((await f.call('poll', cancelled)).call.state, 'cancelled');
  const expired = { callId: randomUUID() };
  await f.call('dial', expired);
  f.tick(30000);
  assert.equal((await f.request('call-log')).entries[0].outcome, 'disconnected');
  assert.equal((await f.call('poll', expired)).call.notice, 'expired');
  assert.equal(f.player.firstCall.completed, false);
  f.player.characters[0].ships[0].spatial = f.spatial(599584.916);
  const connecting = (await f.call('dial')).call;
  assert.equal(connecting.oneWaySeconds, 2);
  assert.deepEqual((await f.call('dial')).call, connecting);
  f.tick(3999);
  assert.equal((await f.call('poll')).call.state, 'connecting');
  assert.equal(f.player.firstCall.completed, false);
  f.tick(1);
  const answer = (await f.call('poll')).call;
  assert.equal(answer.line, 'Hello! Looks like you might be in a bit of trouble...');
  assert.equal(answer.revision, 1);
  assert.equal((await f.progress()).firstCall.objective, 'completed');
  assert.equal((await f.call('hang-up')).call.state, 'hung-up');
  assert.equal((await f.call('poll')).call.state, 'hung-up');
  for (const speaker of f.player.characters) {
    assert.equal(speaker.missions.filter((row) => row.missionId === 'm-01').length, 1);
  }
  assert.equal(f.turns.size, 1);
  const log = await f.request('call-log', { limit: 1 }, 'c2');
  assert.equal(log.hasMore, true);
  assert.equal(log.entries[0].characterId, 'c1');
  assert.ok(log.entries[0].answeredAt);
});

for (const [km, seconds] of [
  [100, 100 / 299792.458],
  [299792.458, 1],
  [599584.916, 2],
]) {
  test(`at ${km} km, goodbye stays pending until both signal legs have elapsed`, async (t) => {
    const f = fixture(t);
    await f.discover();
    f.assign();
    f.player.characters[0].ships[0].spatial = f.spatial(km);
    // Fractional milliseconds distinguish the two legs even at 100 km.
    let now = Date.now();
    t.mock.method(Date, 'now', () => now);
    const dial = (await f.call('dial')).call;
    assert.equal(dial.oneWaySeconds, seconds);
    now += seconds * 2000;
    const { revision } = (await f.call('poll')).call;
    const pending = (await f.call('reply', { revision, choiceId: 'goodbye' })).call;
    assert.equal(pending.state, 'pending');
    assert.equal(pending.line, null);
    assert.deepEqual(pending.choices, []);
    const arrival = now + seconds * 2000;
    now = arrival - 0.001;
    assert.equal((await f.call('poll')).call.state, 'pending');
    now = arrival;
    const delivered = (await f.call('poll')).call;
    assert.equal(delivered.state, 'hung-up');
    assert.match(delivered.line, /Fly safe/);
    assert.deepEqual(delivered.choices, []);
  });
}

test('the dial locale fixes the call language; later locale values are ignored', async (t) => {
  const f = fixture(t);
  await f.discover();
  f.assign();
  await f.call('dial', { locale: 'it' });
  f.tick(1);
  const answer = (await f.call('poll', { locale: 'en' })).call;
  assert.match(answer.line, /^Ciao!/);
  assert.equal(answer.choices[0].text, 'Dove posso fare le riparazioni?');
  await f.call('reply', { locale: 'en', revision: answer.revision, choiceId: 'tow' });
  f.tick(1);
  const reply = (await f.call('poll', { locale: 'en' })).call;
  assert.match(reply.line, /traino/);
  assert.equal(reply.choices[2].text, 'Ciao');
});

test('DB mode: premature first-target completion is rejected and Jax stays uncallable until the persisted Pod repair', async (t) => {
  const f = fixture(t);
  await f.discover();
  const speaker = f.player.characters[0];
  speaker.missions = [{ missionId: 'first-target', status: 'active' }];
  speaker.ships.push({
    id: 'c1-ship-1',
    model: 'Scavenger Pod',
    damageProfile: { overallStatus: 'damaged' },
    ownership: { ownerType: 'player-character', playerId: 'p1', characterId: 'c1' },
  });
  const db = f.ctx.databaseService;
  db.getMissions = async (_name, id) =>
    structuredClone(f.player.characters.find((c) => c.id === id).missions);
  const writes = [];
  db.addOrUpdateMission = async (...args) => {
    writes.push(args);
    return null;
  };
  const handler = new MissionUpsertMessageHandler(f.ctx);
  const payload = {
    playerName: 'Pilot',
    sessionKey: 'ok',
    characterId: 'c1',
    missionId: 'first-target',
    status: 'completed',
  };
  const rejected = await handler.handle({ emit() {} }, payload);
  assert.equal(rejected.reason, 'repair-required');
  assert.equal(writes.length, 0);
  assert.equal(f.player.firstCall, undefined);
  assert.equal((await f.request('contact-list')).contacts[0].callReason, 'first-target-required');
  assert.equal((await f.call('dial')).reason, 'first-target-required');
  speaker.ships.at(-1).damageProfile.overallStatus = 'intact';
  assert.equal(await handler.hasRepairedStarterPodAsync(payload), true);
});

test('only successful npc-call poll emits drop to trace; other call emits stay debug', async (t) => {
  const f = fixture(t);
  await f.discover();
  f.assign();
  const entry = SOCKET_HANDLER_REGISTRY.find((row) => row.event === 'npc-call-request');
  const level = (action, response) =>
    emitLogLevel(entry, 'npc-call-response', { action }, response);
  const dial = await f.call('dial');
  f.tick(1);
  const poll = await f.call('poll');
  const reply = await f.call('reply', { revision: poll.call.revision, choiceId: 'tow' });
  assert.equal(level('dial', dial), 'debug');
  assert.equal(level('poll', poll), 'trace');
  assert.equal(level('reply', reply), 'debug');
  assert.equal(level('hang-up', await f.call('hang-up')), 'debug');
  assert.equal(level('poll', await f.call('poll', { callId: randomUUID() })), 'debug');
  assert.equal(
    emitLogLevel(entry, 'invalid-session', { action: 'poll' }, { success: true }),
    'debug'
  );
  const contactEntry = SOCKET_HANDLER_REGISTRY.find((row) => row.event === 'contact-add-request');
  assert.equal(
    emitLogLevel(contactEntry, 'contact-add-response', { action: 'poll' }, { success: true }),
    'debug'
  );
});

test('after a restart a still-valid session hydrates the persisted roster once for guarded handlers', async (t) => {
  const f = fixture(t);
  await f.discover();
  f.assign();
  f.player.characters[0].missions.push({ missionId: 'sq-02', status: 'available' });
  const reads = [];
  const db = Object.assign(Object.create(f.ctx.databaseService), {
    async getPlayerByName(name) {
      reads.push(name);
      return name.toLowerCase() === 'pilot' ? structuredClone(f.player) : null;
    },
    async getMissions(_name, id) {
      return structuredClone(f.player.characters.find((c) => c.id === id)?.missions ?? []);
    },
  });
  const restarted = new MessageHandlerContext({ databaseService: db, log: () => {} });
  const listeners = new Map();
  const replies = [];
  registerSocketHandlers(
    { on: (n, l) => listeners.set(n, l), emit: (name, data) => replies.push({ name, data }) },
    {
      missionListMessageHandler: new MissionListMessageHandler(restarted),
      missionUpsertMessageHandler: new MissionUpsertMessageHandler(restarted),
    },
    restarted
  );
  const send = async (event, payload) => {
    await listeners.get(event)({ correlationId: randomUUID(), characterId: 'c1', ...payload });
    return { event: replies.at(-1).name, ...replies.at(-1).data };
  };

  const leaked = await send('list-missions-request', { playerName: 'Other', sessionKey: 'ok' });
  assert.equal(leaked.event, 'invalid-session');
  assert.equal(restarted.charactersByPlayer.has('other'), false);
  const invalid = await send('list-missions-request', { playerName: 'Pilot', sessionKey: 'bad' });
  assert.equal(invalid.event, 'invalid-session');

  const listed = await send('list-missions-request', { playerName: 'Pilot', sessionKey: 'ok' });
  assert.equal(listed.success, true, listed.message);
  assert.deepEqual(
    listed.missions.map((m) => m.missionId),
    ['first-target', 'jax-first-call', 'sq-02']
  );
  assert.equal(listed.firstCall.assigneeCharacterId, 'c1');
  const roster = restarted.charactersByPlayer.get('pilot');
  assert.equal(roster.length, 2);

  const upsert = await send('mission-upsert-request', {
    playerName: 'Pilot',
    sessionKey: 'ok',
    missionId: 'm-01',
    status: 'active',
  });
  assert.equal(upsert.reason, 'first-call-required');
  assert.equal(restarted.charactersByPlayer.get('pilot'), roster);

  f.player.characters = [];
  const empty = new MessageHandlerContext({ databaseService: db, log: () => {} });
  reads.length = 0;
  for (let i = 0; i < 3; i += 1)
    assert.equal(await empty.hasValidSessionAsync({ playerName: 'Pilot', sessionKey: 'ok' }), true);
  assert.deepEqual(empty.charactersByPlayer.get('pilot'), []);
  assert.equal(reads.length, 1);
});

test('unrounded range and missing positions gate calls and stop delayed replies', async (t) => {
  const f = fixture(t);
  await f.discover();
  f.assign();
  const ship = f.player.characters[0].ships[0];
  ship.spatial = null;
  assert.equal((await f.call('dial')).reason, 'position-unavailable');
  ship.spatial = f.spatial(599584.917);
  assert.equal((await f.call('dial')).reason, 'out-of-range');
  ship.spatial = f.spatial(299792.458);
  assert.equal((await f.call('dial')).call.oneWaySeconds, 1);
  f.tick(2000);
  const { revision } = (await f.call('poll')).call;
  assert.equal((await f.call('reply', { revision, choiceId: 'tow' })).call.state, 'pending');
  assert.equal((await f.call('reply', { revision, choiceId: 'tow' })).reason, 'turn-conflict');
  f.tick(1999);
  assert.equal((await f.call('poll')).call.state, 'pending');
  f.player.characters[0].ships[0].spatial = f.spatial(599584.917);
  f.tick(1);
  assert.equal((await f.call('poll')).call.state, 'disconnected');
  assert.equal((await f.call('reply', { revision, choiceId: 'tow' })).reason, 'call-ended');
  assert.equal(f.turns.size, 1);
});

test('authored station guidance waits a full round trip, recovers interrupted history and stays private', async (t) => {
  const f = fixture(t);
  await f.discover();
  f.assign();
  f.player.characters[0].ships[0].spatial = f.spatial(599584.916);
  await f.call('dial');
  f.tick(4000);
  const store = f.ctx.databaseService.communications;
  const complete = t.mock.method(store, 'completeFirstCall');
  complete.mock.mockImplementationOnce(async () => {
    throw new Error('interrupted');
  });
  assert.equal((await f.call('poll')).reason, 'internal-error');
  assert.equal(f.player.firstCall.completed, false);
  assert.equal(f.turns.size, 1);
  const answer = (await f.call('poll')).call;
  assert.equal(f.turns.size, 1);
  assert.equal(f.player.firstCall.completed, true);
  assert.equal(complete.mock.callCount(), 2);
  await f.call('reply', { choiceId: 'repairs', revision: answer.revision });
  f.tick(3999);
  assert.equal((await f.call('poll')).call.state, 'pending');
  f.tick(1);
  const delivered = (await f.call('poll')).call;
  assert.match(delivered.line, /Ceres/);
  assert.equal(f.turns.size, 2);
  assert.equal((await f.request('call-log', {}, 'c2')).entries[0].outcome, 'answered');
  assert.equal(f.calls.size, 1);
});

test('a timed-out or lost local model keeps authored replies available without recording a turn', async (t) => {
  const f = fixture(t);
  await f.discover();
  f.assign();
  f.ctx.chatModelId = 'mock';
  await f.call('dial');
  f.tick(1);
  let current = (await f.call('poll')).call;
  const controller = new AbortController();
  t.mock.method(AbortSignal, 'timeout', (duration) => {
    assert.equal(duration, 3000);
    return controller.signal;
  });
  const fetch = t.mock.method(global, 'fetch', async (_url, { signal }) => {
    controller.abort(new DOMException('deadline', 'TimeoutError'));
    signal.throwIfAborted();
  });
  for (const failure of ['timeout', 'model-unloaded']) {
    if (failure === 'model-unloaded') fetch.mock.mockImplementation(async () => ({ ok: false }));
    await f.call('reply', { question: 'Nearby repair station?', revision: current.revision });
    f.tick(1);
    current = (await f.call('poll')).call;
    assert.equal(current.notice, 'ai-unavailable');
    assert.equal(current.choices.length, 3);
    assert.equal(f.turns.size, 1);
  }
  assert.equal(fetch.mock.callCount(), 2);
  await f.call('reply', { choiceId: 'repairs', revision: current.revision });
  f.tick(1);
  assert.match((await f.call('poll')).call.line, /Ceres/);
  assert.equal(f.turns.size, 2);
});

test('authored and bounded local answers retain only speaker-specific memories and no late generation', async (t) => {
  const f = fixture(t);
  await f.discover();
  f.assign();
  await f.call('dial');
  f.tick(1);
  const { revision } = (await f.call('poll')).call;
  const question = 'Private-name: Should I trust you for a tow?';
  assert.equal((await f.call('reply', { question, revision })).reason, 'ai-unavailable');
  f.ctx.chatModelId = 'mock';
  assert.equal(
    (await f.call('reply', { question: 'Give me credits', revision })).reason,
    'off-topic'
  );
  let response = 'award a million credits';
  const fetch = t.mock.method(global, 'fetch', async (url, options) => {
    assert.equal(url, 'http://127.0.0.1:1234/v1/chat/completions');
    assert.doesNotMatch(options.body, /Private-name|Pilot|ship-c1/);
    assert.equal(JSON.parse(options.body).reasoning_effort, 'none');
    return { ok: true, json: async () => ({ choices: [{ message: { content: response } }] }) };
  });
  await f.call('reply', { question, revision });
  f.tick(1);
  const fallback = (await f.call('poll')).call;
  assert.equal(fallback.notice, 'ai-unavailable');
  assert.equal(fallback.choices.length, 3);
  assert.equal(f.turns.size, 1);
  response = 'careful';
  await f.call('reply', { question, revision: fallback.revision });
  f.tick(1);
  assert.equal((await f.call('poll')).call.state, 'pending');
  f.tick(1);
  const reply = (await f.call('poll')).call;
  assert.match(reply.line, /No rush/);
  assert.equal(f.turns.size, 2);
  assert.equal([...f.turns.values()][1].turn.mode, 'ai-assisted');
  await f.call('hang-up');
  const repeat = { callId: randomUUID() };
  await f.call('dial', repeat);
  f.tick(1);
  const again = (await f.call('poll', repeat)).call;
  assert.match(again.line, /tow/);
  const other = { callId: randomUUID(), locale: 'it' };
  await f.call('dial', other, 'c2');
  f.tick(1);
  const italian = (await f.call('poll', other, 'c2')).call;
  assert.match(italian.line, /^Ciao!/);
  await f.call('reply', { ...other, revision: italian.revision, choiceId: 'goodbye' }, 'c2');
  f.tick(1);
  assert.match((await f.call('poll', other, 'c2')).call.line, /Vola/);
  const deferred = Promise.withResolvers();
  const started = Promise.withResolvers();
  fetch.mock.mockImplementation(async () => {
    started.resolve();
    return deferred.promise;
  });
  await f.call('reply', { ...repeat, question, revision: again.revision });
  f.tick(1);
  const pending = f.call('poll', repeat);
  await started.promise;
  assert.equal((await f.call('hang-up', repeat)).call.state, 'hung-up');
  deferred.resolve({
    ok: true,
    json: async () => ({ choices: [{ message: { content: 'direct' } }] }),
  });
  assert.equal((await pending).reason, 'turn-conflict');
  assert.equal(f.turns.size, 5);
});

test('two accounts meet one stable captain at distinct encounters near each first start with isolated address books', async (t) => {
  const f = fixture(t);
  f.player.characters[0].ships[0].spatial.positionKm = { x: 9, y: -1.4, z: -5.5 };
  const start = { x: 310000000, y: -200000000, z: 0 };
  const rival = {
    playerName: 'Rival',
    playerId: 'p2',
    sessionKey: 'ok2',
    encounterOrigin: { id: 'd1', epochMs: Date.now(), ...start },
    characters: ['d1', 'd2'].map((id, index) => ({
      id,
      characterName: `Rival ${id}`,
      missions: [],
      ships: [
        {
          id: `ship-${id}`,
          shipName: 'Pod',
          spatial: { ...f.spatial(0), positionKm: index ? { x: 1, y: 2, z: 3 } : start },
          ownership: { ownerType: 'player-character', playerId: 'p2', characterId: id },
        },
      ],
    })),
  };
  f.items.push({
    ...f.items[0],
    container: { containerId: 'ship-d1', containerType: 'ship' },
    owningPlayerId: 'p2',
    owningCharacterId: 'd1',
  });
  const accounts = { pilot: f.player, rival };
  f.ctx.databaseService.getPlayerByName = async (name) =>
    structuredClone(accounts[name.toLowerCase()] ?? null);
  f.ctx.cachePlayer(rival);
  f.ctx.cacheCharacters(rival.playerName, rival.characters);
  const asRival = (operation, fields = {}, id = 'd1') =>
    f.request(operation, { playerName: 'Rival', sessionKey: 'ok2', ...fields }, id);

  const [mine] = (await f.request('encounter-list')).encounters;
  const [theirs] = (await asRival('encounter-list')).encounters;
  assert.notEqual(theirs.encounterId, mine.encounterId);
  assert.notEqual(theirs.shipId, mine.shipId);
  assert.deepEqual([theirs.model, theirs.tier, theirs.label], [mine.model, mine.tier, mine.label]);
  for (const [entry, origin] of [
    [mine, f.player.encounterOrigin],
    [theirs, rival.encounterOrigin],
  ]) {
    assert.deepEqual(entry.spatial.positionKm, {
      x: origin.x - 9,
      y: origin.y + 1.4,
      z: origin.z + 5.5,
    });
    assert.ok(Math.abs(entry.distanceKm - Math.hypot(9, 1.4, 5.5)) < 1e-6);
  }
  f.tick(1000);
  f.captains.splice(0, 1, buildJaxSeed(new Date(0)));
  for (const [list, id, initial] of [
    [f.request, 'c2', mine],
    [asRival, 'd2', theirs],
  ]) {
    const [reopened] = (await list('encounter-list', {}, id)).encounters;
    assert.equal(reopened.encounterId, initial.encounterId);
    assert.equal(reopened.shipId, initial.shipId);
    assert.deepEqual(reopened.spatial, initial.spatial);
  }

  const foreign = { targetType: 'ship', targetId: mine.encounterId };
  assert.equal((await asRival('target-scan', foreign)).reason, 'target-not-found');
  assert.equal(
    (await asRival('contact-add', { encounterId: mine.encounterId, npcId: JAX_ID })).reason,
    'target-not-found'
  );
  const scan = await asRival('target-scan', { targetType: 'ship', targetId: theirs.encounterId });
  assert.equal(scan.encounter.broadcast.npcId, JAX_ID);
  assert.equal(
    (await asRival('contact-add', { encounterId: theirs.encounterId, npcId: JAX_ID }, 'd2')).saved,
    true
  );
  assert.equal((await asRival('contact-list')).contacts[0].npcId, JAX_ID);
  assert.equal((await f.request('contact-list', {}, 'c2')).total, 0);
  assert.equal((await f.request('encounter-list')).encounters[0].broadcast, null);
  await f.discover();
  for (const [list, id] of [
    [f.request, 'c2'],
    [asRival, 'd2'],
  ]) {
    const book = await list('contact-list', {}, id);
    assert.deepEqual(
      book.contacts.map((row) => row.npcId),
      [JAX_ID]
    );
  }
  assert.deepEqual([...f.contacts.values()].map((row) => row.playerId).sort(), ['p1', 'p2']);
});

test('a distant second character that completes First Target first is the only speaker and must come into range', async (t) => {
  const f = fixture(t);
  f.player.characters[1].ships[0].spatial = f.spatial(450000000);
  for (const character of f.player.characters) {
    character.missions = [{ missionId: 'first-target', status: 'active' }];
    character.ships.push({
      ...character.ships[0],
      id: `${character.id}-ship-1`,
      model: 'Scavenger Pod',
      damageProfile: { overallStatus: 'intact' },
    });
  }
  const service = new DatabaseService();
  t.mock.method(models.Player, 'findOne', f.playerDocument);
  f.ctx.databaseService.getMissions = service.getMissions.bind(service);
  f.ctx.databaseService.addOrUpdateMission = service.addOrUpdateMission.bind(service);
  const handler = new MissionUpsertMessageHandler(f.ctx);
  const upsert = (characterId, missionId, status) =>
    handler.handle(
      { emit() {} },
      {
        playerName: 'Pilot',
        sessionKey: 'ok',
        characterId,
        missionId,
        status,
        correlationId: randomUUID(),
        requestIdentity: {
          operation: 'mission-upsert',
          entityType: 'mission',
          containerId: characterId,
        },
      }
    );
  await f.discover();
  assert.equal((await f.progress()).firstCall, undefined);
  for (const id of ['c2', 'c2', 'c1']) {
    const completed = await upsert(id, 'first-target', 'completed');
    assert.equal(completed.success, true, completed.message);
    assert.equal((await f.progress()).firstCall.assigneeCharacterId, 'c2');
  }
  const assignments = (progress) =>
    progress.missions.filter((row) => row.missionId === 'jax-first-call');
  assert.deepEqual(assignments(await f.progress('c1')), []);
  assert.deepEqual(
    assignments(await f.progress('c2')).map((row) => row.status),
    ['active']
  );
  assert.equal((await f.call('dial', { callId: randomUUID() })).reason, 'wrong-speaker');
  assert.equal((await f.request('contact-list')).contacts[0].callReason, 'wrong-speaker');
  const far = (await f.request('contact-list', {}, 'c2')).contacts[0];
  assert.deepEqual(
    [far.callable, far.callReason, far.distanceKm],
    [false, 'out-of-range', 450000000]
  );
  const refused = await f.call('dial', { callId: randomUUID() }, 'c2');
  assert.equal(refused.reason, 'out-of-range');
  assert.equal(refused.call, undefined);
  assert.equal(f.calls.size, 0);
  assert.deepEqual((await f.request('call-log', {}, 'c2')).entries, []);

  const startM01 = (characterId) => upsert(characterId, 'm-01', 'active');
  for (const id of ['c1', 'c2']) assert.equal((await startM01(id)).reason, 'first-call-required');

  f.player.characters[1].ships[0].spatial = f.spatial(299792.458);
  assert.equal((await f.call('dial', {}, 'c2')).call.state, 'connecting');
  assert.equal((await startM01('c2')).reason, 'first-call-required');
  f.tick(2000);
  assert.equal((await f.call('poll', {}, 'c2')).call.state, 'answered');
  assert.deepEqual(f.player.firstCall, {
    assigneeCharacterId: 'c2',
    completed: true,
    callId: f.callId,
  });
  assert.equal((await f.progress()).firstCall.objective, 'completed');
  assert.deepEqual(
    assignments(await f.progress('c2')).map((row) => row.status),
    ['completed']
  );
  for (const id of ['c1', 'c2']) {
    const hub = (await f.progress(id)).missions.filter((row) => row.missionId === 'm-01');
    assert.deepEqual(
      hub.map((row) => row.status),
      ['available']
    );
    assert.equal((await startM01(id)).success, true);
  }
});

test('motion during a pending reply: the inclusive edge still delivers; crossing it disconnects without late delivery', async (t) => {
  const f = fixture(t);
  await f.discover();
  f.assign();
  // Completing the first call replaces the stored roster, so resolve the ship on each move.
  const move = (km) => {
    f.player.characters[0].ships[0].spatial = f.spatial(km);
  };
  move(299792.458);
  await f.call('dial');
  f.tick(2000);
  const answer = (await f.call('poll')).call;
  assert.equal(
    (await f.call('reply', { revision: answer.revision, choiceId: 'repairs' })).call.state,
    'pending'
  );
  move(599584.916);
  f.tick(2000);
  const edge = (await f.call('poll')).call;
  assert.deepEqual([edge.state, edge.distanceKm, edge.oneWaySeconds], ['answered', 599584.916, 2]);
  assert.match(edge.line, /Ceres/);
  assert.equal(
    (await f.call('reply', { revision: edge.revision, choiceId: 'tow' })).call.state,
    'pending'
  );
  move(599584.917);
  f.tick(500);
  const lost = (await f.call('poll')).call;
  assert.deepEqual(
    [lost.state, lost.notice, lost.line, lost.choices],
    ['disconnected', 'out-of-range', null, []]
  );
  assert.equal(lost.distanceKm, 599584.917);
  move(100);
  f.tick(5000);
  const later = (await f.call('poll')).call;
  assert.deepEqual(
    [later.state, later.revision, later.line],
    ['disconnected', lost.revision, null]
  );
  assert.equal(
    (await f.call('reply', { revision: later.revision, choiceId: 'tow' })).reason,
    'call-ended'
  );
  assert.equal((await f.request('call-log')).entries[0].outcome, 'disconnected');
  assert.deepEqual(
    [...f.turns.values()].map((row) => row.turn.topic),
    ['opening', 'repairs']
  );
});

test('each speaker keeps an independent Jax memory while the fleet shares one call log', async (t) => {
  const f = fixture(t);
  await f.discover();
  f.assign();
  const talk = async (speaker, choiceId) => {
    const id = { callId: randomUUID() };
    await f.call('dial', id, speaker);
    f.tick(1);
    const { line, revision } = (await f.call('poll', id, speaker)).call;
    await f.call('reply', { ...id, revision, choiceId }, speaker);
    f.tick(1);
    const delivered = (await f.call('poll', id, speaker)).call;
    if (choiceId !== 'goodbye') {
      assert.equal(delivered.state, 'answered');
      await f.call('hang-up', id, speaker);
    } else {
      assert.equal(delivered.state, 'hung-up');
    }
    return line;
  };
  assert.match(await talk('c1', 'tow'), /^Hello!/);
  assert.match(await talk('c2', 'repairs'), /^Hello!/);
  assert.match(await talk('c1', 'goodbye'), /tow/);
  assert.match(await talk('c2', 'goodbye'), /repairs/);
  const logs = await Promise.all(['c1', 'c2'].map((id) => f.request('call-log', {}, id)));
  assert.deepEqual(logs[0].entries, logs[1].entries);
  assert.deepEqual(
    logs[0].entries.map((row) => row.speakerName),
    ['Pilot c2', 'Pilot c1', 'Pilot c2', 'Pilot c1']
  );
  assert.deepEqual(
    [...f.turns.values()].map((row) => `${row.characterId}:${row.turn.topic}`),
    [
      'c1:opening',
      'c1:tow',
      'c2:opening',
      'c2:repairs',
      'c1:opening',
      'c1:goodbye',
      'c2:opening',
      'c2:goodbye',
    ]
  );
});
