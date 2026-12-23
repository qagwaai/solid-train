'use strict';

const JAX_ID = 'npc-jax';

function buildJaxSeed(epoch) {
  const appearance = {
    faceShape: 'angular', skinTone: 'medium', hairStyle: 'short-crop', hairColor: 'silver',
    eyeStyle: 'almond', eyeColor: 'amber', expressionPreset: 'warm', apparelAccent: 'none',
    facialHair: 'full-beard', scar: 'brow-left', tattoo: 'none',
  };
  return {
    npcId: JAX_ID,
    deterministicSeed: 'npc-jax-v1',
    descriptor: { schemaVersion: 'sw-15-m1-v1', presetVersion: 'v1', ...appearance },
    appliedOverrides: Object.keys(appearance),
    createdAt: epoch,
    updatedAt: epoch,
    captain: {
      name: 'Jax', role: 'miner', solarSystemId: 'sol', ownerType: 'npc-friendly',
      model: 'Mining Skiff', tier: 1, label: 'Unidentified mining ship',
      offsetKm: { x: -9, y: 1.4, z: 5.5 },
      shipName: 'Prospector\u2019s Luck', homePort: 'Mars Station', destination: 'Local mining site',
      transponder: { itemType: 'transponder', damageStatus: 'intact' },
    },
  };
}

module.exports = { JAX_ID, buildJaxSeed };
