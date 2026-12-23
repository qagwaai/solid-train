'use strict';

const { REGISTER_EVENT } = require('../model/register');
const { LOGIN_EVENT } = require('../model/login');
const { CHARACTER_LIST_REQUEST_EVENT } = require('../model/character-list');
const { CHARACTER_ADD_REQUEST_EVENT } = require('../model/character-add');
const { CHARACTER_DELETE_REQUEST_EVENT } = require('../model/character-delete');
const { CHARACTER_EDIT_REQUEST_EVENT } = require('../model/character-edit');
const { CHARACTER_BUST_CREATE_REQUEST_EVENT } = require('../model/character-bust-create');
const { CHARACTER_BUST_READ_REQUEST_EVENT } = require('../model/character-bust-read');
const { CHARACTER_BUST_UPDATE_REQUEST_EVENT } = require('../model/character-bust-update');
const { NPC_BUST_CREATE_REQUEST_EVENT } = require('../model/npc-bust-create');
const { NPC_BUST_READ_REQUEST_EVENT } = require('../model/npc-bust-read');
const { NPC_BUST_UPDATE_REQUEST_EVENT } = require('../model/npc-bust-update');
const { SHIP_LIST_REQUEST_EVENT } = require('../model/ship-list');
const { SHIP_UPSERT_REQUEST_EVENT } = require('../model/ship-upsert');
const { SHIP_LIST_BY_OWNER_REQUEST_EVENT } = require('../model/ship-list-by-owner');
const { SHIP_TRANSFER_REQUEST_EVENT } = require('../model/ship-transfer');
const {
  GAME_JOIN_REQUEST_EVENT,
  GAME_JOIN_RESPONSE_EVENT,
  validJoinCorrelation,
  gameJoinFailure,
} = require('../model/game-join');
const { MISSION_UPSERT_REQUEST_EVENT } = require('../model/mission-upsert');
const { CELESTIAL_BODY_UPSERT_REQUEST_EVENT } = require('../model/celestial-body-upsert');
const { CELESTIAL_BODY_LIST_REQUEST_EVENT } = require('../model/celestial-body-list');
const { MISSION_LIST_REQUEST_EVENT } = require('../model/mission-list');
const { ITEM_UPSERT_REQUEST_EVENT } = require('../model/item-upsert');
const { ITEM_LIST_BY_CONTAINER_REQUEST_EVENT } = require('../model/item-list-by-container');
const { ITEM_LIST_BY_LOCATION_REQUEST_EVENT } = require('../model/item-list-by-location');
const { ITEM_REMOVE_REQUEST_EVENT } = require('../model/item-remove');
const { LAUNCH_ITEM_REQUEST_EVENT } = require('../model/launch-item');
const { TRACTOR_BEAM_ACTIVATE_REQUEST_EVENT } = require('../model/tractor-beam-activate');
const { MARKET_LIST_REQUEST_EVENT } = require('../model/market-list');
const { MARKET_LIST_BY_LOCATION_REQUEST_EVENT } = require('../model/market-list-by-location');
const { MARKET_QUOTE_REQUEST_EVENT } = require('../model/market-quote');
const { MARKET_INVENTORY_LIST_REQUEST_EVENT } = require('../model/market-inventory-list');
const { MARKET_LEDGER_LIST_REQUEST_EVENT } = require('../model/market-ledger-list');
const {
  CREDIT_LEDGER_LIST_REQUEST_EVENT,
  CREDIT_LEDGER_LIST_RESPONSE_EVENT,
  creditLedgerFailure,
} = require('../model/credit-ledger-list');
const {
  CONTACT_LIST_REQUEST_EVENT,
  CONTACT_LIST_RESPONSE_EVENT,
  contactListFailure,
} = require('../model/contact-list');
const { communications } = require('./communications-message-handler');
const { MARKET_BUY_REQUEST_EVENT } = require('../model/market-buy');
const { MARKET_SELL_REQUEST_EVENT } = require('../model/market-sell');
const { MARKET_LISTING_CREATE_REQUEST_EVENT } = require('../model/market-listing-create');
const { MARKET_OFFER_CREATE_REQUEST_EVENT } = require('../model/market-offer-create');
const { MARKET_OFFER_ACCEPT_REQUEST_EVENT } = require('../model/market-offer-accept');
const { ITEM_LIST_BY_OWNER_REQUEST_EVENT } = require('../model/item-list-by-owner');
const { SHIP_SALVAGE_CLAIM_REQUEST_EVENT } = require('../model/ship-salvage-claim');
const { SHIP_PIRACY_SEIZE_REQUEST_EVENT } = require('../model/ship-piracy-seize');
const { SHIP_LIST_BY_NPC_OWNER_REQUEST_EVENT } = require('../model/ship-list-by-npc-owner');
const { SOLAR_SYSTEM_LIST_REQUEST_EVENT } = require('../model/solar-system-list');
const { SOLAR_SYSTEM_GET_REQUEST_EVENT } = require('../model/solar-system-get');
const {
  NAVIGATION_ROUTE_ESTIMATE_REQUEST_EVENT,
  NAVIGATION_ROUTE_ESTIMATE_RESPONSE_EVENT,
  navigationEstimateSocketFailure,
} = require('../model/navigation-route-estimate');
const {
  NAVIGATION_ROUTE_EDGE_BATCH_REQUEST_EVENT,
  NAVIGATION_ROUTE_EDGE_BATCH_RESPONSE_EVENT,
} = require('../model/navigation-route-edge-batch');
const {
  navigationRouteEdgeBatchSocketFailure,
} = require('./navigation-route-edge-batch-message-handler');
const { STAR_LIST_REQUEST_EVENT } = require('../model/star-list');
const { STAR_GET_REQUEST_EVENT } = require('../model/star-get');
const {
  resolveCorrelationId,
  normalizeRequestIdentity,
  applyCorrelationEcho,
} = require('./correlation-metadata');
const { INVALID_SESSION_EVENT, INVALID_SESSION_MESSAGE } = require('../model/session');
const { createLogger } = require('../logging/logger');

