'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { coordinateSeedStartup } = require('../src/db/service/seed-startup-coordinator');
const { seedProgress } = require('../src/db/service/seed-progress');

test('reports crossed ten-percent thresholds once with completed counts', () => {
  const messages = [];
  const advance = seedProgress((message) => messages.push(message), 'Testing', 23);
  for (let completed = 1; completed <= 23; completed += 1) advance();
  assert.deepEqual(messages, ['[seed] Testing: 0% (0/23 processed)', ...Array.from({ length: 10 }, (_, index) => {
    const percent = (index + 1) * 10;
    const completed = Math.ceil((percent * 23) / 100);
    return `[seed] Testing: ${percent}% (${completed}/23 processed)`;
  })]);
  const small = [];
  const advanceSmall = seedProgress((message) => small.push(message), 'Small', 3);
  advanceSmall(); advanceSmall(); advanceSmall();
  assert.deepEqual(small, [
    '[seed] Small: 0% (0/3 processed)',
    '[seed] Small: 30% (1/3 processed)',
    '[seed] Small: 60% (2/3 processed)',
    '[seed] Small: 100% (3/3 processed)',
  ]);
  const empty = [];
  seedProgress((message) => empty.push(message), 'Empty', 0);
  assert.deepEqual(empty, ['[seed] Empty: 0% (0/0 processed)']);
});

function fixture() {
  const calls = [];
  const seed = {
    packageId: 'stellar-universe',
    version: '1.0.0',
    manifestSha256: 'a'.repeat(64),
    status: 'apply',
    components: { example: Buffer.from('data') },
  };
  const repository = {
    async getSuccessfulMarker() { calls.push('get-marker'); return null; },
    async assertNoLegacySeedData() { calls.push('check-legacy'); },
    async preflight() { calls.push('preflight'); },
    async applyCatalogs() { calls.push('catalogs'); },
    async applyBodies() { calls.push('bodies'); },
    async applyMarkets() { calls.push('markets'); },
    async applyNpcs() { calls.push('npcs'); },
    async reconcileDerivedData() { calls.push('reconcile'); },
    async getNavigationModels() {
      calls.push('navigation-models');
      return {
        bodies: [{ id: 'sol-earth', spatial: { solarSystemId: 'sol' } }],
        markets: [{ marketId: 'sol-market', solarSystemId: 'sol' }],
      };
    },
    async putSuccessfulMarker(marker) { calls.push('marker'); this.marker = marker; },
  };
  const options = {
    directory: 'seed-directory',
    repository,
    logger: { info() {} },
    async selectPackage() { calls.push('select'); return { version: '1.0.0', filePath: 'package.zip' }; },
    async preparePackage() { calls.push('prepare'); return seed; },
    async validateComponents() { calls.push('validate'); return { fieldPolicy: { reviewStatus: 'complete' } }; },
    async validateSchemas() { calls.push('schemas'); },
  };
  return { calls, seed, repository, options };
}

test('applies stages in dependency order and writes the marker last', async () => {
  const { calls, repository, options } = fixture();
  const result = await coordinateSeedStartup(options);
  assert.equal(result.status, 'applied');
  assert.equal(result.version, '1.0.0');
  assert.deepEqual(calls, [
    'select', 'get-marker', 'prepare', 'check-legacy', 'validate', 'schemas', 'preflight',
    'catalogs', 'bodies', 'markets', 'npcs', 'reconcile', 'navigation-models', 'marker',
  ]);
  assert.equal(repository.marker.version, '1.0.0');
  assert.deepEqual(result.navigationEvidence, repository.marker.navigationEvidence);
});

test('unchanged versions do not validate or write seed data', async () => {
  const { calls, seed, options, repository } = fixture();
  const applied = await coordinateSeedStartup(options);
  calls.length = 0;
  repository.getSuccessfulMarker = async () => {
    calls.push('get-marker');
    return repository.marker;
  };
  seed.status = 'current';
  seed.components = null;
  const result = await coordinateSeedStartup(options);
  assert.equal(result.status, 'current');
  assert.deepEqual(result.navigationEvidence, applied.navigationEvidence);
  assert.deepEqual(calls, ['select', 'get-marker', 'prepare']);
});

test('forwards validation progress to the startup logger', async () => {
  const { options } = fixture();
  const messages = [];
  options.logger.info = (message) => messages.push(message);
  options.validateComponents = async (components, progress) => {
    progress('[seed] delivery progress');
    return { fieldPolicy: { reviewStatus: 'complete' } };
  };
  options.validateSchemas = async (data, delivery, progress) => progress('[seed] schema progress');
  await coordinateSeedStartup(options);
  assert.ok(messages.includes('[seed] delivery progress'));
  assert.ok(messages.includes('[seed] schema progress'));
});

test('unchanged versions fail closed when committed navigation evidence is missing', async () => {
  const { seed, options, repository } = fixture();
  seed.status = 'current';
  seed.components = null;
  repository.getSuccessfulMarker = async () => ({});
  await assert.rejects(coordinateSeedStartup(options), /navigation evidence/);
});

test('failures and incomplete policy do not advance the successful marker', async () => {
  const failed = fixture();
  failed.repository.applyMarkets = async () => { throw new Error('market failure'); };
  await assert.rejects(coordinateSeedStartup(failed.options), /market failure/);
  assert.equal(failed.repository.marker, undefined);
  assert.ok(!failed.calls.includes('npcs'));
  const incomplete = fixture();
  incomplete.options.validateComponents = async () => ({ fieldPolicy: { reviewStatus: 'incomplete' } });
  await assert.rejects(coordinateSeedStartup(incomplete.options), /policy review is incomplete/);
  assert.ok(!incomplete.calls.includes('preflight'));
});
