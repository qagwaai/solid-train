'use strict';

const { createHash } = require('node:crypto');
const path = require('node:path');
const { TextDecoder } = require('node:util');
const semver = require('semver');
const { openSeedArchive, openSeedArchiveBuffer } = require('./seed-archive');
const { compareSeedVersion } = require('./seed-version-state');

// Keep in sync with COMPONENTS in scripts/prepare-seed-package.py.
const COMPONENTS = Object.freeze({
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
});

const MAX_MANIFEST_BYTES = 1024 * 1024;
const MAX_COMPONENT_BYTES = 256 * 1024 * 1024;
const MAX_TOTAL_COMPONENT_BYTES = 512 * 1024 * 1024;
const HISTORICAL_REPORT = 'artifacts/non-sol-market-density-v2/offline-report.json';
const EVIDENCE_SCOPE = 'baseline-only-not-transformed-validation';

function digest(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

function exactKeys(value, keys) {
  return value !== null && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).length === keys.length &&
    keys.every((key) => Object.hasOwn(value, key));
}

// JSON.parse alone silently accepts duplicate keys, including escaped duplicates.
function parseSeedJson(bytes) {
  const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  const parsed = JSON.parse(text);
  const stack = [];
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (char === '{') stack.push(new Set());
    else if (char === '[') stack.push(null);
    else if (char === '}' || char === ']') stack.pop();
    else if (char === '"') {
      const start = i;
      while (++i < text.length) {
        if (text[i] === '\\') i += 1;
        else if (text[i] === '"') break;
      }
      let next = i + 1;
      while (/\s/.test(text[next] || '') && next < text.length) next += 1;
      if (text[next] === ':') {
        const key = JSON.parse(text.slice(start, i + 1));
        const keys = stack[stack.length - 1];
        if (keys.has(key)) throw new Error(`Duplicate JSON key: ${key}`);
        keys.add(key);
      }
    }
  }
  return parsed;
}

function validateManifest(manifest, filePath, entries) {
  const isV2 = manifest?.schemaVersion === 'stellar-seed-package-v2';
  if (!exactKeys(manifest, ['schemaVersion', 'packageId', 'packageVersion', 'components',
    ...(isV2 ? ['transformationEvidence'] : [])]) ||
      (!isV2 && manifest.schemaVersion !== 'stellar-seed-package-v1') ||
      manifest.packageId !== 'stellar-universe') {
    throw new Error('Invalid seed package manifest');
  }
  const version = manifest.packageVersion;
  if (typeof version !== 'string' || !/^[0-9]/.test(version) ||
      version.trim() !== version || !semver.valid(version) ||
      path.basename(filePath) !== `seed-package-v${version}.zip`) {
    throw new Error('Invalid seed package version or filename mismatch');
  }
  if (isV2) {
    const evidence = manifest.transformationEvidence;
    if (!exactKeys(evidence, ['policy', 'baselinePackageVersion', 'baselineManifestSha256',
      'baselinePackageSha256', 'historicalDensityReportSha256', 'historicalCopperValeP4Sha256',
      'historicalEvidenceScope']) ||
      evidence.policy !== 'planet-physical-family-v1' ||
      typeof evidence.baselinePackageVersion !== 'string' ||
      !/^[0-9]/.test(evidence.baselinePackageVersion) ||
      evidence.baselinePackageVersion.trim() !== evidence.baselinePackageVersion ||
      !semver.valid(evidence.baselinePackageVersion) ||
      semver.gte(evidence.baselinePackageVersion, version) ||
      !['baselineManifestSha256', 'baselinePackageSha256', 'historicalDensityReportSha256',
        'historicalCopperValeP4Sha256'].every((key) =>
        typeof evidence[key] === 'string' && /^[a-f0-9]{64}$/.test(evidence[key])) ||
      evidence.historicalEvidenceScope !== EVIDENCE_SCOPE) {
      throw new Error('Invalid seed transformation evidence');
    }
    Object.freeze(evidence);
  }
  if (!exactKeys(manifest.components, Object.keys(COMPONENTS))) {
    throw new Error('Invalid seed package components');
  }
  const expectedEntries = new Set(['manifest.json', ...Object.values(COMPONENTS)]);
  if (entries.size !== expectedEntries.size ||
      [...entries.keys()].some((name) => !expectedEntries.has(name))) {
    throw new Error('Unexpected or missing seed package entries');
  }
  let total = 0;
  for (const [key, name] of Object.entries(COMPONENTS)) {
    const item = manifest.components[key];
    if (!exactKeys(item, ['path', 'bytes', 'sha256']) || item.path !== name ||
        !Number.isSafeInteger(item.bytes) || item.bytes < 0 ||
        item.bytes > MAX_COMPONENT_BYTES ||
        typeof item.sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(item.sha256)) {
      throw new Error(`Invalid seed component metadata: ${key}`);
    }
    total += item.bytes;
    if (total > MAX_TOTAL_COMPONENT_BYTES) {
      throw new Error('Seed package components exceed total size limit');
    }
    if (entries.get(name).uncompressedSize !== item.bytes) {
      throw new Error(`Seed component size mismatch: ${key}`);
    }
    Object.freeze(item);
  }
  Object.freeze(manifest.components);
  return Object.freeze(manifest);
}

