'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { compareSeedVersion } = require('../src/db/service/seed-version-state');

const marker = {
  packageId: 'solid-train-seed',
  version: '1.9.0',
  manifestSha256: 'a'.repeat(64),
};

test('only an exact successful marker is current; a higher version applies', () => {
  assert.equal(compareSeedVersion(marker, null), 'apply');
  assert.equal(compareSeedVersion({ ...marker }, marker), 'current');
  assert.equal(compareSeedVersion({ ...marker, version: '1.10.0' }, marker), 'apply');
});

test('rejects downgrades and modified or ambiguous same-version packages', () => {
  assert.throws(
    () => compareSeedVersion({ ...marker, version: '1.8.0' }, marker),
    /older than/
  );
  assert.throws(
    () => compareSeedVersion({ ...marker, manifestSha256: 'b'.repeat(64) }, marker),
    /changed without a new version/
  );
  assert.throws(
    () => compareSeedVersion({ ...marker, version: '1.9.0+build' }, marker),
    /changed without a new version/
  );
  assert.throws(
    () => compareSeedVersion({ ...marker, packageId: 'other' }, marker),
    /identity/
  );
});

test('rejects malformed markers instead of treating them as unseeded', () => {
  assert.throws(
    () => compareSeedVersion(marker, { ...marker, manifestSha256: 'bad' }),
    /Invalid stored/
  );
  assert.throws(() => compareSeedVersion(marker, { ...marker, version: '1.09.0' }), /Invalid stored/);
});
