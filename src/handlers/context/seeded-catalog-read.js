'use strict';

function publicCatalogRecord(record) {
  if (!record) return record;
  const result = { ...record };
  for (const key of ['_id', '__v', 'createdAt', 'updatedAt', 'searchTerms', 'seedVersion', 'seededAt']) {
    delete result[key];
  }
  return result;
}

module.exports = { publicCatalogRecord };
