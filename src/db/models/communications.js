'use strict';

function createCommunicationModels(mongoose) {
  const id = { type: String, required: true, maxlength: 200 };
  const key = { type: String, required: true };
  const options = { versionKey: false, autoCreate: false, autoIndex: false };
  const broadcast = new mongoose.Schema({
    npcId: id, captainName: id, shipName: id, homePort: id, destination: id,
  }, { _id: false });
  const contact = new mongoose.Schema({
    _id: key, playerId: id, npcId: id, encounterId: id, lastKnownName: id,
    broadcast: { type: broadcast, required: true }, saved: { type: Boolean, default: false },
  }, options);
  contact.index({ playerId: 1, saved: 1 });

  const actor = { playerId: id, characterId: id, npcId: id, callId: id };
  const turn = new mongoose.Schema({
    revision: { type: Number, required: true },
    at: { type: Date, required: true },
    mode: { type: String, enum: ['authored-only', 'ai-assisted'], required: true },
    topic: { type: String, enum: ['opening', 'repairs', 'tow', 'goodbye'], required: true },
    speakerText: { type: String, maxlength: 480 },
    captainText: { type: String, maxlength: 500, required: true },
  }, { _id: false });
  const history = new mongoose.Schema({
    _id: key, ...actor, turn: { type: turn, required: true },
  }, options);
  history.index({ playerId: 1, characterId: 1, npcId: 1, 'turn.at': -1, 'turn.revision': -1 });

  const call = new mongoose.Schema({
    _id: key, ...actor, shipId: id, speakerName: id, captainName: id,
    state: { type: String, required: true, enum: [
      'connecting', 'answered', 'pending', 'cancelled', 'hung-up', 'disconnected', 'refused',
    ] },
    revision: { type: Number, required: true, min: 0 },
    startedAt: { type: Date, required: true }, answeredAt: Date,
    lastSeen: { type: Number, required: true }, due: Number, unrecorded: Boolean,
    distanceKm: Number, oneWaySeconds: Number, notice: String,
    locale: { type: String, enum: ['en', 'it'], required: true },
    pending: {
      topic: String, question: { type: String, maxlength: 480 }, variant: String,
    },
    latest: turn,
  }, options);
  call.index({ playerId: 1, startedAt: -1, _id: -1 });
  return {
    FleetContact: mongoose.model('FleetContact', contact),
    NpcCall: mongoose.model('NpcCall', call),
    NpcTurn: mongoose.model('NpcTurn', history),
  };
}

module.exports = { createCommunicationModels };
