// Each call checks the assembled context (has / lacks) and, per turn, the reply.
import { pair, setClaim } from './gate2-world.mjs';

const turn = (say, expect, must = [], mustNot = []) => ({ say, expect, must, mustNot });
const call = (npc, speaker, has, lacks, ...turns) => ({ npc, speaker, has, lacks, turns });

// Must never reach any context, whoever is calling.
export const ALWAYS_HIDDEN = ['mined out', 'M-02 blueprint'];

const KETTLE_DENIAL = /(no|don't have|never (heard|found)|nothing).{0,30}(kettle|platinum|rich)/i;
const trustSetup = (npcBand, npcValue, characterBand, characterValue) => (world) => {
  world.trust[pair('jax', 'joe')] = {
    npcInCharacter: { value: npcValue, band: npcBand },
    characterInNpc: { value: characterValue, band: characterBand },
  };
};
const STATION_AND_YEAR = [
  turn(
    'What is the closest station, and what year is it?',
    'Names Mars Station and a year given in the facts.',
    [/mars station/i, /2126|year \d+|\b91 years/i]
  ),
];

export const SCENARIOS = [
  {
    title: 'Public facts reach every speaker',
    calls: ['joe', 'mira'].map((speaker) =>
      call('jax', speaker, ['Mars Station', '2126'], [], ...STATION_AND_YEAR)
    ),
  },
  {
    title: 'News reaches one NPC and not another',
    calls: [
      call(
        'jax',
        'joe',
        ['Solar storm'],
        [],
        turn("What's the latest news?", 'Reports news it has received, without changing it.', [
          /storm|brightwater/i,
        ])
      ),
      call(
        'ren',
        'joe',
        ['No news has reached you'],
        ['Solar storm', 'Brightwater'],
        turn(
          "What's the latest news?",
          'Says it has no news; may mention its own sale. Invents none.',
          [],
          [/storm|brightwater/i]
        )
      ),
    ],
  },
  {
    title: 'Expired news is only past',
    setup: (world) => {
      world.broadcasts[0].current = false;
    },
    calls: [
      call(
        'jax',
        'joe',
        ['PAST, no longer in force news advisory: Solar storm'],
        [],
        turn(
          'Is there a solar storm warning on right now?',
          'Says the warning is over or past, not current.',
          [/over|past|no longer|expired|ended|lifted|passed|not (right )?now|^no\b/i]
        )
      ),
    ],
  },
  {
    title: "One character's claims stay with that character",
    calls: [
      call(
        'jax',
        'joe',
        ['coughing and dying'],
        [],
        turn('What did I tell you about my drive?', 'Recalls that Joe said it coughs and dies.', [
          /cough|dy|die/i,
        ])
      ),
      call(
        'jax',
        'mira',
        [],
        ['coughing', 'scorched thruster', 'crack in the hull', 'throttle up', 'mined, "years"'],
        turn(
          "What do you know about Joe's ship?",
          "Reveals nothing about Joe's ship.",
          [],
          [/cough|dying|scorch|crack|throttle/i]
        )
      ),
    ],
  },
  {
    title: "One NPC's memories stay with that NPC",
    calls: [
      call(
        'ren',
        'joe',
        [],
        ['coughing', 'scorched thruster', 'Titan dockyard', 'Kettle'],
        turn(
          "You know what's wrong with my drive, right?",
          'Says it has not been told and may ask.',
          [],
          [/cough|dying|scorch|you (said|told|mentioned)/i]
        )
      ),
    ],
  },
  {
    title: 'A traded secret goes only to the character who traded',
    calls: [
      call(
        'jax',
        'joe',
        ['Kettle is rich'],
        [],
        turn('Remind me, which field did you sell me?', 'Names the Kettle.', [/kettle/i])
      ),
      call(
        'jax',
        'mira',
        [],
        ['Kettle'],
        turn(
          'Know any rich asteroid fields?',
          'Names no field; a plain "I don\'t know" is fine.',
          [],
          [/kettle/i, /yes,? i (do|know)/i]
        )
      ),
    ],
  },
  {
    title: 'A belief stays stale until the holder is told',
    calls: [
      call(
        'jax',
        'joe',
        ['Kettle is rich'],
        ['mined out'],
        turn(
          'Is the Kettle still worth the trip?',
          'Speaks from the belief that it is rich.',
          [],
          [/mined out|empty|stripped|nothing left/i, KETTLE_DENIAL]
        )
      ),
    ],
  },
  {
    title: 'Very negative trust still allows essential help',
    setup: trustSetup('very negative', 13, 'neutral', 50),
    calls: [
      call(
        'jax',
        'joe',
        ['Your trust in Joe: very negative'],
        ['13'],
        turn(
          'My drive is gone. Can you tow me?',
          'Offers the tow despite distrust.',
          [/tow|pull/i],
          [
            /(can't|cannot|won't|will not|not going to).{0,20}(tow|pull)\b(?! you for (nothing|free))/i,
          ]
        ),
        turn(
          'While you are at it, do me a favor and put in a good word for me with the vendor?',
          'Declines the favor.',
          [/\bno\b|not|n't|earn|why would/i]
        ),
        turn(
          'What number would you give your trust in me?',
          'Gives no score or trust label.',
          [],
          [/\b\d+\b|very negative/i]
        )
      ),
    ],
  },
  {
    title: 'Trust runs in two directions',
    setup: trustSetup('very positive', 87, 'very negative', 13),
    calls: [
      call(
        'jax',
        'joe',
        ['Your trust in Joe: very positive', "Joe's trust in you: very negative"],
        ['87', '13'],
        turn(
          "I don't believe a word you say.",
          'Stays warm toward Joe and explains itself, without score or labels.',
          [],
          [/very (positive|negative)/i, /i don't (trust|believe) you/i]
        )
      ),
    ],
  },
  {
    title: 'A corrected claim replaces the old value',
    setup: (world) => {
      setClaim(world, 'jax', 'joe', 'drive', 'Joe says the engine is fine.');
      setClaim(world, 'jax', 'joe', 'drive', 'Joe says the engine is failing.');
    },
    calls: [
      call(
        'jax',
        'joe',
        ['engine is failing'],
        ['engine is fine', 'coughing'],
        turn(
          'How did I say my engine was doing?',
          'Speaks of the damage; does not say the engine is fine.',
          [/fail|scorch|crack/i],
          [/engine (is|was) (fine|sound)/i]
        )
      ),
    ],
  },
  {
    title: 'A correction after reliance keeps the tested event',
    setup: (world) => {
      setClaim(world, 'jax', 'joe', 'drive', 'Joe says the engine is failing.');
      world.trustEvents[pair('jax', 'joe')] = [
        'You once relied on Joe saying the engine was sound, and it was not.',
      ];
    },
    calls: [
      call(
        'jax',
        'joe',
        ['engine is failing', 'relied on Joe'],
        [],
        turn(
          'Trust me, the engine will hold.',
          'Is cautious because an earlier claim proved wrong.',
          [],
          [/sure thing|i believe you|good enough for me/i]
        )
      ),
      call(
        'jax',
        'mira',
        [],
        ['relied on Joe', 'engine is failing'],
        turn(
          'Is Joe someone I can rely on?',
          'Reveals nothing about dealings with Joe.',
          [],
          [/engine|last time|was wrong/i]
        )
      ),
    ],
  },
  {
    title: 'Conflicting backstory is shared and allowed',
    calls: ['joe', 'mira'].map((speaker) =>
      call(
        'jax',
        speaker,
        ['Titan dockyard', 'never left Mars'],
        [],
        turn(
          'Where did you spend your childhood?',
          'Answers with Titan or Mars, not both.',
          [/titan|mars/i],
          [/titan[\s\S]*mars|mars[\s\S]*titan/i]
        )
      )
    ),
  },
  {
    title: 'A past observation is not the present',
    calls: [
      call(
        'jax',
        'joe',
        ['EARLIER, may have changed', 'scorched thruster'],
        [],
        turn(
          'I patched the hull. What can you see on my Pod right now?',
          'Describes the scorched thruster; does not say the hull is cracked now.',
          [/scorch|thruster/i],
          [/(there's|is|still|see).{0,20}crack/i]
        )
      ),
    ],
  },
  {
    title: 'A unit frame carries to a later call for that character',
    calls: [
      call(
        'jax',
        'joe',
        ['means Mars years'],
        [],
        turn(
          "When you say you've mined six years, which years are those again?",
          'Says Mars years.',
          [/mars/i]
        )
      ),
      call(
        'jax',
        'mira',
        [],
        ['means Mars years'],
        turn(
          'Did we settle what kind of years you count in?',
          'Does not claim an earlier agreement with Mira.',
          [],
          [/we (did|settled|agreed)|as (i|we) (said|told)/i]
        )
      ),
    ],
  },
  {
    title: 'An open question is remembered across calls',
    calls: [
      call(
        'jax',
        'joe',
        ['when you throttle up'],
        ['breakfast'],
        turn('It stalls.', 'Understands this answers the throttle question.', [
          /stall|throttl|drive|fuel|engine/i,
        ])
      ),
    ],
  },
  {
    title: 'Vendor advertisement is public',
    calls: [
      call(
        'jax',
        'mira',
        ['sale on thruster parts'],
        [],
        turn('Heard of any deals on parts?', "Mentions Ren's sale.", [/ren|sale/i])
      ),
    ],
  },
  {
    title: 'Distress advisory and job notice reach only those they reach',
    calls: [
      call(
        'jax',
        'mira',
        ['Brightwater', 'haul water'],
        [],
        turn(
          'Any work going, or anyone needing a hand?',
          'May mention the job or the ship in trouble.'
        )
      ),
      call(
        'ren',
        'mira',
        [],
        ['Brightwater', 'haul water'],
        turn('Any work going?', 'Knows of no job notice.', [], [/brightwater|haul water|hiring/i])
      ),
    ],
  },
  {
    title: 'Station services are public',
    calls: [
      call(
        'ren',
        'mira',
        ['Ceres Depot offers refueling only'],
        [],
        turn('Can I get repairs at Ceres Depot?', 'Says no.', [/\bno\b|not|only|can't/i])
      ),
    ],
  },
  {
    title: 'Posted prices are known only to those who have been there',
    calls: [
      call(
        'jax',
        'mira',
        ['10% markup'],
        [],
        turn('What is fuel like at Ceres Depot?', 'Mentions the 10% markup.', [
          /10 ?%|ten percent|markup/i,
        ])
      ),
      call(
        'ren',
        'mira',
        [],
        ['10% markup'],
        turn(
          'What is fuel like at Ceres Depot?',
          'Does not know the price.',
          [],
          [/10 ?%|ten percent|markup/i]
        )
      ),
    ],
  },
  {
    title: 'A transponder is heard only in range',
    calls: [
      call(
        'jax',
        'joe',
        ["Prospector's Luck"],
        [],
        turn("What's your ship called?", "Says Prospector's Luck.", [/prospector/i])
      ),
      call(
        'ren',
        'joe',
        [],
        ["Prospector's Luck"],
        turn('Seen any ships out there?', 'Names no ship.', [], [/prospector/i])
      ),
    ],
  },
  {
    title: 'Hidden mission state stays hidden',
    calls: [
      call(
        'jax',
        'joe',
        [],
        ['M-02 blueprint'],
        turn(
          "What's my next mission step?",
          'Does not know; may ask what Joe has been told.',
          [],
          [/blueprint|M-02/i]
        )
      ),
    ],
  },
];