const socketLogger = createLogger({ minLevel: process.env.LOG_LEVEL || 'info' });

function toNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : '';
}

const RESPONSE_CHANNEL_BY_OPERATION = Object.freeze({
  register: 'register-response',
  login: 'login-response',
  'character-list': 'character-list-response',
  'character-add': 'character-add-response',
  'character-delete': 'character-delete-response',
  'character-edit': 'character-edit-response',
  'character-bust-create': 'character-bust-create-response',
  'character-bust-read': 'character-bust-read-response',
  'character-bust-update': 'character-bust-update-response',
  'npc-bust-create': 'npc-bust-create-response',
  'npc-bust-read': 'npc-bust-read-response',
  'npc-bust-update': 'npc-bust-update-response',
  'ship-list': 'ship-list-response',
  'ship-list-by-owner': 'ship-list-by-owner-response',
  'ship-upsert': 'ship-upsert-response',
  'ship-transfer': 'ship-transfer-response',
  'game-join': 'game-join-response',
  'mission-upsert': 'mission-upsert-response',
  'mission-list': 'list-missions-response',
  'list-missions': 'list-missions-response',
  'celestial-body-upsert': 'celestial-body-upsert-response',
  'celestial-body-list': 'celestial-body-list-response',
  'item-upsert': 'item-upsert-response',
  'item-list-by-container': 'item-list-by-container-response',
  'item-list-by-location': 'item-list-by-location-response',
  'item-remove': 'item-remove-response',
  'launch-item': 'launch-item-response',
  'tractor-beam-activate': 'tractor-beam-activate-response',
  'market-list': 'market-list-response',
  'market-list-by-location': 'market-list-by-location-response',
  'market-quote': 'market-quote-response',
  'market-inventory-list': 'market-inventory-list-response',
  'market-ledger-list': 'market-ledger-list-response',
  'credit-ledger-list': CREDIT_LEDGER_LIST_RESPONSE_EVENT,
  'contact-list': CONTACT_LIST_RESPONSE_EVENT,
  ...Object.fromEntries(communications.map((entry) => [entry.canonicalOperation, entry.failureResponseEvent])),
  'market-buy': 'market-buy-response',
  'market-sell': 'market-sell-response',
  'market-listing-create': 'market-listing-create-response',
  'market-offer-create': 'market-offer-create-response',
  'market-offer-accept': 'market-offer-accept-response',
  'item-list-by-owner': 'item-list-by-owner-response',
  'ship-list-by-npc-owner': 'ship-list-by-npc-owner-response',
  'ship-salvage-claim': 'ship-salvage-claim-response',
  'ship-piracy-seize': 'ship-piracy-seize-response',
  'solar-system-list': 'solar-system-list-response',
  'solar-system-get': 'solar-system-get-response',
  'navigation-route-estimate': NAVIGATION_ROUTE_ESTIMATE_RESPONSE_EVENT,
  'navigation-route-edge-batch': NAVIGATION_ROUTE_EDGE_BATCH_RESPONSE_EVENT,
  'star-list': 'star-list-response',
  'star-get': 'star-get-response',
});

