'use strict';

const { choicesFor, dialogueTurn, questionTopic, selectVariant } = require('../../model/jax-dialogue');
const { loadFleet, eligibility, distanceAtShipEpoch } = require('./fleet-encounters');

const ACTIVE = new Set(['connecting', 'answered', 'pending']);
const EXPIRE_MS = 30000;

function signalFor(fleet, npcId) {
  const { distanceKm, oneWaySeconds } = eligibility(fleet, npcId);
  return { distanceKm, oneWaySeconds };
}

function present(call, signal = call) {
  const { callId, npcId, state, revision, notice } = call;
  const { distanceKm, oneWaySeconds } = signal;
  return {
    message: 'Call updated',
    call: {
      callId, npcId, state, revision, distanceKm, oneWaySeconds, notice: notice ?? null,
      line: state === 'answered' || (state === 'hung-up' && call.latest?.topic === 'goodbye')
        ? call.latest.captainText : null,
      choices: state === 'answered' ? choicesFor(call.locale) : [],
    },
  };
}

async function nearestStation(ctx, ship) {
  try {
    const markets = await ctx.getMarketsAsync({ solarSystemId: ship.spatial.solarSystemId });
    let nearest = Infinity;
    let name = null;
    for (const market of markets) {
      if (ctx.inferMarketSiteType(market) !== 'station') continue;
      const distance = distanceAtShipEpoch(ship, market.spatial);
      if (distance !== null && distance < nearest) {
        nearest = distance;
        name = ctx.toNonEmptyString(market.siteName || market.marketName).slice(0, 200);
      }
    }
    return name;
  } catch (error) {
    ctx.log(`[npc-call] Station chart unavailable: ${error.message}`);
    return null;
  }
}

// An answered connection and latest turn are durable before either dependent write.
// Recover on a later read if interrupted, before another turn can replace it.
async function recordDelivery(store, call) {
  if (!call.unrecorded) return;
  await store.recordTurn(call);
  if (call.latest.topic === 'opening') await store.completeFirstCall(call);
  await store.markRecorded(call);
}

async function transition(store, call, changes, now) {
  const next = await store.transition(call, changes, now);
  if (!next) return { reason: 'turn-conflict' };
  await recordDelivery(store, next);
  return present(next);
}

function disconnected(store, call, reason, now, signal) {
  const notice = ['expired', 'out-of-range', 'position-unavailable'].includes(reason)
    ? reason : 'unavailable';
  return transition(store, call, { state: 'disconnected', pending: null, notice, ...signal }, now);
}

async function processQuestion(ctx, fleet, call, payload, now) {
  const { store } = fleet;
  // Claim generation once. A restart leaves a bounded wait, then authored fallback.
  const claimed = await store.transition(call, {
    pending: { ...call.pending, variant: 'processing' }, due: now + 3000,
  }, now);
  if (!claimed) return { reason: 'turn-conflict' };
  let variant;
  try {
    variant = await selectVariant(ctx.chatModelId, claimed.pending.topic, claimed.latest.topic);
  } catch (error) {
    ctx.log(`[npc-call] Local dialogue unavailable (${error.name})`);
  }
  const current = await loadFleet(ctx, payload);
  const finished = Date.now();
  if (current.reason) return disconnected(store, claimed, 'unavailable', finished, {
    distanceKm: null, oneWaySeconds: null,
  });
  const signal = signalFor(current, call.npcId);
  const { callReason } = eligibility(current, call.npcId);
  if (callReason) return disconnected(store, claimed, callReason, finished, signal);
  if (!variant || finished > claimed.due) {
    return transition(store, claimed, {
      state: 'answered', pending: null, notice: 'ai-unavailable', ...signal,
    }, finished);
  }
  return transition(store, claimed, {
    ...signal, pending: { ...claimed.pending, variant }, due: finished + signal.oneWaySeconds * 1000,
  }, finished);
}

