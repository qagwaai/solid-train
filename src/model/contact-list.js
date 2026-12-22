'use strict';

const CONTACT_LIST_REQUEST_EVENT = 'contact-list-request';
const CONTACT_LIST_RESPONSE_EVENT = 'contact-list-response';
const DEFAULT_CONTACT_LIMIT = 100;
const MAX_CONTACT_LIMIT = 500;

function contactListFailure(payload, reason, message) {
  const offset =
    Number.isSafeInteger(payload?.offset) && payload.offset >= 0 ? payload.offset : 0;
  const limit =
    Number.isSafeInteger(payload?.limit) && payload.limit > 0
      ? Math.min(payload.limit, MAX_CONTACT_LIMIT)
      : DEFAULT_CONTACT_LIMIT;
  return {
    success: false,
    reason,
    message,
    playerName: typeof payload?.playerName === 'string' ? payload.playerName : '',
    ...(typeof payload?.characterId === 'string' ? { characterId: payload.characterId } : {}),
    correlationId: payload?.correlationId ?? null,
    requestIdentity: payload?.requestIdentity ?? null,
    contacts: [],
    relationshipCount: 0,
    total: 0,
    offset,
    limit,
    hasMore: false,
  };
}

module.exports = {
  CONTACT_LIST_REQUEST_EVENT,
  CONTACT_LIST_RESPONSE_EVENT,
  DEFAULT_CONTACT_LIMIT,
  MAX_CONTACT_LIMIT,
  contactListFailure,
};