// Use one handle for both phases. Close it in a finally block. The returned
// buffers are released to the caller only after every component verifies.
async function openSeedPackage(filePath) {
  const archive = await openSeedArchive(filePath);
  try {
    const bytes = await archive.read('manifest.json', MAX_MANIFEST_BYTES);
    const manifest = validateManifest(parseSeedJson(bytes), filePath, archive.entries);
    const manifestSha256 = digest(bytes);
    return Object.freeze({
      manifest,
      packageId: manifest.packageId,
      version: manifest.packageVersion,
      manifestSha256,
      async verifyComponents() {
        const verified = {};
        for (const [key, name] of Object.entries(COMPONENTS)) {
          const item = manifest.components[key];
          const payload = await archive.read(name, item.bytes);
          if (payload.length !== item.bytes || digest(payload) !== item.sha256) {
            throw new Error(`Seed component digest or size mismatch: ${key}`);
          }
          verified[key] = payload;
        }
        if (manifest.transformationEvidence) {
          const evidence = manifest.transformationEvidence;
          const copper = parseSeedJson(verified.copperValeSeed);
          if (copper.p4OutputSha256 !== evidence.historicalCopperValeP4Sha256) {
            throw new Error('Historical Copper Vale P4 evidence mismatch');
          }
          const delivery = await openSeedArchiveBuffer(verified.nonSolDelivery);
          try {
            const report = await delivery.read(HISTORICAL_REPORT, MAX_COMPONENT_BYTES);
            if (digest(report) !== evidence.historicalDensityReportSha256) {
              throw new Error('Historical density report evidence mismatch');
            }
          } finally {
            delivery.close();
          }
        }
        return verified;
      },
      close: archive.close,
    });
  } catch (error) {
    archive.close();
    throw error;
  }
}

// This is the write-planning entry point: "apply" never returns unverified data.
async function prepareSeedPackage(filePath, successfulMarker) {
  const pkg = await openSeedPackage(filePath);
  try {
    const status = compareSeedVersion(pkg, successfulMarker);
    const components = status === 'apply' ? await pkg.verifyComponents() : null;
    return {
      packageId: pkg.packageId,
      version: pkg.version,
      manifestSha256: pkg.manifestSha256,
      manifest: pkg.manifest,
      status,
      components,
    };
  } finally {
    pkg.close();
  }
}

module.exports = {
  openSeedPackage,
  prepareSeedPackage,
  parseSeedJson,
  MAX_MANIFEST_BYTES,
  MAX_COMPONENT_BYTES,
  MAX_TOTAL_COMPONENT_BYTES,
};
