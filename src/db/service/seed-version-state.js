'use strict';

const semver = require('semver');

function assertVersion(value, label) {
  if (
    typeof value !== 'string' ||
    !/^[0-9]/.test(value) ||
    value.trim() !== value ||
    !semver.valid(value)
  ) {
    throw new Error(`Invalid ${label} seed package version`);
  }
}

function assertDigest(value, label) {
  if (typeof value !== 'string' || !/^[a-f0-9]{64}$/.test(value)) {
    throw new Error(`Invalid ${label} seed manifest digest`);
  }
}

function compareSeedVersion(selected, marker) {
  if (!selected || typeof selected.packageId !== 'string' || !selected.packageId.trim()) {
    throw new Error('Invalid seed package identity');
  }
  assertVersion(selected.version, 'selected');
  assertDigest(selected.manifestSha256, 'selected');
  if (marker == null) return 'apply';
  if (typeof marker.packageId !== 'string' || !marker.packageId.trim()) {
    throw new Error('Invalid successful seed marker identity');
  }
  assertVersion(marker.version, 'stored');
  assertDigest(marker.manifestSha256, 'stored');
  if (marker.packageId !== selected.packageId) {
    throw new Error('Seed package identity does not match the successful marker');
  }
  const comparison = semver.compare(selected.version, marker.version);
  if (comparison < 0) {
    throw new Error('Selected seed package is older than the successful database version');
  }
  if (comparison === 0) {
    if (
      selected.version !== marker.version ||
      selected.manifestSha256 !== marker.manifestSha256
    ) {
      throw new Error('Seed package changed without a new version');
    }
    return 'current';
  }
  return 'apply';
}

module.exports = { compareSeedVersion };