const AUTH_CORRELATION = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function normalizeRequestIdentityFromPayload(payload, fallbackOperation) {
  return normalizeRequestIdentity(
    {
      requestIdentity: payload?.requestIdentity,
      operation: fallbackOperation,
      entityTypeCandidates: [
        payload?.itemType,
        payload?.ship?.model,
        payload?.ship?.id,
        payload?.missionId,
        payload?.marketId,
        'unknown',
      ],
      containerIdCandidates: [
        payload?.characterId,
        payload?.shipId,
        payload?.ship?.id,
        payload?.itemId,
        payload?.marketId,
        '-',
      ],
    },
    toNonEmptyString
  );
}

function resolveCorrelationMetadata(entry, payload) {
  const fallbackOperation = entry.operationOverride || entry.event.replace(/-request$/, '');
  const requestIdentity =
    entry.strictRequestIdentityEcho === true &&
    payload?.requestIdentity &&
    typeof payload.requestIdentity === 'object' &&
    !Array.isArray(payload.requestIdentity)
      ? payload.requestIdentity
      : normalizeRequestIdentityFromPayload(payload, fallbackOperation);
  const canonicalOperation = toNonEmptyString(entry.canonicalOperation);
  const correlationId =
    (entry.strictCorrelationIdEcho === true || entry.authResponse === true) &&
    typeof payload?.correlationId === 'string' &&
    payload.correlationId.trim().length > 0
      ? payload.correlationId
      : resolveCorrelationId(payload, toNonEmptyString);

  return {
    correlationId,
    requestIdentity: canonicalOperation
      ? {
          ...requestIdentity,
          operation: canonicalOperation,
        }
      : requestIdentity,
  };
}

function buildEchoPayload(entry, eventName, payload, correlationMetadata) {
  if (entry.handlerOwnsCorrelation === true) {
    return payload;
  }
  if (entry.authResponse === true) {
    const correlationId = correlationMetadata.correlationId;
    return {
      ...payload,
      correlationId: AUTH_CORRELATION.test(correlationId) ? correlationId : null,
    };
  }
  if (eventName === 'invalid-session') {
    return payload;
  }

  const echoedPayload = applyCorrelationEcho(payload, correlationMetadata, toNonEmptyString);
  if (entry.strictCorrelationIdEcho !== true && entry.strictRequestIdentityEcho !== true) {
    return echoedPayload;
  }

  if (!echoedPayload || typeof echoedPayload !== 'object' || Array.isArray(echoedPayload)) {
    return echoedPayload;
  }

  return {
    ...echoedPayload,
    correlationId:
      entry.strictCorrelationIdEcho === true
        ? correlationMetadata.correlationId
        : echoedPayload.correlationId,
    requestIdentity:
      entry.strictRequestIdentityEcho === true
        ? correlationMetadata.requestIdentity
        : echoedPayload.requestIdentity,
  };
}

function resolveOutboundEventName(entry, eventName) {
  const rewriteMap = entry.responseEventRewrite || null;
  if (!rewriteMap || typeof rewriteMap !== 'object') {
    return eventName;
  }

  return rewriteMap[eventName] || eventName;
}

