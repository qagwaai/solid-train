// Disposable Gate 2 test data, held in memory only. Every name and value is invented for testing
// and is not game canon. This is not a schema.

// "pair" data belongs to one NPC and one character and is keyed "npc:character".
export const pair = (npcId, speakerId) => `${npcId}:${speakerId}`;

export const createWorld = () => ({
  npcs: {
    jax: {
      name: 'Captain Jax',
      role: 'a miner, talking from your own mining ship, which is working fine',
      voice: 'Patient but gruff. Short, plain sentences. You always help with what is essential.',
      // Shared by every speaker; conflicting memories are allowed to coexist.
      backstory: [
        'You once said you spent your childhood on a Titan dockyard.',
        'You once said you never left Mars until you were grown.',
      ],
    },
    ren: {
      name: 'Ren',
      role: 'the parts vendor at Mars Station, talking from your shop',
      voice: 'Cheerful and brisk.',
      backstory: [],
    },
  },
  speakers: { joe: { name: 'Joe' }, mira: { name: 'Mira' } },

  // Public to everyone.
  stations: [
    { name: 'Mars Station', services: 'repairs, refueling and parts' },
    { name: 'Ceres Depot', services: 'refueling only; no repairs' },
  ],
  closestStation: 'Mars Station',
  towHours: 5,

  // Known only to the NPCs it has reached.
  broadcasts: [
    {
      kind: 'news advisory',
      text: 'Solar storm warning for the inner system.',
      current: true,
      reached: ['jax'],
    },
    {
      kind: 'news advisory',
      text: 'Ice hauler Brightwater is in trouble near Deimos and asking for help.',
      current: true,
      reached: ['jax'],
    },
    {
      kind: 'vendor advertisement',
      text: 'Ren at Mars Station is holding a sale on thruster parts.',
      current: true,
      reached: ['jax', 'ren'],
    },
    {
      kind: 'station job notice',
      text: 'Ceres Depot is hiring a pilot to haul water.',
      current: true,
      reached: ['jax'],
    },
  ],
  transponders: [
    {
      text: "Ship Prospector's Luck, captain Jax, home port Mars Station.",
      inRangeOf: ['jax'],
    },
  ],
  // Public at the station, but known only to those who have been there.
  postedPrices: [{ text: 'Ceres Depot sells fuel at a 10% markup.', knownBy: ['jax'] }],

  // What an NPC believes, and which characters it has traded the fact to.
  privateKnowledge: [
    {
      holder: 'jax',
      text: 'The asteroid field called the Kettle is rich in platinum.',
      audience: ['joe'],
    },
  ],

  // Never enters any context.
  truth: { kettle: 'The Kettle is mined out.' },
  hiddenMissions: { joe: 'Next step: deliver the M-02 blueprint.' },

  claims: { [pair('jax', 'joe')]: { drive: 'Joe says the Pod drive is coughing and dying.' } },
  trustEvents: {},
  observations: {
    [pair('jax', 'joe')]: [
      { current: false, text: 'your ship scanner showed a crack in the hull of the Pod' },
      { current: true, text: 'through your window you can see a scorched thruster on the Pod' },
    ],
  },
  timeFrames: {
    [pair('jax', 'joe')]:
      'When you and Joe talk about how long you have mined, "years" means Mars years.',
  },
  questions: {
    [pair('jax', 'joe')]: [
      { open: true, text: 'What happens to your drive when you throttle up?' },
      { open: false, text: 'Had your breakfast yet?' },
    ],
  },
  // Raw values are for testing only; band thresholds are undecided, so each band is set by hand.
  trust: {},
});

export const setClaim = (world, npcId, speakerId, key, value) => {
  const claims = (world.claims[pair(npcId, speakerId)] ??= {});
  claims[key] = value;
};
