'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { SolarSystemGetMessageHandler } = require('../src/handlers/solar-system-get-message-handler');
const { SolarSystemListMessageHandler } = require('../src/handlers/solar-system-list-message-handler');
const { StarGetMessageHandler } = require('../src/handlers/star-get-message-handler');
const { StarListMessageHandler } = require('../src/handlers/star-list-message-handler');
const {
  createTestContext, createCelestialBody, seedPlayer, seedTraderCharacter,
} = require('../test-support/message-handler-test-helpers');

function setup() {
  const context = createTestContext({ seedDefaults: false });
  seedPlayer(context, { playerName: 'PilotOne', sessionKey: 'session-1' });
  context.versionedSeeding = true;
  return context;
}

test('versioned catalog handlers use persisted definitions without exposing storage metadata', async () => {
  const context = setup();
  const system = {
    id: 'sol', displayName: 'Updated Sol', source: 'curated', distanceParsec: 0,
    _id: 'internal', __v: 0, searchTerms: ['internal'], createdAt: 'internal',
  };
  const star = {
    starId: 'sol-sun', hygId: '0', systemId: 'sol', properName: 'Updated Sun',
    distanceParsec: 0, _id: 'internal', updatedAt: 'internal',
  };
  let requestedBodies;
  context.databaseService = {
    async getSolarSystems() { return [system]; },
    async getSolarSystemById(id) { return id === 'sol' ? system : null; },
    async getStars() { return [star]; },
    async getStarByStarId(id) { return id === star.starId ? star : null; },
    async getStarByHygId(id) { return id === star.hygId ? star : null; },
    async getCelestialBodies(query) { requestedBodies = query; return [createCelestialBody()]; },
  };
  context.seedSolarSystemCelestialBodiesAsync = async () => { throw new Error('must not seed'); };
  const payload = { playerName: 'PilotOne', solarSystemId: 'sol' };
  const get = await new SolarSystemGetMessageHandler(context).buildResponse(payload);
  const list = await new SolarSystemListMessageHandler(context).buildResponse(payload);
  const starGet = await new StarGetMessageHandler(context).buildResponse({ ...payload, starId: star.starId });
  const starList = await new StarListMessageHandler(context).buildResponse(payload);
  assert.equal(get.solarSystem.displayName, 'Updated Sol');
  assert.equal(list.solarSystems[0].displayName, 'Updated Sol');
  assert.equal(starGet.star.properName, 'Updated Sun');
  assert.equal(starList.stars[0].properName, 'Updated Sun');
  assert.equal(requestedBodies.solarSystemId, 'sol');
  for (const record of [get.solarSystem, list.solarSystems[0], starGet.star, starList.stars[0]]) {
    assert.equal(Object.hasOwn(record, '_id'), false);
    assert.equal(Object.hasOwn(record, 'searchTerms'), false);
    assert.equal(Object.hasOwn(record, 'createdAt'), false);
    assert.equal(Object.hasOwn(record, 'updatedAt'), false);
  }
});

test('versioned reads do not synthesize missing markets or serve stale cached markets', async () => {
  const context = setup();
  context.seedDefaultMarkets();
  assert.ok(context.marketsByKey.size);
  context.databaseService = { async getMarkets() { return []; } };
  const result = await context.getMarketsByLocationAsync({
    solarSystemId: 'sol', positionKm: { x: 0, y: 0, z: 0 }, distanceAu: 100,
  });
  assert.deepEqual(result, []);
  assert.equal([...context.marketsByKey.values()].some((market) => market.solarSystemId === 'sol'), false);
  context.databaseService = null;
  await assert.rejects(context.getMarketsAsync({ solarSystemId: 'sol' }), /storage is unavailable/);
});

test('versioned system reads propagate storage errors rather than falling back to cache', async () => {
  const context = setup();
  context.databaseService = {
    async getSolarSystemById() { return { id: 'sol' }; },
    async getCelestialBodies() { throw new Error('database unavailable'); },
  };
  await assert.rejects(
    new SolarSystemGetMessageHandler(context).buildResponse({ playerName: 'PilotOne', solarSystemId: 'sol' }),
    /database unavailable/
  );
});