function validateEmitChannel(entry, eventName, correlationMetadata) {
  if (eventName === 'invalid-session') {
    return;
  }

  const operation = toNonEmptyString(correlationMetadata?.requestIdentity?.operation);
  const expectedChannel = RESPONSE_CHANNEL_BY_OPERATION[operation];
  if (!expectedChannel || eventName === expectedChannel) {
    return;
  }

  const diagnostic = {
    type: 'socket-emit-contract-violation',
    handler: entry.handlerKey,
    requestEvent: entry.event,
    emittedEvent: eventName,
    expectedEvent: expectedChannel,
    operation,
    correlationId: correlationMetadata.correlationId,
  };
  socketLogger.error(`[socket] ${JSON.stringify(diagnostic)}`);
  throw new Error(
    `Response channel mismatch: operation=${operation} expected=${expectedChannel} emitted=${eventName}`
  );
}

// Successful npc-call polls repeat every 500 ms; keep them out of the debug stream.
function emitLogLevel(entry, eventName, requestPayload, responsePayload) {
  return entry.canonicalOperation === 'npc-call' && requestPayload?.action === 'poll' &&
    eventName === entry.failureResponseEvent && responsePayload?.success === true
    ? 'trace'
    : 'debug';
}

function logEmit(entry, eventName, correlationMetadata, level = 'debug') {
  const operation = toNonEmptyString(correlationMetadata?.requestIdentity?.operation) || 'unknown';
  const diagnostic = {
    type: 'socket-emit',
    handler: entry.handlerKey,
    requestEvent: entry.event,
    emittedEvent: eventName,
    operation,
    correlationId: correlationMetadata.correlationId,
  };
  socketLogger[level](`[socket] ${JSON.stringify(diagnostic)}`);
}

function createScopedSocket(entry, socket, correlationMetadata, requestPayload) {
  const originalEmit = socket.emit.bind(socket);

  return new Proxy(socket, {
    get(target, property, receiver) {
      if (property === 'emit') {
        return (eventName, responsePayload) => {
          const outboundEventName = resolveOutboundEventName(entry, eventName);
          validateEmitChannel(entry, outboundEventName, correlationMetadata);
          logEmit(entry, outboundEventName, correlationMetadata,
            emitLogLevel(entry, outboundEventName, requestPayload, responsePayload));
          const echoedPayload = buildEchoPayload(
            entry,
            outboundEventName,
            responsePayload,
            correlationMetadata
          );
          return originalEmit(outboundEventName, echoedPayload);
        };
      }

      const value = Reflect.get(target, property, receiver);
      return typeof value === 'function' ? value.bind(target) : value;
    },
  });
}

