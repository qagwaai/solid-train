'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createSchemaValidator } = require('../src/model/schema-validator');

const ajv = createSchemaValidator({ allErrors: true });
for (const name of ['contact-list-request', 'contact-list-response']) {
  ajv.addSchema(require(`../api/schemas/${name}.schema.json`), `${name}.schema.json`);
}

const validateRequest = ajv.getSchema('contact-list-request.schema.json');
const validateResponse = ajv.getSchema('contact-list-response.schema.json');

function request(overrides = {}) {
  return {
    playerName: 'PilotOne',
    sessionKey: 'session-1',
    characterId: 'character-1',
    correlationId: '05bf6f98-a26f-4ccb-aa53-ef81259e8303',
    requestIdentity: {
      operation: 'contact-list',
      entityType: 'contact',
      containerId: 'character-1',
      clientTag: 'preserve me',
    },
    search: 'sal',
    offset: 0,
    limit: 100,
    ...overrides,
  };
}

function success(overrides = {}) {
  return {
    success: true,
    message: 'Contact list retrieved successfully',
    playerName: 'PilotOne',
    characterId: 'character-1',
    correlationId: '05bf6f98-a26f-4ccb-aa53-ef81259e8303',
    requestIdentity: {
      operation: 'contact-list',
      entityType: 'contact',
      containerId: 'character-1',
      clientTag: 'preserve me',
    },
    contacts: [
      { npcId: 'npc-elias-fujimoto', name: 'Elias Fujimoto', status: 'available',
        saved: true, callable: false, callReason: 'not-callable', distanceKm: null, oneWaySeconds: null },
      { npcId: 'npc-sal-rosenwood', name: 'Sal Rosenwood', status: 'unavailable',
        saved: true, callable: false, callReason: 'unavailable', distanceKm: null, oneWaySeconds: null },
    ],
    relationshipCount: 2,
    total: 2,
    offset: 0,
    limit: 100,
    hasMore: false,
    ...overrides,
  };
}

function failure(overrides = {}) {
  return {
    success: false,
    message: 'Invalid session',
    reason: 'invalid-session',
    playerName: 'PilotOne',
    characterId: 'character-1',
    correlationId: null,
    requestIdentity: null,
    contacts: [],
    relationshipCount: 0,
    total: 0,
    offset: 0,
    limit: 100,
    hasMore: false,
    ...overrides,
  };
}

function valid(validate, value) {
  assert.equal(validate(value), true, ajv.errorsText(validate.errors));
}

function invalid(validate, value) {
  assert.equal(validate(value), false, JSON.stringify(value));
}

test('contact request and successful response schemas accept valid identities and paging', () => {
  const payload = request();
  valid(validateRequest, payload);
  valid(validateResponse, success());

  const noMatches = success({
    message: 'No contacts matched the search',
    contacts: [],
    relationshipCount: 2,
    total: 0,
  });
  valid(validateResponse, noMatches);

  const pastEnd = success({
    contacts: [],
    relationshipCount: 2,
    total: 2,
    offset: 200,
    limit: 100,
    hasMore: false,
  });
  valid(validateResponse, pastEnd);
});

test('successful response rejects invalid correlation and contact request identity', () => {
  invalid(validateResponse, success({ characterId: '' }));
  invalid(validateResponse, success({ characterId: '   ' }));
  const missingCharacterId = success();
  delete missingCharacterId.characterId;
  invalid(validateResponse, missingCharacterId);

  for (const correlationId of [null, 42, '', '   ']) {
    invalid(validateResponse, success({ correlationId }));
  }

  for (const requestIdentity of [
    null,
    [],
    {},
    { operation: 'character-list', entityType: 'contact', containerId: 'character-1' },
    { operation: 'contact-list', entityType: 'character', containerId: 'character-1' },
    { operation: 'contact-list', entityType: 'contact', containerId: '' },
    { operation: 'contact-list', entityType: 'contact', containerId: '   ' },
  ]) {
    invalid(validateResponse, success({ requestIdentity }));
  }
});

test('contact names reject whitespace-only values and valid names remain accepted', () => {
  invalid(
    validateResponse,
    success({
      contacts: [{ ...success().contacts[0], name: '   ' }],
    })
  );

  valid(
    validateResponse,
    success({
      contacts: [{ ...success().contacts[1], name: 'José 2.0' }],
      relationshipCount: 1,
    })
  );
});

test('malformed failures preserve flexible correlation and identity echo', () => {
  valid(validateResponse, failure());
  const missingCharacterId = failure();
  delete missingCharacterId.characterId;
  valid(validateResponse, missingCharacterId);
  valid(validateResponse, failure({ characterId: '' }));
  valid(validateResponse, failure({ characterId: '   ' }));
  valid(validateResponse, failure({ correlationId: 'opaque-correlation-id', requestIdentity: [] }));
  valid(
    validateResponse,
    failure({
      correlationId: 42,
      requestIdentity: { operation: 'wrong-operation', entityType: null, containerId: null },
    })
  );
});

test('character/container equality is runtime validation, not JSON Schema equality', () => {
  const mismatch = request({
    characterId: 'character-1',
    requestIdentity: {
      operation: 'contact-list',
      entityType: 'contact',
      containerId: 'character-2',
    },
  });

  valid(validateRequest, mismatch);
  assert.notEqual(mismatch.characterId, mismatch.requestIdentity.containerId);

  for (const characterId of ['', '   ']) {
    invalid(validateRequest, request({ characterId }));
  }
  for (const containerId of ['', '   ']) {
    invalid(
      validateRequest,
      request({
        requestIdentity: {
          operation: 'contact-list',
          entityType: 'contact',
          containerId,
        },
      })
    );
  }
});