test('versioned NPC reads do not fall back to stale owners or busts', async () => {
  const context = setup();
  context.seededNpcOwnersById.set('npc-1', { npcId: 'npc-1' });
  context.npcBustsById.set('npc-1', { npcId: 'npc-1' });
  context.databaseService = {
    async getSeededNpcOwners() { return []; },
    async getNpcBust() { return null; },
  };
  assert.deepEqual(await context.getSeededNpcOwnersAsync(), []);
  assert.equal(await context.getNpcBustAsync('npc-1'), null);
  context.databaseService.getNpcBust = async () => { throw new Error('database unavailable'); };
  await assert.rejects(context.getNpcBustAsync('npc-1'), /database unavailable/);
});

test('versioned market state survives reload and projected restock does not write', async () => {
  const context = setup();
  context.versionedSeeding = false;
  context.seedDefaultMarkets();
  const stored = structuredClone(context.getMarket('sol-ceres-exchange', 'sol'));
  const item = stored.inventory.find((entry) => entry.itemId === 'iron');
  item.stock = 5;
  stored.lastRestockAt = '2026-04-17T00:00:00.000Z';
  context.marketsByKey.clear();
  context.versionedSeeding = true;
  const database = {
    async getMarketById(id, system) {
      return id === stored.marketId && (!system || system === stored.solarSystemId)
        ? structuredClone(stored) : null;
    },
    async getMarkets() { return [structuredClone(stored)]; },
    async updateMarketInventory(before, after) {
      assert.deepEqual(before.inventory, stored.inventory);
      assert.equal(before.lastRestockAt, stored.lastRestockAt);
      stored.inventory = structuredClone(after.inventory);
      stored.lastRestockAt = after.lastRestockAt;
      return structuredClone(stored);
    },
    async appendMarketLedger(_id, _system, entry) {
      stored.ledger.push(structuredClone(entry));
      return structuredClone(stored);
    },
  };
  context.databaseService = database;
  const query = { marketId: stored.marketId, solarSystemId: 'sol', asOf: '2026-04-17T03:00:00.000Z' };
  const projected = await context.getMarketInventoryAsync(query);
  assert.ok(projected.inventory.find((entry) => entry.itemId === 'iron').stock > 5);
  assert.equal(stored.inventory.find((entry) => entry.itemId === 'iron').stock, 5);
  assert.equal(stored.lastRestockAt, '2026-04-17T00:00:00.000Z');

  assert.equal(await context.applyMarketStockDeltaAsync(stored.marketId, 'sol', 'iron', -2), true);
  const entry = {
    transactionId: 'trade-1', characterId: 'character-1', itemId: 'iron',
    direction: 'buy', quantity: 2, unitPrice: 1, totalPrice: 2,
    timestamp: '2026-04-17T00:00:00.000Z',
  };
  assert.equal(await context.appendMarketLedgerEntryAsync(stored.marketId, 'sol', entry), true);
  await context.getMarketsAsync({ solarSystemId: 'sol' });
  context.marketsByKey.clear();
  const inventory = await context.getMarketInventoryAsync({
    marketId: stored.marketId, solarSystemId: 'sol',
  });
  assert.equal(inventory.inventory.find((entry) => entry.itemId === 'iron').stock, 3);
  const ledger = await context.getMarketLedgerAsync({ marketId: stored.marketId, solarSystemId: 'sol' });
  assert.equal(ledger.entries[0].transactionId, 'trade-1');
  assert.equal(stored.ledger.length, 1);
});

test('versioned market mutation fails on a storage conflict without replacing cached state', async () => {
  const context = setup();
  context.versionedSeeding = false;
  context.seedDefaultMarkets();
  const stored = structuredClone(context.getMarket('sol-ceres-exchange', 'sol'));
  context.versionedSeeding = true;
  context.databaseService = {
    async getMarketById() { return structuredClone(stored); },
    async updateMarketInventory() { throw new Error('market changed concurrently'); },
  };
  await assert.rejects(
    context.applyMarketStockDeltaAsync(stored.marketId, 'sol', 'iron', -1),
    /market changed concurrently/
  );
  assert.equal(
    context.getMarket(stored.marketId, 'sol').inventory.find((entry) => entry.itemId === 'iron').stock,
    stored.inventory.find((entry) => entry.itemId === 'iron').stock
  );
});