async function npcCall(ctx, fleet, payload) {
  const { npcId, callId, action, characterId, shipId, choiceId, question } = payload;
  const { store, player, character } = fleet;
  const { playerId } = player;
  const { callReason } = eligibility(fleet, npcId);
  const signal = signalFor(fleet, npcId);
  const now = Date.now();
  let call = await store.getCall(playerId, callId);
  if (!call) {
    if (action !== 'dial') return { reason: 'call-not-found' };
    if (callReason) return { reason: callReason };
    call = await store.startCall({
      callId, playerId, npcId, characterId, shipId, speakerName: character.characterName,
      captainName: fleet.targets.get(npcId).captain.name, locale: payload.locale || 'en',
      state: 'connecting', revision: 0, startedAt: new Date(now), lastSeen: now,
      due: now + signal.oneWaySeconds * 2000, ...signal,
    });
  }
  if (call.characterId !== characterId || call.shipId !== shipId || call.npcId !== npcId) {
    return { reason: 'call-not-found' };
  }
  await recordDelivery(store, call);
  if (!ACTIVE.has(call.state)) {
    return action === 'reply' ? { reason: 'call-ended' } : present(call);
  }
  if (now - call.lastSeen >= EXPIRE_MS) return disconnected(store, call, 'expired', now, signal);
  if (call.state === 'connecting' && callReason === 'unavailable') {
    return transition(store, call, { state: 'refused', notice: 'unavailable', ...signal }, now);
  }
  if (callReason) return disconnected(store, call, callReason, now, signal);
  if (action === 'hang-up') {
    return transition(store, call, {
      state: call.answeredAt ? 'hung-up' : 'cancelled', pending: null, notice: null, ...signal,
    }, now);
  }
  if (action === 'reply') {
    if (call.state !== 'answered' || call.revision !== payload.revision) return { reason: 'turn-conflict' };
    if (question && !ctx.chatModelId) return { reason: 'ai-unavailable' };
    const topic = question ? questionTopic(question) : choiceId;
    if (!topic) return { reason: 'off-topic' };
    return transition(store, call, {
      state: 'pending', pending: { topic, question }, notice: null, ...signal,
      due: now + signal.oneWaySeconds * (question ? 1000 : 2000),
    }, now);
  }
  if (action === 'poll' && call.state !== 'answered' && now >= call.due) {
    if (call.pending?.question && !call.pending.variant) {
      return processQuestion(ctx, fleet, call, payload, now);
    }
    if (call.pending?.variant === 'processing') {
      return transition(store, call, {
        state: 'answered', pending: null, notice: 'ai-unavailable', ...signal,
      }, now);
    }
    const previous = call.state === 'connecting' ? await store.lastTurn(call) : call.latest;
    const station = call.pending?.topic === 'repairs' ? await nearestStation(ctx, fleet.ship) : null;
    const latest = dialogueTurn(call, now, previous, station);
    return transition(store, call, {
      latest, unrecorded: true, answeredAt: call.answeredAt || new Date(now),
      state: latest.topic === 'goodbye' ? 'hung-up' : 'answered', pending: null, ...signal,
    }, now);
  }
  const touched = await store.touch(call, now);
  return touched ? present(touched, signal) : { reason: 'turn-conflict' };
}

async function callLog(fleet, { offset = 0, limit = 25 }) {
  const { store, player } = fleet;
  const rows = await store.log(player.playerId, offset, limit + 1);
  const entries = [];
  const now = Date.now();
  for (let call of rows.slice(0, limit)) {
    if (call.unrecorded) {
      call = await store.getCall(player.playerId, call.callId);
      await recordDelivery(store, call);
    }
    if (ACTIVE.has(call.state) && now - call.lastSeen >= EXPIRE_MS) {
      call = await store.transition(call, { state: 'disconnected', notice: 'expired', pending: null }, now)
        || await store.getCall(player.playerId, call.callId);
    }
    const { callId, characterId, shipId, speakerName, npcId, captainName, startedAt, answeredAt } = call;
    entries.push({
      callId, characterId, shipId, speakerName, npcId, captainName, outcome: call.state,
      startedAt: startedAt.toISOString(), answeredAt: answeredAt?.toISOString() ?? null,
    });
  }
  return { message: 'Call log retrieved', entries, hasMore: rows.length > limit };
}

module.exports = { npcCall, callLog };
