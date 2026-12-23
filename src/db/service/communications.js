'use strict';

const { releaseLocalHub } = require('../../model/mission');

function createCommunicationStore({ Player, NpcBust, FleetContact, NpcCall, NpcTurn }) {
  return {
    async captains() {
      return NpcBust.find({ captain: { $exists: true } }, { npcId: 1, captain: 1 }).lean();
    },
    async contacts(playerId) {
      return FleetContact.find({ playerId }).lean();
    },
    async identify(playerId, encounterId, broadcast) {
      const { npcId, captainName } = broadcast;
      return FleetContact.findOneAndUpdate(
        { _id: JSON.stringify([playerId, npcId]) },
        { $set: { playerId, npcId, encounterId, lastKnownName: captainName, broadcast } },
        { upsert: true, returnDocument: 'after', runValidators: true }
      ).lean();
    },
    async saveContact(playerId, encounterId, npcId) {
      return FleetContact.findOneAndUpdate(
        { _id: JSON.stringify([playerId, npcId]), encounterId },
        { $set: { saved: true } }, { returnDocument: 'after' }
      ).lean();
    },
    async getCall(playerId, callId) {
      return NpcCall.findById(JSON.stringify([playerId, callId])).lean();
    },
    async startCall(call) {
      return NpcCall.findOneAndUpdate(
        { _id: JSON.stringify([call.playerId, call.callId]) },
        { $setOnInsert: call }, { upsert: true, returnDocument: 'after', runValidators: true }
      ).lean();
    },
    async transition(call, changes, now) {
      return NpcCall.findOneAndUpdate(
        { _id: call._id, revision: call.revision,
          ...(changes.notice === 'expired' ? { lastSeen: call.lastSeen } : {}) },
        { $set: changes, $inc: { revision: 1 }, $max: { lastSeen: now } },
        { returnDocument: 'after', runValidators: true }
      ).lean();
    },
    async touch(call, now) {
      return NpcCall.findOneAndUpdate(
        { _id: call._id, revision: call.revision },
        { $max: { lastSeen: now } }, { returnDocument: 'after' }
      ).lean();
    },
    async log(playerId, offset, limit) {
      return NpcCall.find({ playerId }, { latest: 0, pending: 0 })
        .sort({ startedAt: -1, _id: -1 }).skip(offset).limit(limit).lean();
    },
    async markRecorded(call) {
      await NpcCall.updateOne({ _id: call._id, revision: call.revision }, { $set: { unrecorded: false } });
    },
    async recordTurn({ playerId, characterId, npcId, callId, latest }) {
      await NpcTurn.updateOne(
        { _id: JSON.stringify([playerId, callId, latest.revision]) },
        { $setOnInsert: { playerId, characterId, npcId, callId, turn: latest } },
        { upsert: true, runValidators: true }
      );
    },
    async lastTurn({ playerId, characterId, npcId }) {
      const row = await NpcTurn.findOne({ playerId, characterId, npcId })
        .sort({ 'turn.at': -1, 'turn.revision': -1 }).lean();
      return row?.turn;
    },
    async completeFirstCall({ playerId, characterId, callId, answeredAt }) {
      const player = await Player.findOne({ playerId });
      if (!player) throw new Error('Speaker account unavailable');
      if (releaseLocalHub(player, player.characters, characterId, callId, answeredAt.toISOString())) {
        player.increment();
        await player.save();
      }
    },
  };
}

module.exports = { createCommunicationStore };
