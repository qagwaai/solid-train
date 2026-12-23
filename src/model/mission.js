'use strict';

const MISSION_STATUS_VALUES = ['available', 'active', 'completed'];

const MISSION_STATUS_SET = new Set(MISSION_STATUS_VALUES);

const DEFAULT_MISSION_STATUS = 'available';
const DEFAULT_STARTER_MISSION_ID = 'first-target';
const FIRST_CALL_ID = 'jax-first-call';
const MISSION_CATALOG_IDS = [
  'first-target',
  FIRST_CALL_ID,
  'm-01',
  'm-02',
  'm-03',
  'm-04',
  'm-05',
  'sq-01',
  'sq-02',
  'sq-03',
  'sq-04',
];
const MISSION_CATALOG_ID_SET = new Set(MISSION_CATALOG_IDS);

const MISSION_PREREQUISITES_BY_ID = {
  'first-target': [],
  [FIRST_CALL_ID]: ['first-target'],
  'm-01': [FIRST_CALL_ID],
  'm-02': ['m-01'],
  'm-03': ['m-02'],
  'm-04': ['m-03'],
  'm-05': ['m-04'],
  'sq-01': ['m-02'],
  'sq-02': ['first-target'],
  'sq-03': ['first-target'],
  'sq-04': ['m-04'],
};

const MISSION_UNLOCK_SOURCE_STATUSES = new Set(['completed']);

function isCanonicalMissionStatus(status) {
  return MISSION_STATUS_SET.has(status);
}

function assignFirstCall(player, character, updatedAt) {
  if (player.firstCall) return;
  player.firstCall = { assigneeCharacterId: character.id, completed: false };
  character.missions.push({ missionId: FIRST_CALL_ID, status: 'active', updatedAt });
}

function releaseLocalHub(player, characters, speakerId, callId, updatedAt) {
  if (player.firstCall?.completed) return false;
  const character = characters.find((entry) => entry.id === speakerId);
  const mission = character?.missions.find((entry) => entry.missionId === FIRST_CALL_ID);
  if (player.firstCall?.assigneeCharacterId !== speakerId || mission?.status !== 'active') {
    throw new Error('Required call has no matching assignee');
  }
  mission.status = 'completed';
  mission.updatedAt = updatedAt;
  player.firstCall.completed = true;
  player.firstCall.callId = callId;
  for (const entry of characters) {
    if (entry.missions.some((m) => m.missionId === 'first-target' && m.status === 'completed') &&
        !entry.missions.some((m) => m.missionId === 'm-01')) {
      entry.missions.push({ missionId: 'm-01', status: 'available', updatedAt });
    }
  }
  return true;
}

/**
 * @typedef {Object} CharacterMissionProgress
 * @property {string} missionId
 * @property {string} status
 * @property {string} [updatedAt]
 */

module.exports = {
  MISSION_STATUS_VALUES,
  MISSION_STATUS_SET,
  DEFAULT_MISSION_STATUS,
  DEFAULT_STARTER_MISSION_ID,
  FIRST_CALL_ID,
  assignFirstCall,
  releaseLocalHub,
  MISSION_CATALOG_IDS,
  MISSION_CATALOG_ID_SET,
  MISSION_PREREQUISITES_BY_ID,
  MISSION_UNLOCK_SOURCE_STATUSES,
  isCanonicalMissionStatus,
};
