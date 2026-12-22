'use strict';

const { createSchemaValidator } = require('../model/schema-validator');
const requestSchema = require('../../api/schemas/contact-list-request.schema.json');
const {
  CONTACT_LIST_REQUEST_EVENT,
  CONTACT_LIST_RESPONSE_EVENT,
  MAX_CONTACT_LIMIT,
  DEFAULT_CONTACT_LIMIT,
  contactListFailure,
} = require('../model/contact-list');

const validateRequest = createSchemaValidator({ allErrors: true }).compile(requestSchema);
const nameCollator = new Intl.Collator('en', { sensitivity: 'base', numeric: true });

function normalizeSearch(value) {
  if (typeof value !== 'string') return '';
  return value.normalize('NFC').trim().replace(/\s+/gu, ' ').toLocaleLowerCase('en-US');
}

function normalizeName(value) {
  if (typeof value !== 'string') return '';
  return value.normalize('NFC').trim().replace(/\s+/gu, ' ').toLocaleLowerCase('en-US');
}

function parseLimit(value) {
  if (value === undefined || value === null) return DEFAULT_CONTACT_LIMIT;
  if (!Number.isSafeInteger(value) || value <= 0) return null;
  return Math.min(value, MAX_CONTACT_LIMIT);
}

class ContactListMessageHandler {
  constructor(context) {
    this.context = context;
  }

  async buildResponse(payload) {
    if (!validateRequest(payload)) {
      return contactListFailure(payload, 'invalid-request', 'Invalid contact list request');
    }
    if (payload.requestIdentity.containerId !== payload.characterId) {
      return contactListFailure(
        payload,
        'invalid-request',
        'requestIdentity.containerId does not match characterId'
      );
    }

    const offset = payload.offset ?? 0;
    const limit = parseLimit(payload.limit);
    if (!Number.isSafeInteger(offset) || offset < 0 || limit === null) {
      return contactListFailure(payload, 'invalid-request', 'Invalid contact list paging');
    }

    try {
      const characters = await this.context.getCharactersAsync(payload.playerName, { strict: true });
      if (!characters.some((character) => character.id === payload.characterId)) {
        return contactListFailure(
          payload,
          'character-not-found',
          'Character was not found or is not owned by this player'
        );
      }

      if (!this.context.databaseService?.listCharacterContacts ||
          !this.context.databaseService?.getSeededNpcOwners) {
        throw new Error('Character contact storage is unavailable');
      }
      if (typeof this.context.databaseService.isCharacterContactIndexReady === 'function' &&
          !(await this.context.databaseService.isCharacterContactIndexReady())) {
        throw new Error('Character contact uniqueness index is not ready');
      }

      const relationships = await this.context.databaseService.listCharacterContacts(
        payload.characterId
      );
      // M1 implementation loads the character's full relationship set and canonical
      // owner set, then searches/sorts/pages in memory. No hard contact cap is
      // approved, so this is not a scalable bounded-paging implementation.
      // Viable future alternatives: indexed relationship collection paging with
      // normalized name keys, bounded cursor/keyset pagination, or server-side
      // search over an indexed normalized-name field. The indexes above only
      // support direct model declaration/readiness checks; they do not currently
      // change this handler's implementation.
      const npcIds = [...new Set(relationships.map((entry) => entry.npcId).filter(Boolean))];
      const owners = npcIds.length
        ? await this.context.databaseService.getSeededNpcOwners({ npcIds })
        : [];
      const ownersByNpcId = new Map(owners.map((owner) => [owner.npcId, owner]));

      const search = normalizeSearch(payload.search);
      const contacts = relationships
        .map((relationship) => {
          const owner = ownersByNpcId.get(relationship.npcId);
          if (owner) {
            const name = this.context.toNonEmptyString(owner.name);
            if (!name) throw new Error(`NPC ${relationship.npcId} has a blank current name`);
            return { npcId: relationship.npcId, name, status: 'available' };
          }
          const name = this.context.toNonEmptyString(relationship.lastKnownName);
          if (!name) throw new Error(`NPC ${relationship.npcId} has no retained name`);
          return { npcId: relationship.npcId, name, status: 'unavailable' };
        })
        .filter((contact) => !search || normalizeName(contact.name).includes(search))
        .sort((left, right) =>
          nameCollator.compare(left.name, right.name) ||
          (left.npcId < right.npcId ? -1 : left.npcId > right.npcId ? 1 : 0)
        );

      const relationshipCount = relationships.length;
      const total = contacts.length;
      const page = contacts.slice(offset, offset + limit);
      return {
        success: true,
        message: page.length
          ? 'Contact list retrieved successfully'
          : search
            ? 'No contacts matched the search'
            : 'No saved contacts found',
        playerName: this.context.getPlayer(payload.playerName)?.playerName || payload.playerName,
        characterId: payload.characterId,
        correlationId: payload.correlationId,
        requestIdentity: payload.requestIdentity,
        contacts: page,
        relationshipCount,
        total,
        offset,
        limit,
        hasMore: offset + limit < total,
      };
    } catch (error) {
      this.context.log(`[contact-list-handler] Failed to list contacts: ${error.message}`);
      return contactListFailure(payload, 'internal-error', 'Contact list is unavailable');
    }
  }

  async handle(socket, payload) {
    this.context.logHandlerMessage(CONTACT_LIST_REQUEST_EVENT, payload);
    const response = await this.buildResponse(payload);
    socket.emit(CONTACT_LIST_RESPONSE_EVENT, response);
    return response;
  }
}

module.exports = { ContactListMessageHandler };