test('strict trade inventory does not use stale items or hide update failures', async () => {
  const context = setup();
  const stale = {
    id: 'item-1', itemType: 'iron', displayName: 'Iron', quantity: 3,
    state: 'contained', damageStatus: 'intact',
    container: { containerType: 'ship', containerId: 'ship-1' },
    owningPlayerId: 'player-1', owningCharacterId: 'character-1',
    createdAt: '2026-04-17T00:00:00.000Z', updatedAt: '2026-04-17T00:00:00.000Z',
  };
  context.itemsById.set(stale.id, context.normalizeItem(stale));
  context.databaseService = {
    async getItemsByContainer() { return []; },
    async updateItemById() { throw new Error('item write failed'); },
  };
  assert.deepEqual(await context.getItemsByContainerAsync('ship', 'ship-1', { strict: true }), []);
  await assert.rejects(context.updateItemAsync(stale.id, { quantity: 2 }, { strict: true }), /item write failed/);
  assert.equal(context.itemsById.get(stale.id).quantity, 3);
});

test('a versioned buy persists stock and ledger through a market reload', async () => {
  const context = createTestContext();
  seedTraderCharacter(context, { startingBalance: 2000 });
  const stored = structuredClone(context.getMarket('sol-ceres-exchange', 'sol'));
  const before = stored.inventory.find((entry) => entry.itemId === 'iron').stock;
  const items = [];
  context.versionedSeeding = true;
  context.databaseService = {
    async getMarketById() { return structuredClone(stored); },
    async getMarkets() { return [structuredClone(stored)]; },
    async updateMarketInventory(_before, after) {
      stored.inventory = structuredClone(after.inventory);
      stored.lastRestockAt = after.lastRestockAt;
      return structuredClone(stored);
    },
    async appendMarketLedger(_id, _system, entry) {
      stored.ledger.push(structuredClone(entry));
      return structuredClone(stored);
    },
    async getItemsByContainer() { return structuredClone(items); },
    async addItems(values) { items.push(...structuredClone(values)); return values; },
    async updateCharacter() { return {}; },
  };
  const result = await context.executeMarketTransactionAsync({
    playerName: 'MarketPilot', characterId: 'character-1', marketId: stored.marketId,
    solarSystemId: 'sol', itemId: 'iron', direction: 'buy', quantity: 3,
  });
  assert.equal(result.success, true);
  assert.equal(stored.inventory.find((entry) => entry.itemId === 'iron').stock, before - 3);
  assert.equal(stored.ledger.length, 1);
  assert.equal(items[0].quantity, 3);
  context.marketsByKey.clear();
  const ledger = await context.getMarketLedgerAsync({ marketId: stored.marketId, solarSystemId: 'sol' });
  assert.equal(ledger.entries[0].transactionId, result.transaction.transactionId);
  const inventory = await context.getMarketInventoryAsync({ marketId: stored.marketId, solarSystemId: 'sol' });
  assert.equal(inventory.inventory.find((entry) => entry.itemId === 'iron').stock, before - 3);
});

test('a versioned ship purchase persists one ledger entry and the sold listing', async () => {
  const context = createTestContext();
  seedTraderCharacter(context, { startingBalance: 10000000 });
  const stored = structuredClone(context.getMarket('sol-ceres-exchange', 'sol'));
  stored.solarSystemId = 'alpha-centauri';
  context.versionedSeeding = true;
  const items = [];
  context.databaseService = {
    async getMarketById() { return structuredClone(stored); },
    async getCharacters() { return structuredClone(context.getCharacters('marketpilot')); },
    async addItems(values) { items.push(...structuredClone(values)); return values; },
    async updateCharacter() { return {}; },
    async reserveShipListing(_id, _system, itemId, transactionId) {
      const listing = stored.shipListings.find((entry) => entry.itemId === itemId);
      if (!listing || listing.status !== 'available') return null;
      listing.status = 'sold';
      listing.quantityAvailable = 0;
      listing.purchaseTransactionId = transactionId;
      return structuredClone(stored);
    },
    async completeShipListingPurchase(_id, _system, _item, entry) {
      stored.ledger.push(structuredClone(entry));
      return structuredClone(stored);
    },
  };
  const result = await context.executeMarketTransactionAsync({
    playerName: 'MarketPilot', characterId: 'character-1', marketId: stored.marketId,
    solarSystemId: stored.solarSystemId, itemId: 'scavenger-pod', direction: 'buy', quantity: 1,
  });
  assert.equal(result.success, true);
  assert.equal(stored.shipListings.find((entry) => entry.itemId === 'scavenger-pod').status, 'sold');
  assert.equal(stored.ledger.length, 1);
  assert.equal(stored.ledger[0].transactionId, result.transaction.transactionId);
  context.marketsByKey.clear();
  assert.equal((await context.getMarketAsync(stored.marketId, stored.solarSystemId))
    .shipListings.find((entry) => entry.itemId === 'scavenger-pod').status, 'sold');
});
