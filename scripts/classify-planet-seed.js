'use strict';

const readline = require('node:readline');
const { classifySeedPlanet } = require('../src/model/planet-physical-family');
const {
  sha256,
  physicalBodyFields,
} = require('../src/model/copper-vale-catalog-reconciliation');

function planets(bodies) {
  return bodies.map((body) => {
    if (body.bodyType === 'planet' && body.createdByCharacterId !== 'system-catalog') {
      throw new Error(`Non-seed planet in package: ${body.id}`);
    }
    return classifySeedPlanet(body);
  });
}

function transform(kind, value, baseline) {
  if (kind === 'sol') return { ...value, bodies: planets(value.bodies) };
  if (kind === 'bulk') {
    const { planSha256, ...payload } = value;
    if (sha256(payload) !== planSha256) throw new Error(`Invalid bulk plan: ${value.systemId}`);
    payload.baseBodies = planets(payload.baseBodies);
    payload.generatedBodies = planets(payload.generatedBodies);
    return { ...payload, planSha256: sha256(payload) };
  }
  if (kind === 'density' || kind === 'copper-density') {
    const { planSha256, ...payload } = value;
    if (sha256(payload) !== planSha256) throw new Error(`Invalid density plan: ${value.systemId}`);
    if (!/^[a-f0-9]{64}$/.test(baseline)) throw new Error('Missing transformed baseline digest');
    payload.baselinePlanSha256 = baseline;
    return { ...payload, planSha256: sha256(payload) };
  }
  if (kind === 'copper') {
    const originalBodyHashes = Object.fromEntries(
      value.bodies.map((body) => [body.id, sha256(body)])
    );
    const originalPlanSha256 = sha256({
      schemaVersion: value.schemaVersion,
      systemId: value.systemId,
      epoch: value.epoch,
      p4OutputSha256: value.p4OutputSha256,
      revisions: value.revisions,
      hashes: value.hashes,
      expectedBodies: value.expectedBodies,
      expectedMarketSha256: value.expectedMarketSha256,
      expectedMarketSeedSha256: value.expectedMarketSeedSha256,
    });
    if (
      sha256(originalBodyHashes) !== sha256(value.expectedBodies) ||
      sha256(value.bodies.map(physicalBodyFields)) !== value.hashes.physicalSha256 ||
      originalPlanSha256 !== value.planSha256
    ) {
      throw new Error('Invalid original Copper Vale body or plan digest');
    }
    const bodies = planets(value.bodies);
    const expectedBodies = Object.fromEntries(bodies.map((body) => [body.id, sha256(body)]));
    const hashes = { ...value.hashes, physicalSha256: sha256(bodies.map(physicalBodyFields)) };
    const planSha256 = sha256({
      schemaVersion: value.schemaVersion,
      systemId: value.systemId,
      epoch: value.epoch,
      p4OutputSha256: value.p4OutputSha256,
      revisions: value.revisions,
      hashes,
      expectedBodies,
      expectedMarketSha256: value.expectedMarketSha256,
      expectedMarketSeedSha256: value.expectedMarketSeedSha256,
    });
    return { ...value, bodies, expectedBodies, hashes, planSha256 };
  }
  throw new Error(`Unknown seed component kind: ${kind}`);
}

async function main() {
  for await (const line of readline.createInterface({ input: process.stdin, crlfDelay: Infinity })) {
    const request = JSON.parse(line);
    const result = transform(request.kind, request.value, request.baseline);
    process.stdout.write(`${JSON.stringify(result)}\n`);
  }
}

if (require.main === module) {
  main().catch((error) => {
    console.error(error.stack || error.message);
    process.exitCode = 1;
  });
}

module.exports = { transform };
