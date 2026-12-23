'use strict';

const { createSchemaValidator } = require('../model/schema-validator');
const { loadFleet, eligibility } = require('./context/fleet-encounters');
const requestSchema = require('../../api/schemas/contact-list-request.schema.json');
const {
  CONTACT_LIST_REQUEST_EVENT,
  CONTACT_LIST_RESPONSE_EVENT,
  MAX_CONTACT_LIMIT,
  DEFAULT_CONTACT_LIMIT,
  contactListFailure,
} = require('../model/contact-list');

/** @typedef {{ playerName:string, characterId:string, shipId?:string, correlationId:string, requestIdentity:{containerId:string}, offset?:number, limit?:number, search?:string }} ContactRequest */
/** @type {import('ajv').ValidateFunction<ContactRequest>} */
const validateRequest = createSchemaValidator({ allErrors: true }).compile(requestSchema);
const nameCollator = new Intl.Collator('en', { sensitivity: 'base', numeric: true });

function normalizeSearch(value) {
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
      const fleet = await loadFleet(this.context, payload);
      if (fleet.reason) {
        return contactListFailure(
          payload,
          fleet.reason === 'ship-not-found' ? 'invalid-request' : fleet.reason,
          'Character or ship is not owned by this player'
        );
      }

      const relationships = [...fleet.contacts.values()].filter((entry) => entry.saved);
      const npcIds = relationships.map((entry) => entry.npcId).filter((id) => !fleet.targets.has(id));
      const owners = npcIds.length
        ? await this.context.databaseService.getSeededNpcOwners({ npcIds })
        : [];
      const ownersByNpcId = new Map(owners.map((owner) => [owner.npcId, owner]));

      const search = normalizeSearch(payload.search);
      const contacts = relationships
        .map((relationship) => {
          const { npcId } = relationship;
          const captain = fleet.targets.get(npcId)?.captain;
          const npc = captain || ownersByNpcId.get(npcId);
          const name = this.context.toNonEmptyString(npc ? npc.name : relationship.lastKnownName);
          if (!name) throw new Error(`NPC ${npcId} has no display name`);
          const signal = eligibility(fleet, npcId);
          if (!captain && npc) signal.callReason = 'not-callable';
          return { npcId, name, status: npc ? 'available' : 'unavailable', saved: true, ...signal };
        })
        .filter((contact) => !search || normalizeSearch(contact.name).includes(search))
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
        ...(payload.shipId ? { shipId: payload.shipId } : {}),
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
