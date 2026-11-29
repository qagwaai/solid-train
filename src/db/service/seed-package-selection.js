'use strict';

const fs = require('node:fs/promises');
const path = require('node:path');
const semver = require('semver');

async function selectSeedPackage(directory) {
  if (typeof directory !== 'string' || !directory.trim()) {
    throw new Error('SEED_PACKAGE_DIRECTORY must specify the seed package directory');
  }
  const entries = await fs.readdir(directory, { withFileTypes: true });
  const candidates = [];
  for (const entry of entries) {
    if (!entry.name.startsWith('seed-package-v') || !entry.name.endsWith('.zip')) continue;
    const version = entry.name.slice('seed-package-v'.length, -'.zip'.length);
    if (
      !entry.isFile() ||
      !/^[0-9]/.test(version) ||
      version.trim() !== version ||
      !semver.valid(version)
    ) {
      throw new Error(`Invalid seed package candidate: ${entry.name}`);
    }
    candidates.push({ version, filePath: path.join(directory, entry.name) });
  }
  if (!candidates.length) {
    throw new Error(`No versioned seed package found in ${directory}`);
  }
  candidates.sort((left, right) => semver.rcompare(left.version, right.version));
  if (candidates.length > 1 && semver.eq(candidates[0].version, candidates[1].version)) {
    throw new Error(`Multiple seed packages have the highest version precedence: ${directory}`);
  }
  return candidates[0];
}

module.exports = { selectSeedPackage };
