'use strict';

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function assertSafeKey(key) {
  if (
    !key ||
    key.includes('.') ||
    key.startsWith('$') ||
    ['__proto__', 'constructor', 'prototype'].includes(key)
  ) {
    throw new Error(`Invalid seed field name: ${key}`);
  }
}

/**
 * Collect leaf paths that are absent or null; existing values, including zero,
 * false, empty strings, and populated arrays, remain untouched.
 */
function collectFillMissing(existing, seed, prefix) {
  const updates = {};
  function visit(current, incoming, field) {
    if (incoming === null || incoming === undefined) return;
    if (isRecord(incoming)) {
      if (current != null && !isRecord(current)) {
        throw new Error(`Cannot fill object fields beneath non-object ${field}`);
      }
      for (const [key, value] of Object.entries(incoming)) {
        assertSafeKey(key);
        visit(current?.[key], value, `${field}.${key}`);
      }
      return;
    }
    if (current === null || current === undefined) updates[field] = incoming;
  }
  assertSafeKey(prefix);
  visit(existing, seed, prefix);
  return updates;
}

module.exports = { collectFillMissing };
