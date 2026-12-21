'use strict';

// Verify the original plan hashes with the same canonicalizer used to create
// the delivery. stdin is one plan JSON object per line, supplied by Python.
const readline = require('node:readline');
const { sha256 } = require('../src/model/copper-vale-catalog-reconciliation');

async function main() {
  let count = 0;
  for await (const line of readline.createInterface({ input: process.stdin, crlfDelay: Infinity })) {
    const plan = JSON.parse(line);
    const { planSha256, ...payload } = plan;
    if (typeof planSha256 !== 'string' || sha256(payload) !== planSha256) {
      throw new Error(`Plan hash mismatch: ${plan.systemId || '(unknown)'}`);
    }
    count++;
  }
  process.stdout.write(`${count}\n`);
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
