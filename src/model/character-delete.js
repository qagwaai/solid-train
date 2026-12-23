'use strict';

const CHARACTER_DELETE_REQUEST_EVENT = 'character-delete-request';
const CHARACTER_DELETE_RESPONSE_EVENT = 'character-delete-response';

class FirstCallRequiredError extends Error {
  constructor() {
    super('Complete Jax First Call before deleting this character');
  }
}

/**
 * @typedef {Object} CharacterDeleteRequest
 * @property {string} playerName
 * @property {string} sessionKey
 * @property {string} characterId
 * @property {string} [characterName]
 */

/**
 * @typedef {Object} CharacterDeleteResponse
 * @property {boolean} success
 * @property {string} message
 * @property {string} playerName
 * @property {string} [characterId]
 * @property {'first-call-required'} [reason]
 */

module.exports = {
  CHARACTER_DELETE_REQUEST_EVENT,
  CHARACTER_DELETE_RESPONSE_EVENT,
  FirstCallRequiredError,
};