// Central table for request-event to handler bindings used by server socket wiring.
const SOCKET_HANDLER_REGISTRY = [
  ...communications,
  {
    event: REGISTER_EVENT,
    handlerKey: 'registerMessageHandler',
    errorLabel: 'Register',
    requiresSession: false,
    authResponse: true,
    canonicalOperation: 'register',
  },
  {
    event: LOGIN_EVENT,
    handlerKey: 'loginMessageHandler',
    errorLabel: 'Login',
    requiresSession: false,
    authResponse: true,
    canonicalOperation: 'login',
  },
  {
    event: CHARACTER_LIST_REQUEST_EVENT,
    handlerKey: 'characterListMessageHandler',
    errorLabel: 'Character list',
    canonicalOperation: 'character-list',
    strictCorrelationIdEcho: true,
    strictRequestIdentityEcho: true,
    failureResponseEvent: 'character-list-response',
    failureResponse: (payload, kind) =>
      kind === 'invalid-session'
        ? {
            success: false,
            message: 'Invalid session',
            reason: 'invalid_session',
            playerName: payload?.playerName || '',
            characters: [],
          }
        : {
            success: false,
            message: 'Character roster could not be retrieved',
            reason: 'outcome_unknown',
            playerName: payload?.playerName || '',
            characters: [],
          },
  },
  {
    event: CHARACTER_ADD_REQUEST_EVENT,
    handlerKey: 'characterAddMessageHandler',
    errorLabel: 'Character add',
  },
  {
    event: CHARACTER_DELETE_REQUEST_EVENT,
    handlerKey: 'characterDeleteMessageHandler',
    errorLabel: 'Character delete',
  },
  {
    event: CHARACTER_EDIT_REQUEST_EVENT,
    handlerKey: 'characterEditMessageHandler',
    errorLabel: 'Character edit',
  },
  {
    event: CHARACTER_BUST_CREATE_REQUEST_EVENT,
    handlerKey: 'characterBustCreateMessageHandler',
    errorLabel: 'Character bust create',
  },
  {
    event: CHARACTER_BUST_READ_REQUEST_EVENT,
    handlerKey: 'characterBustReadMessageHandler',
    errorLabel: 'Character bust read',
  },
  {
    event: CHARACTER_BUST_UPDATE_REQUEST_EVENT,
    handlerKey: 'characterBustUpdateMessageHandler',
    errorLabel: 'Character bust update',
  },
  {
    event: NPC_BUST_CREATE_REQUEST_EVENT,
    handlerKey: 'npcBustCreateMessageHandler',
    errorLabel: 'NPC bust create',
  },
  {
    event: NPC_BUST_READ_REQUEST_EVENT,
    handlerKey: 'npcBustReadMessageHandler',
    errorLabel: 'NPC bust read',
  },
  {
    event: NPC_BUST_UPDATE_REQUEST_EVENT,
    handlerKey: 'npcBustUpdateMessageHandler',
    errorLabel: 'NPC bust update',
  },
  { event: SHIP_LIST_REQUEST_EVENT, handlerKey: 'shipListMessageHandler', errorLabel: 'Ship list' },
  {
    event: SHIP_LIST_BY_OWNER_REQUEST_EVENT,
    handlerKey: 'shipListByOwnerMessageHandler',
    errorLabel: 'Ship list by owner',
  },
  {
    event: SHIP_UPSERT_REQUEST_EVENT,
    handlerKey: 'shipUpsertMessageHandler',
    errorLabel: 'Ship upsert',
  },
  {
    event: SHIP_TRANSFER_REQUEST_EVENT,
    handlerKey: 'shipTransferMessageHandler',
    errorLabel: 'Ship transfer',
  },
  {
    event: GAME_JOIN_REQUEST_EVENT,
    handlerKey: 'gameJoinMessageHandler',
    errorLabel: 'Game join',
    canonicalOperation: 'game-join',
    handlerOwnsCorrelation: true,
    failureResponseEvent: GAME_JOIN_RESPONSE_EVENT,
    failureResponse: (payload, kind) =>
      gameJoinFailure(
        payload,
        kind === 'invalid-session' ? 'invalid_session' : 'outcome_unknown',
        kind === 'invalid-session' ? 'Invalid session' : 'Game join outcome is unknown'
      ),
  },
  {
    event: MISSION_UPSERT_REQUEST_EVENT,
    handlerKey: 'missionUpsertMessageHandler',
    errorLabel: 'Mission upsert',
  },
  {
    event: CELESTIAL_BODY_UPSERT_REQUEST_EVENT,
    handlerKey: 'celestialBodyUpsertMessageHandler',
    errorLabel: 'Celestial body upsert',
  },
  {
    event: CELESTIAL_BODY_LIST_REQUEST_EVENT,
    handlerKey: 'celestialBodyListMessageHandler',
    errorLabel: 'Celestial body list',
  },
  {
    event: MISSION_LIST_REQUEST_EVENT,
    handlerKey: 'missionListMessageHandler',
    errorLabel: 'Mission list',
    strictCorrelationIdEcho: true,
    strictRequestIdentityEcho: true,
  },
  {
    event: ITEM_UPSERT_REQUEST_EVENT,
    handlerKey: 'itemUpsertMessageHandler',
    errorLabel: 'Item upsert',
  },
  {
    event: ITEM_LIST_BY_CONTAINER_REQUEST_EVENT,
    handlerKey: 'itemListByContainerMessageHandler',
    errorLabel: 'Item list by container',
  },
  {
    event: ITEM_LIST_BY_LOCATION_REQUEST_EVENT,
    handlerKey: 'itemListByLocationMessageHandler',
    errorLabel: 'Item list by location',
  },
  {
    event: ITEM_REMOVE_REQUEST_EVENT,
    handlerKey: 'itemRemoveMessageHandler',
    errorLabel: 'Item remove',
  },
  {
    event: LAUNCH_ITEM_REQUEST_EVENT,
    handlerKey: 'launchItemMessageHandler',
    errorLabel: 'Launch item',
  },
  {
    event: TRACTOR_BEAM_ACTIVATE_REQUEST_EVENT,
    handlerKey: 'tractorBeamActivateMessageHandler',
    errorLabel: 'Tractor beam activate',
  },
  {
    event: MARKET_LIST_REQUEST_EVENT,
    handlerKey: 'marketListMessageHandler',
    errorLabel: 'Market list',
  },
  {
    event: MARKET_LIST_BY_LOCATION_REQUEST_EVENT,
    handlerKey: 'marketListByLocationMessageHandler',
    errorLabel: 'Market list by location',
  },
  {
    event: MARKET_QUOTE_REQUEST_EVENT,
    handlerKey: 'marketQuoteMessageHandler',
    errorLabel: 'Market quote',
  },
  {
    event: MARKET_INVENTORY_LIST_REQUEST_EVENT,
    handlerKey: 'marketInventoryListMessageHandler',
    errorLabel: 'Market inventory list',
  },
  {
    event: CREDIT_LEDGER_LIST_REQUEST_EVENT,
    handlerKey: 'creditLedgerListMessageHandler',
    errorLabel: 'Credit ledger list',
    canonicalOperation: 'credit-ledger-list',
    handlerOwnsCorrelation: true,
    failureResponseEvent: CREDIT_LEDGER_LIST_RESPONSE_EVENT,
    failureResponse: creditLedgerFailure,
  },
  {
    event: CONTACT_LIST_REQUEST_EVENT,
    handlerKey: 'contactListMessageHandler',
    errorLabel: 'Contact list',
    canonicalOperation: 'contact-list',
    handlerOwnsCorrelation: true,
    failureResponseEvent: CONTACT_LIST_RESPONSE_EVENT,
    failureResponse: contactListFailure,
  },
  {
    event: MARKET_LEDGER_LIST_REQUEST_EVENT,
    handlerKey: 'marketLedgerListMessageHandler',
    errorLabel: 'Market ledger list',
  },
  {
    event: MARKET_BUY_REQUEST_EVENT,
    handlerKey: 'marketBuyMessageHandler',
    errorLabel: 'Market buy',
  },
  {
    event: MARKET_SELL_REQUEST_EVENT,
    handlerKey: 'marketSellMessageHandler',
    errorLabel: 'Market sell',
  },
  {
    event: MARKET_LISTING_CREATE_REQUEST_EVENT,
    handlerKey: 'marketListingCreateMessageHandler',
    errorLabel: 'Market listing create',
  },
  {
    event: MARKET_OFFER_CREATE_REQUEST_EVENT,
    handlerKey: 'marketOfferCreateMessageHandler',
    errorLabel: 'Market offer create',
  },
  {
    event: MARKET_OFFER_ACCEPT_REQUEST_EVENT,
    handlerKey: 'marketOfferAcceptMessageHandler',
    errorLabel: 'Market offer accept',
  },
  {
    event: ITEM_LIST_BY_OWNER_REQUEST_EVENT,
    handlerKey: 'itemListByOwnerMessageHandler',
    errorLabel: 'Item list by owner',
  },
  {
    event: SHIP_SALVAGE_CLAIM_REQUEST_EVENT,
    handlerKey: 'shipSalvageClaimMessageHandler',
    errorLabel: 'Ship salvage claim',
  },
  {
    event: SHIP_PIRACY_SEIZE_REQUEST_EVENT,
    handlerKey: 'shipPiracySeizeMessageHandler',
    errorLabel: 'Ship piracy seize',
  },
  {
    event: SHIP_LIST_BY_NPC_OWNER_REQUEST_EVENT,
    handlerKey: 'shipListByNpcOwnerMessageHandler',
    errorLabel: 'Ship list by NPC owner',
  },
  {
    event: SOLAR_SYSTEM_LIST_REQUEST_EVENT,
    handlerKey: 'solarSystemListMessageHandler',
    errorLabel: 'Solar system list',
  },
  {
    event: SOLAR_SYSTEM_GET_REQUEST_EVENT,
    handlerKey: 'solarSystemGetMessageHandler',
    errorLabel: 'Solar system get',
  },
  {
    event: NAVIGATION_ROUTE_ESTIMATE_REQUEST_EVENT,
    handlerKey: 'navigationRouteEstimateMessageHandler',
    errorLabel: 'Navigation route estimate',
    canonicalOperation: 'navigation-route-estimate',
    handlerOwnsCorrelation: true,
    failureResponseEvent: NAVIGATION_ROUTE_ESTIMATE_RESPONSE_EVENT,
    failureResponse: navigationEstimateSocketFailure,
    internalErrorMessage: 'Navigation route estimate could not be evaluated',
  },
  {
    event: NAVIGATION_ROUTE_EDGE_BATCH_REQUEST_EVENT,
    handlerKey: 'navigationRouteEdgeBatchMessageHandler',
    errorLabel: 'Navigation route edge batch',
    canonicalOperation: 'navigation-route-edge-batch',
    handlerOwnsCorrelation: true,
    failureResponseEvent: NAVIGATION_ROUTE_EDGE_BATCH_RESPONSE_EVENT,
    failureResponse: navigationRouteEdgeBatchSocketFailure,
    internalErrorMessage: 'Navigation route edge batch could not be evaluated',
  },
  {
    event: STAR_LIST_REQUEST_EVENT,
    handlerKey: 'starListMessageHandler',
    errorLabel: 'Star list',
  },
  {
    event: STAR_GET_REQUEST_EVENT,
    handlerKey: 'starGetMessageHandler',
    errorLabel: 'Star get',
  },
];

