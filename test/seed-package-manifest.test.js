'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { crc32 } = require('node:zlib');
const {
  openSeedPackage, prepareSeedPackage,
  MAX_MANIFEST_BYTES, MAX_COMPONENT_BYTES, MAX_TOTAL_COMPONENT_BYTES,
} = require('../src/db/service/seed-package-manifest');
const { compareSeedVersion } = require('../src/db/service/seed-version-state');

const paths = {
  nonSolDelivery: 'seed/non-sol-delivery.zip',
  sol: 'seed/sol.json',
  npcs: 'seed/npcs.json',
  copperValeSeed: 'seed/copper-vale-seed.json',
  copperValeDensity: 'seed/copper-vale-density.json',
  legacyMarkets: 'seed/legacy-markets.json',
  stars: 'catalog/stars.json',
  solarSystems: 'catalog/solar-systems.json',
  fieldPolicy: 'metadata/field-policy.json',
  exoplanetLicense: 'attribution/exoplanet-license.md',
  exoplanetReferences: 'attribution/exoplanet-references.json',
  solComets: 'attribution/sol-comets.json',
  solSatellites: 'attribution/sol-satellites.json',
  solSources: 'attribution/sol-sources.txt',
};

function hash(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

function fixture() {
  const components = {};
  const files = [];
  for (const [key, name] of Object.entries(paths)) {
    const bytes = Buffer.from(`payload:${key}`);
    files.push([name, bytes]);
    components[key] = { path: name, bytes: bytes.length, sha256: hash(bytes) };
  }
  return {
    manifest: {
      schemaVersion: 'stellar-seed-package-v1', packageId: 'stellar-universe',
      packageVersion: '1.2.3-rc.1+build.4', components,
    },
    files,
  };
}

async function zip(t, data, options = {}) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'seed-manifest-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const manifest = options.manifestBytes || Buffer.from(JSON.stringify(data.manifest) + '\n');
  const files = [...data.files, ['manifest.json', manifest], ...(options.extra || [])];
  const records = [];
  const directory = [];
  let offset = 0;
  for (const [filename, value] of files) {
    const name = Buffer.from(filename);
    const bytes = Buffer.from(value);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt32LE(crc32(bytes), 14);
    local.writeUInt32LE(bytes.length, 18);
    local.writeUInt32LE(bytes.length, 22);
    local.writeUInt16LE(name.length, 26);
    records.push(local, name, bytes);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt32LE(crc32(bytes), 16);
    const declaredSize = options.centralSizes && options.centralSizes[filename] !== undefined
      ? options.centralSizes[filename] : bytes.length;
    central.writeUInt32LE(declaredSize, 20);
    central.writeUInt32LE(declaredSize, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt32LE(offset, 42);
    directory.push(central, name);
    offset += local.length + name.length + bytes.length;
  }
  const central = Buffer.concat(directory);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(central.length, 12);
  end.writeUInt32LE(offset, 16);
  const file = path.join(dir, options.filename || 'seed-package-v1.2.3-rc.1+build.4.zip');
  await fs.writeFile(file, Buffer.concat([...records, central, end]));
  return { file, manifest };
}

test('fixture paths stay aligned with the Python builder COMPONENTS source', async () => {
  const source = await fs.readFile(path.join(__dirname, '../scripts/prepare-seed-package.py'), 'utf8');
  const block = source.match(/COMPONENTS = \{([\s\S]*?)\n\}/);
  assert.ok(block);
  const fromBuilder = Object.fromEntries([...block[1].matchAll(/"([^"]+)": "([^"]+)"/g)]
    .map((match) => [match[1], match[2]]));
  assert.deepEqual(fromBuilder, paths);
});

test('fast manifest read hashes exact bytes; full verification returns all payloads', async (t) => {
  const input = fixture();
  const { file, manifest } = await zip(t, input);
  const pkg = await openSeedPackage(file);
  try {
    assert.equal(pkg.manifestSha256, hash(manifest));
    assert.equal(pkg.version, input.manifest.packageVersion);
    assert.equal(pkg.packageId, 'stellar-universe');
    assert.equal(compareSeedVersion(pkg, null), 'apply');
    assert.equal(compareSeedVersion(pkg, {
      packageId: pkg.packageId, version: pkg.version, manifestSha256: pkg.manifestSha256,
    }), 'current');
    const verified = await pkg.verifyComponents();
    assert.deepEqual(Object.keys(verified), Object.keys(paths));
    for (const [key, name] of Object.entries(paths)) {
      assert.deepEqual(verified[key], input.files.find(([filename]) => filename === name)[1]);
    }
    assert.ok(Object.isFrozen(pkg.manifest.components.sol));
  } finally {
    pkg.close();
  }
});

test('v2 binds historical evidence and rejects mismatched report or P4 references', async (t) => {
  const report = Buffer.from('historical density report');
  const nested = await zip(t, fixture(), {
    extra: [['artifacts/non-sol-market-density-v2/offline-report.json', report]],
  });
  const input = fixture();
  const p4 = 'a'.repeat(64);
  const replacements = {
    nonSolDelivery: await fs.readFile(nested.file),
    copperValeSeed: Buffer.from(JSON.stringify({ p4OutputSha256: p4 })),
  };
  for (const [key, bytes] of Object.entries(replacements)) {
    input.files.find(([name]) => name === paths[key])[1] = bytes;
    input.manifest.components[key] = { path: paths[key], bytes: bytes.length, sha256: hash(bytes) };
  }
  input.manifest.schemaVersion = 'stellar-seed-package-v2';
  input.manifest.transformationEvidence = {
    policy: 'planet-physical-family-v1',
    baselinePackageVersion: '1.2.2',
    baselineManifestSha256: 'b'.repeat(64),
    baselinePackageSha256: 'c'.repeat(64),
    historicalDensityReportSha256: hash(report),
    historicalCopperValeP4Sha256: p4,
    historicalEvidenceScope: 'baseline-only-not-transformed-validation',
  };
  const valid = await zip(t, input);
  assert.equal((await prepareSeedPackage(valid.file, null)).status, 'apply');
  for (const [key, message] of [
    ['historicalDensityReportSha256', /density report evidence mismatch/],
    ['historicalCopperValeP4Sha256', /Copper Vale P4 evidence mismatch/],
  ]) {
    const changed = structuredClone(input);
    changed.manifest.transformationEvidence[key] = 'd'.repeat(64);
    const invalid = await zip(t, changed);
    await assert.rejects(prepareSeedPackage(invalid.file, null), message);
  }
  for (const [key, value] of [
    ['historicalEvidenceScope', 'current-validation'],
    ['baselinePackageVersion', '1.2.3'],
    ['baselineManifestSha256', 'not-a-digest'],
  ]) {
    const changed = structuredClone(input);
    changed.manifest.transformationEvidence[key] = value;
    const invalid = await zip(t, changed);
    await assert.rejects(openSeedPackage(invalid.file), /Invalid seed transformation evidence/);
  }
});

test('fast phase does not hash payloads, and full verification fails before releasing any', async (t) => {
  const input = fixture();
  const last = input.files.length - 1;
  input.files[last][1] = Buffer.alloc(input.files[last][1].length, 'x');
  const { file } = await zip(t, input);
  const pkg = await openSeedPackage(file);
  try {
    await assert.rejects(pkg.verifyComponents(), /digest or size mismatch: solSources/);
  } finally {
    pkg.close();
  }
});

test('preparation verifies on first install or upgrade, skips current, and rejects drift', async (t) => {
  const input = fixture();
  const { file } = await zip(t, input);
  const result = await prepareSeedPackage(file, null);
  assert.equal(result.status, 'apply');
  assert.equal(result.components.sol.toString(), 'payload:sol');
  const marker = {
    packageId: result.packageId, version: result.version, manifestSha256: result.manifestSha256,
  };
  const current = await prepareSeedPackage(file, marker);
  assert.equal(current.status, 'current');
  assert.equal(current.components, null);
  const older = { ...marker, version: '1.0.0' };
  assert.equal((await prepareSeedPackage(file, older)).status, 'apply');
  await assert.rejects(prepareSeedPackage(file, { ...marker, manifestSha256: '0'.repeat(64) }),
    /changed without a new version/);
  await assert.rejects(prepareSeedPackage(file, { ...marker, version: '2.0.0' }), /older/);

  input.files[0][1] = Buffer.alloc(input.files[0][1].length, 'x');
  const corrupt = await zip(t, input);
  assert.equal((await prepareSeedPackage(corrupt.file, marker)).status, 'current');
  await assert.rejects(prepareSeedPackage(corrupt.file, older), /digest or size mismatch/);
  await assert.rejects(prepareSeedPackage(corrupt.file, null), /digest or size mismatch/);
});

test('rejects invalid manifest identity, schema, versions, fields and components', async (t) => {
  const mutations = [
    (m) => { m.schemaVersion = 'wrong'; },
    (m) => { m.packageId = 'wrong'; },
    (m) => { m.packageVersion = '1.2.3'; },
    (m) => { m.packageVersion = 'v1.2.3'; },
    (m) => { m.packageVersion = '01.2.3'; },
    (m) => { m.unexpected = true; },
    (m) => { delete m.components.npcs; },
    (m) => { m.components.unexpected = m.components.npcs; },
    (m) => { m.components.sol.path = '../sol.json'; },
    (m) => { m.components.sol.path = m.components.npcs.path; },
    (m) => { m.components.sol.bytes = -1; },
    (m) => { m.components.sol.bytes = 1.5; },
    (m) => { m.components.sol.bytes = Number.MAX_SAFE_INTEGER + 1; },
    (m) => { m.components.sol.sha256 = 'A'.repeat(64); },
    (m) => { m.components.sol.extra = true; },
  ];
  for (const mutate of mutations) {
    const input = fixture();
    mutate(input.manifest);
    const { file } = await zip(t, input);
    await assert.rejects(openSeedPackage(file));
  }
  const { file } = await zip(t, fixture(), { filename: 'wrong.zip' });
  await assert.rejects(openSeedPackage(file), /filename/);
});

test('rejects extra, missing, duplicate, case-colliding and unsafe archive entries', async (t) => {
  const cases = [
    { extra: [['extra', 'x']] },
    { extra: [['seed/SOL.json', 'x']] },
    { extra: [['seed/sol.json', 'x']] },
    { extra: [['../evil', 'x']] },
    { extra: [['seed\\evil', 'x']] },
  ];
  for (const options of cases) {
    const { file } = await zip(t, fixture(), options);
    await assert.rejects(openSeedPackage(file));
  }
  const input = fixture();
  input.files.pop();
  const { file } = await zip(t, input);
  await assert.rejects(openSeedPackage(file), /missing/i);
});

test('rejects bad JSON, invalid UTF-8 and duplicate JSON keys, including escaped keys', async (t) => {
  const input = fixture();
  const json = JSON.stringify(input.manifest);
  const bad = [
    Buffer.from('{'),
    Buffer.from([0xff]),
    Buffer.from(json.replace('"schemaVersion":', '"schemaVersion":"wrong","schemaVersion":')),
    Buffer.from(json.replace('"path":', '"pa\\u0074h":"x","path":')),
  ];
  for (const manifestBytes of bad) {
    const { file } = await zip(t, input, { manifestBytes });
    await assert.rejects(openSeedPackage(file));
  }
});

test('enforces explicit manifest, entry and aggregate limits and declared sizes', async (t) => {
  assert.ok(MAX_COMPONENT_BYTES > 66 * 1024 * 1024);
  assert.ok(MAX_TOTAL_COMPONENT_BYTES >= MAX_COMPONENT_BYTES);
  const bigManifest = await zip(t, fixture(), { manifestBytes: Buffer.alloc(MAX_MANIFEST_BYTES + 1) });
  await assert.rejects(openSeedPackage(bigManifest.file), /size limit/);
  const input = fixture();
  input.manifest.components.sol.bytes += 1;
  const wrongSize = await zip(t, input);
  await assert.rejects(openSeedPackage(wrongSize.file), /size mismatch/);
  const huge = fixture();
  huge.manifest.components.sol.bytes = MAX_COMPONENT_BYTES + 1;
  const tooLarge = await zip(t, huge);
  await assert.rejects(openSeedPackage(tooLarge.file), /metadata/);

  const aggregate = fixture();
  const centralSizes = {};
  for (const key of ['nonSolDelivery', 'sol', 'npcs']) {
    aggregate.manifest.components[key].bytes = MAX_COMPONENT_BYTES;
    centralSizes[paths[key]] = MAX_COMPONENT_BYTES;
  }
  const total = await zip(t, aggregate, { centralSizes });
  await assert.rejects(openSeedPackage(total.file), /total size limit/);
});
