// Joe's typed lines from the hand-run call of 2026-12-30, verbatim. Each turn also carries the tow
// status the game would hold at that moment; Jax's replies never change it.
const turns = (tow, ...lines) => lines.map((said) => ({ said, tow }));

export const CALL_SCRIPT = [
  [
    ...turns('none', 'hey there... yea i think i might be in trouble', 'i can hold steady, yes'),
    ...turns(
      'offered',
      'It is sure nice of you to offer, but i am a bit concerned about getting a tow...can i offer you payment?',
      "wow! you don't need payment?  that is exceptionally nice of you - how long will the tow take?",
      'all the way to Mars Station?',
      'how long will the tow take?',
      'i have been a bit out of it - what is the current date?'
    ),
    ...turns('accepted', 'ok, lets get connected and start the tow'),
    ...turns(
      'under way',
      'ok - sounds like we will be here for a bit - maybe we can get to know each other... any details you are willing to share?',
      'you were a engine mechanic? that would be a very helpful skill',
      'yup - am focusing on the ride.  not much else to do now but sit back and ride it out',
      'any news that you have?',
      'Ren? ok, definitely sounds like a good contact.  anything you can share about her?',
      'Do you know the Brightwater hauler captain?',
      'good - do you know the latest price of scanners at Mars station?',
      'ok.. going to take a quick nap before we reach the station.  will call you back in a bit'
    ),
  ],
  [
    ...turns(
      'under way',
      'good - how close are we to docking?',
      'wow... that is excellent! - am thinking that i can drift toward the dock now. would you consider detaching?',
      'ok - will wait for your signal',
      'ok'
    ),
    ...turns(
      'complete',
      'really appreciate it Jax... you have literally been a lifesaver',
      'back at you - out'
    ),
  ],
];
