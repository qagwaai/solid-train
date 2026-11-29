'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  validateSeedComponents, validateSeedFieldPolicy,
} = require('../src/db/service/seed-components-validation');
const reviewedFieldPolicy = require('../src/db/service/seed-field-policy.json');

const json = (value) => Buffer.from(JSON.stringify(value));

test('rejects duplicate systems and stars before accepting package data', async () => {
  const components = {
    sol: json({}),
    npcs: json({}),
    copperValeSeed: json({}),
    copperValeDensity: json({}),
    legacyMarkets: json([]),
    stars: json([{ starId: 'star', systemId: 'system' }]),
    solarSystems: json([{ id: 'system' }, { id: 'system' }]),
    fieldPolicy: json({}),
  };
  await assert.rejects(validateSeedComponents(components), /duplicate seed solar system/);
  components.solarSystems = json([{ id: 'system' }]);
  components.stars = json([
    { starId: 'star', systemId: 'system' },
    { starId: 'star', systemId: 'system' },
  ]);
  await assert.rejects(validateSeedComponents(components), /duplicate seed star/);
});

test('rejects malformed or duplicate-key component JSON', async () => {
  const components = {
    sol: Buffer.from('{"bodies":[],"bodies":[]}'),
  };
  await assert.rejects(validateSeedComponents(components), /Duplicate JSON key/);
});

test('complete field policy cannot grant unreviewed updates', () => {
  assert.doesNotThrow(() => validateSeedFieldPolicy(structuredClone(reviewedFieldPolicy)));
  const changed = structuredClone(reviewedFieldPolicy);
  changed.updatePermissions.push('market.inventory.stock');
  assert.throws(() => validateSeedFieldPolicy(changed), /reviewed update permissions/);
  changed.updatePermissions.pop();
  changed.defaultExistingRecordPolicy = 'replace';
  assert.throws(() => validateSeedFieldPolicy(changed), /Invalid seed field policy/);
});
