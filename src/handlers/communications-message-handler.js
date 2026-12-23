'use strict';

const { createSchemaValidator } = require('../model/schema-validator');
const { loadFleet, scanTarget, saveCaptain } = require('./context/fleet-encounters');
const { npcCall, callLog } = require('./context/npc-calls');

const ajv = createSchemaValidator();
ajv.addSchema(require('../../api/schemas/spatial-state.schema.json'), 'spatial-state.schema.json');
ajv.addSchema(require('../../api/schemas/communications.schema.json'), 'communications.schema.json');

const operations = {
  'encounter-list': (_ctx, fleet) => ({
    message: 'Encounters retrieved', encounters: [...fleet.targets.values()].map((row) => row.encounter),
  }),
  'target-scan': scanTarget,
  'contact-add': (_ctx, fleet, payload) => saveCaptain(fleet, payload),
  'npc-call': npcCall,
  'call-log': (_ctx, fleet, payload) => callLog(fleet, payload),
};

function communicationFailure(payload, reason, message) {
  return {
    success: false, reason, message, correlationId: payload?.correlationId ?? null,
    requestIdentity: payload?.requestIdentity ?? null,
  };
}

const messages = {
  'scanner-damaged': 'Repair the Sensor Array',
  'scanner-missing': 'Install a Sensor Array',
  'not-identified': 'Scan this ship first',
  'position-unavailable': 'No common position is available',
  'out-of-range': 'Target is out of range',
  'first-target-required': 'Complete First Target before calling Jax',
  'wrong-speaker': 'Only the assigned character can make the first call',
  'turn-conflict': 'The call has changed. Poll for the current turn',
  'off-topic': 'Ask about station repairs or a tow',
  'ai-unavailable': 'Typed questions are unavailable. Choose an authored reply',
};

const communications = Object.keys(operations).map((operation) => {
  const name = operation.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());
  const validate = ajv.getSchema(`communications.schema.json#/definitions/${name}Request`);
  if (!validate) throw new Error(`Missing request schema: ${operation}`);
  return {
    event: `${operation}-request`, handlerKey: `${name}MessageHandler`, errorLabel: operation,
    canonicalOperation: operation, handlerOwnsCorrelation: true, requiresSession: true, authResponse: false,
    failureResponseEvent: `${operation}-response`, failureResponse: communicationFailure,
    internalErrorMessage: 'Communications unavailable',
    validate,
  };
});

function communicationHandlers(ctx) {
  return Object.fromEntries(communications.map((entry) => [entry.handlerKey, {
    async handle(socket, payload) {
      const result = await execute(ctx, entry, payload);
      const response = result.reason
        ? communicationFailure(payload, result.reason, messages[result.reason] || result.reason)
        : {
            success: true, correlationId: payload.correlationId, requestIdentity: payload.requestIdentity,
            characterId: payload.characterId, shipId: payload.shipId, ...result,
          };
      socket.emit(entry.failureResponseEvent, response);
      return response;
    },
  }]));
}

async function execute(ctx, entry, payload) {
  if (!entry.validate(payload) || payload.requestIdentity.containerId !== payload.characterId) {
    return { reason: 'invalid-request' };
  }
  const fleet = await loadFleet(ctx, payload);
  if (fleet.reason) return fleet;
  return operations[entry.canonicalOperation](ctx, fleet, payload);
}

module.exports = { communications, communicationHandlers };
