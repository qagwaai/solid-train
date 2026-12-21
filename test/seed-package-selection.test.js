'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { selectSeedPackage } = require('../src/db/service/seed-package-selection');

async function directoryWithFiles(t, names) {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'solid-train-seed-selection-'));
  t.after(() => fs.rm(directory, { recursive: true, force: true }));
  await Promise.all(names.map((name) => fs.writeFile(path.join(directory, name), '')));
  return directory;
}

test('selects by semantic precedence, ignoring the incomplete input archive', async (t) => {
  const directory = await directoryWithFiles(t, [
    'non-sol-universe-v1.zip',
    'seed-package-v1.9.0.zip',
    'seed-package-v1.10.0-rc.1.zip',
    'seed-package-v1.10.0.zip',
  ]);
  assert.deepEqual(await selectSeedPackage(directory), {
    version: '1.10.0',
    filePath: path.join(directory, 'seed-package-v1.10.0.zip'),
  });
});

test('rejects invalid candidates rather than silently selecting an older package', async (t) => {
  const directory = await directoryWithFiles(t, [
    'seed-package-v1.0.0.zip',
    'seed-package-v2.bad.zip',
  ]);
  await assert.rejects(selectSeedPackage(directory), /Invalid seed package candidate/);
});

test('rejects ambiguous equal-precedence builds and missing packages', async (t) => {
  const ambiguous = await directoryWithFiles(t, [
    'seed-package-v1.0.0+one.zip',
    'seed-package-v1.0.0+two.zip',
  ]);
  await assert.rejects(selectSeedPackage(ambiguous), /Multiple seed packages/);
  const empty = await directoryWithFiles(t, ['non-sol-universe-v1.zip']);
  await assert.rejects(selectSeedPackage(empty), /No versioned seed package/);
});