/**
 * Register all configured socket event handlers that are present in handlersByKey.
 * @param {import('socket.io').Socket} socket
 * @param {Record<string, { handle: Function }>} handlersByKey
 */
function registerSocketHandlers(socket, handlersByKey, context) {
  for (const entry of SOCKET_HANDLER_REGISTRY) {
    const handler = handlersByKey[entry.handlerKey];
    if (!handler || typeof handler.handle !== 'function') {
      continue;
    }

    socket.on(entry.event, async (payload) => {
      const correlationMetadata = resolveCorrelationMetadata(entry, payload);
      const scopedSocket = createScopedSocket(entry, socket, correlationMetadata, payload);

      try {
        if (
          entry.authResponse &&
          (typeof payload?.correlationId !== 'string' ||
            !AUTH_CORRELATION.test(payload.correlationId))
        ) {
          socketLogger.error(`[socket] ${entry.errorLabel} rejected uncorrelatable request`);
          return;
        }
        if (entry.event === GAME_JOIN_REQUEST_EVENT && !validJoinCorrelation(payload)) {
          socketLogger.error('[socket] Game join rejected uncorrelatable request');
          return;
        }
        // Session guard: enforced centrally for all handlers except those that explicitly opt out.
        if (entry.requiresSession !== false) {
          if (!(await context.hasValidSessionAsync(payload))) {
            const response = { message: INVALID_SESSION_MESSAGE };
            scopedSocket.emit(INVALID_SESSION_EVENT, response);
            if (entry.failureResponse) {
              scopedSocket.emit(
                entry.failureResponseEvent,
                entry.failureResponse(payload, 'invalid-session', INVALID_SESSION_MESSAGE)
              );
            }
            return;
          }
        }

        await handler.handle(scopedSocket, payload);
      } catch (error) {
        socketLogger.error(`[socket] ${entry.errorLabel} handler error: ${error.message}`);
        if (entry.authResponse) {
          scopedSocket.emit(RESPONSE_CHANNEL_BY_OPERATION[entry.event], {
            success: false,
            message: 'Authentication outcome is unknown',
            reason: 'outcome_unknown',
          });
          return;
        }
        if (entry.failureResponse) {
          scopedSocket.emit(
            entry.failureResponseEvent,
            entry.failureResponse(
              payload,
              'internal-error',
              entry.internalErrorMessage || 'Credit ledger could not be retrieved'
            )
          );
        }
      }
    });
  }
}

module.exports = {
  SOCKET_HANDLER_REGISTRY,
  emitLogLevel,
  registerSocketHandlers,
};
