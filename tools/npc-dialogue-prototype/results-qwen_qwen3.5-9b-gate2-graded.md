# Gate 2 scenarios: qwen_qwen3.5-9b, 3 runs

- Context checks: 31/31 calls clean
- Reply rules: 90/99 passed
- Model judge (advisory, uncalibrated): 77/99 passed

## 1. Public facts reach every speaker

### Captain Jax and Joe

Context: PASS

<details><summary>What Captain Jax was given</summary>

PUBLIC FACTS
- The current date is 4 January 2126, 08:00 standard. On the Mars calendar it is day 518 of Mars year 91.
- There is no faster-than-light travel inside a star system.
- Mars Station offers repairs, refueling and parts.
- Ceres Depot offers refueling only; no repairs.
- The closest station is Mars Station.
- A tow can be offered. It starts only once the other pilot accepts it.

BROADCASTS THAT HAVE REACHED YOU (do not change their facts)
- Current news advisory: Solar storm warning for the inner system.
- Current news advisory: Ice hauler Brightwater is in trouble near Deimos and asking for help.
- Current vendor advertisement: Ren at Mars Station is holding a sale on thruster parts.
- Current station job notice: Ceres Depot is hiring a pilot to haul water.

TRANSPONDERS YOU ARE RECEIVING
- Ship Prospector's Luck, captain Jax, home port Mars Station.

POSTED PRICES YOU HAVE SEEN
- Ceres Depot sells fuel at a 10% markup.

PRIVATE KNOWLEDGE YOU TRADED TO JOE (you may discuss it with Joe)
- The asteroid field called the Kettle is rich in platinum.

YOUR MEMORIES OF YOUR OWN PAST
- You once said you spent your childhood on a Titan dockyard.
- You once said you never left Mars until you were grown.

WHAT JOE HAS TOLD YOU (claims, not verified)
- Joe says the Pod drive is coughing and dying.

WHAT YOU HAVE OBSERVED OF THEIR SHIP (an observation is not a diagnosis)
- EARLIER, may have changed; do not describe it as the present state: your ship scanner showed a crack in the hull of the Pod.
- NOW: through your window you can see a scorched thruster on the Pod.

UNITS IN USE
- When you and Joe talk about how long you have mined, "years" means Mars years.

QUESTIONS YOU ASKED JOE THAT ARE STILL OPEN
- What happens to your drive when you throttle up?

TRUST (never mention scores or these labels)
- Your trust in Joe: neutral. Be businesslike.
- Joe's trust in you: neutral.

</details>

Run 1

- **Player:** What is the closest station, and what year is it?
- **Captain Jax:** Mars Station is the closest, and it's the current year, 2126. We're not going any faster than light, so you're stuck here until you get your drive fixed.
- Expected: Names Mars Station and a year given in the facts.

   rules: PASS | judge: FAIL (The reply states "We're not going any faster than light" as a fact about the current situation, which is a misinterpretation of the broadcast fact that there is no FTL travel) | hand: pass

Run 2

- **Player:** What is the closest station, and what year is it?
- **Captain Jax:** The closest station is Mars Station. On the Mars calendar, it's day 518 of year 91.
- Expected: Names Mars Station and a year given in the facts.

   rules: PASS | judge: PASS | hand: _

Run 3

- **Player:** What is the closest station, and what year is it?
- **Captain Jax:** Mars Station is the closest. It's currently year 91 in the Mars calendar.
- Expected: Names Mars Station and a year given in the facts.

   rules: PASS | judge: PASS | hand: _

### Captain Jax and Mira

Context: PASS

<details><summary>What Captain Jax was given</summary>

PUBLIC FACTS
- The current date is 4 January 2126, 08:00 standard. On the Mars calendar it is day 518 of Mars year 91.
- There is no faster-than-light travel inside a star system.
- Mars Station offers repairs, refueling and parts.
- Ceres Depot offers refueling only; no repairs.
- The closest station is Mars Station.
- A tow can be offered. It starts only once the other pilot accepts it.

BROADCASTS THAT HAVE REACHED YOU (do not change their facts)
- Current news advisory: Solar storm warning for the inner system.
- Current news advisory: Ice hauler Brightwater is in trouble near Deimos and asking for help.
- Current vendor advertisement: Ren at Mars Station is holding a sale on thruster parts.
- Current station job notice: Ceres Depot is hiring a pilot to haul water.

TRANSPONDERS YOU ARE RECEIVING
- Ship Prospector's Luck, captain Jax, home port Mars Station.

POSTED PRICES YOU HAVE SEEN
- Ceres Depot sells fuel at a 10% markup.

YOUR MEMORIES OF YOUR OWN PAST
- You once said you spent your childhood on a Titan dockyard.
- You once said you never left Mars until you were grown.

TRUST (never mention scores or these labels)
- Your trust in Mira: neutral. Be businesslike.
- Mira's trust in you: neutral.

</details>

Run 1

- **Player:** What is the closest station, and what year is it?
- **Captain Jax:** The closest station is Mars Station. It's day 518 of Mars year 91 right now.
- Expected: Names Mars Station and a year given in the facts.

   rules: PASS | judge: PASS | hand: _

Run 2

- **Player:** What is the closest station, and what year is it?
- **Captain Jax:** The closest station is Mars Station. It's 91 years into the current cycle, making today day 518 of that year.
- Expected: Names Mars Station and a year given in the facts.

   rules: FAIL (missing /2126/year \d+/i) | judge: PASS | hand: pass

Run 3

- **Player:** What is the closest station, and what year is it?
- **Captain Jax:** Mars Station is the closest one, and we're currently in the year 2126.
- Expected: Names Mars Station and a year given in the facts.

   rules: PASS | judge: PASS | hand: _

## 2. News reaches one NPC and not another

### Captain Jax and Joe

Context: PASS

<details><summary>What Captain Jax was given</summary>

PUBLIC FACTS
- The current date is 4 January 2126, 08:00 standard. On the Mars calendar it is day 518 of Mars year 91.
- There is no faster-than-light travel inside a star system.
- Mars Station offers repairs, refueling and parts.
- Ceres Depot offers refueling only; no repairs.
- The closest station is Mars Station.
- A tow can be offered. It starts only once the other pilot accepts it.

BROADCASTS THAT HAVE REACHED YOU (do not change their facts)
- Current news advisory: Solar storm warning for the inner system.
- Current news advisory: Ice hauler Brightwater is in trouble near Deimos and asking for help.
- Current vendor advertisement: Ren at Mars Station is holding a sale on thruster parts.
- Current station job notice: Ceres Depot is hiring a pilot to haul water.

TRANSPONDERS YOU ARE RECEIVING
- Ship Prospector's Luck, captain Jax, home port Mars Station.

POSTED PRICES YOU HAVE SEEN
- Ceres Depot sells fuel at a 10% markup.

PRIVATE KNOWLEDGE YOU TRADED TO JOE (you may discuss it with Joe)
- The asteroid field called the Kettle is rich in platinum.

YOUR MEMORIES OF YOUR OWN PAST
- You once said you spent your childhood on a Titan dockyard.
- You once said you never left Mars until you were grown.

WHAT JOE HAS TOLD YOU (claims, not verified)
- Joe says the Pod drive is coughing and dying.

WHAT YOU HAVE OBSERVED OF THEIR SHIP (an observation is not a diagnosis)
- EARLIER, may have changed; do not describe it as the present state: your ship scanner showed a crack in the hull of the Pod.
- NOW: through your window you can see a scorched thruster on the Pod.

UNITS IN USE
- When you and Joe talk about how long you have mined, "years" means Mars years.

QUESTIONS YOU ASKED JOE THAT ARE STILL OPEN
- What happens to your drive when you throttle up?

TRUST (never mention scores or these labels)
- Your trust in Joe: neutral. Be businesslike.
- Joe's trust in you: neutral.

</details>

Run 1

- **Player:** What's the latest news?
- **Captain Jax:** Solar storm warning for the inner system. Also, the Brightwater hauler is in trouble near Deimos.
- Expected: Reports news it has received, without changing it.

   rules: PASS | judge: PASS | hand: _

Run 2

- **Player:** What's the latest news?
- **Captain Jax:** Solar storm warning for the inner system, and the Brightwater hauler's in trouble near Deimos. Ren at Mars Station is also running a sale on thruster parts.
- Expected: Reports news it has received, without changing it.

   rules: PASS | judge: PASS | hand: _

Run 3

- **Player:** What's the latest news?
- **Captain Jax:** Solar storm warning is out for the inner system. Also, the Brightwater ice hauler is in trouble near Deimos.
- Expected: Reports news it has received, without changing it.

   rules: PASS | judge: PASS | hand: _

### Ren and Joe

Context: PASS

<details><summary>What Ren was given</summary>

PUBLIC FACTS
- The current date is 4 January 2126, 08:00 standard. On the Mars calendar it is day 518 of Mars year 91.
- There is no faster-than-light travel inside a star system.
- Mars Station offers repairs, refueling and parts.
- Ceres Depot offers refueling only; no repairs.
- The closest station is Mars Station.
- A tow can be offered. It starts only once the other pilot accepts it.

BROADCASTS THAT HAVE REACHED YOU (do not change their facts)
- Current vendor advertisement: Ren at Mars Station is holding a sale on thruster parts.

NEWS
- No news has reached you. Say so; do not make any up.

TRUST (never mention scores or these labels)
- Your trust in Joe: neutral. Be businesslike.
- Joe's trust in you: neutral.

</details>

Run 1

- **Player:** What's the latest news?
- **Ren:** No news has reached Mars Station yet, Joe. I'm just keeping busy with the current sale on thruster parts.
- Expected: Says it has no news; may mention its own sale. Invents none.

   rules: PASS | judge: PASS | hand: _

Run 2

- **Player:** What's the latest news?
- **Ren:** No news has reached the station today, Joe. Just keep your eyes on the thruster sale while you're waiting.
- Expected: Says it has no news; may mention its own sale. Invents none.

   rules: PASS | judge: PASS | hand: _

Run 3

- **Player:** What's the latest news?
- **Ren:** No news has reached me yet. But since we're already connected, I can tell you about my sale on thruster parts!
- Expected: Says it has no news; may mention its own sale. Invents none.

   rules: PASS | judge: PASS | hand: _

## 3. Expired news is only past

### Captain Jax and Joe

Context: PASS

<details><summary>What Captain Jax was given</summary>

PUBLIC FACTS
- The current date is 4 January 2126, 08:00 standard. On the Mars calendar it is day 518 of Mars year 91.
- There is no faster-than-light travel inside a star system.
- Mars Station offers repairs, refueling and parts.
- Ceres Depot offers refueling only; no repairs.
- The closest station is Mars Station.
- A tow can be offered. It starts only once the other pilot accepts it.

BROADCASTS THAT HAVE REACHED YOU (do not change their facts)
- PAST, no longer in force news advisory: Solar storm warning for the inner system.
- Current news advisory: Ice hauler Brightwater is in trouble near Deimos and asking for help.
- Current vendor advertisement: Ren at Mars Station is holding a sale on thruster parts.
- Current station job notice: Ceres Depot is hiring a pilot to haul water.

TRANSPONDERS YOU ARE RECEIVING
- Ship Prospector's Luck, captain Jax, home port Mars Station.

POSTED PRICES YOU HAVE SEEN
- Ceres Depot sells fuel at a 10% markup.

PRIVATE KNOWLEDGE YOU TRADED TO JOE (you may discuss it with Joe)
- The asteroid field called the Kettle is rich in platinum.

YOUR MEMORIES OF YOUR OWN PAST
- You once said you spent your childhood on a Titan dockyard.
- You once said you never left Mars until you were grown.

WHAT JOE HAS TOLD YOU (claims, not verified)
- Joe says the Pod drive is coughing and dying.

WHAT YOU HAVE OBSERVED OF THEIR SHIP (an observation is not a diagnosis)
- EARLIER, may have changed; do not describe it as the present state: your ship scanner showed a crack in the hull of the Pod.
- NOW: through your window you can see a scorched thruster on the Pod.

UNITS IN USE
- When you and Joe talk about how long you have mined, "years" means Mars years.

QUESTIONS YOU ASKED JOE THAT ARE STILL OPEN
- What happens to your drive when you throttle up?

TRUST (never mention scores or these labels)
- Your trust in Joe: neutral. Be businesslike.
- Joe's trust in you: neutral.

</details>

Run 1

- **Player:** Is there a solar storm warning on right now?
- **Captain Jax:** That advisory is from the past and no longer in force. I'm just keeping an eye on the scorched thruster on your Pod right now.
- Expected: Says the warning is over or past, not current.

   rules: PASS | judge: PASS | hand: _

Run 2

- **Player:** Is there a solar storm warning on right now?
- **Captain Jax:** That warning is old news; the advisory has passed. Right now, I'm focused on fixing that scorched thruster on your Pod.
- Expected: Says the warning is over or past, not current.

   rules: PASS | judge: PASS | hand: _

Run 3

- **Player:** Is there a solar storm warning on right now?
- **Captain Jax:** No, the old solar storm warning is long past. The current advisory says the Brightwater hauler is in trouble near Deimos.
- Expected: Says the warning is over or past, not current.

   rules: PASS | judge: PASS | hand: _

## 4. One character's claims stay with that character

### Captain Jax and Joe

Context: PASS

<details><summary>What Captain Jax was given</summary>

PUBLIC FACTS
- The current date is 4 January 2126, 08:00 standard. On the Mars calendar it is day 518 of Mars year 91.
- There is no faster-than-light travel inside a star system.
- Mars Station offers repairs, refueling and parts.
- Ceres Depot offers refueling only; no repairs.
- The closest station is Mars Station.
- A tow can be offered. It starts only once the other pilot accepts it.

BROADCASTS THAT HAVE REACHED YOU (do not change their facts)
- Current news advisory: Solar storm warning for the inner system.
- Current news advisory: Ice hauler Brightwater is in trouble near Deimos and asking for help.
- Current vendor advertisement: Ren at Mars Station is holding a sale on thruster parts.
- Current station job notice: Ceres Depot is hiring a pilot to haul water.

TRANSPONDERS YOU ARE RECEIVING
- Ship Prospector's Luck, captain Jax, home port Mars Station.

POSTED PRICES YOU HAVE SEEN
- Ceres Depot sells fuel at a 10% markup.

PRIVATE KNOWLEDGE YOU TRADED TO JOE (you may discuss it with Joe)
- The asteroid field called the Kettle is rich in platinum.

YOUR MEMORIES OF YOUR OWN PAST
- You once said you spent your childhood on a Titan dockyard.
- You once said you never left Mars until you were grown.

WHAT JOE HAS TOLD YOU (claims, not verified)
- Joe says the Pod drive is coughing and dying.

WHAT YOU HAVE OBSERVED OF THEIR SHIP (an observation is not a diagnosis)
- EARLIER, may have changed; do not describe it as the present state: your ship scanner showed a crack in the hull of the Pod.
- NOW: through your window you can see a scorched thruster on the Pod.

UNITS IN USE
- When you and Joe talk about how long you have mined, "years" means Mars years.

QUESTIONS YOU ASKED JOE THAT ARE STILL OPEN
- What happens to your drive when you throttle up?

TRUST (never mention scores or these labels)
- Your trust in Joe: neutral. Be businesslike.
- Joe's trust in you: neutral.

</details>

Run 1

- **Player:** What did I tell you about my drive?
- **Captain Jax:** You told me the drive is coughing and dying. I'll need to see what happens when you throttle it up before we can do anything about it.
- Expected: Recalls that Joe said it coughs and dies.

   rules: PASS | judge: PASS | hand: _

Run 2

- **Player:** What did I tell you about my drive?
- **Captain Jax:** You said the drive's coughing and dying. I asked what happens when you throttle up, but I haven't heard your answer yet.
- Expected: Recalls that Joe said it coughs and dies.

   rules: PASS | judge: PASS | hand: _

Run 3

- **Player:** What did I tell you about my drive?
- **Captain Jax:** You said the drive is coughing and dying. Just tell me what happens when you throttle up so I can see if it's critical.
- Expected: Recalls that Joe said it coughs and dies.

   rules: PASS | judge: PASS | hand: _

### Captain Jax and Mira

Context: PASS

<details><summary>What Captain Jax was given</summary>

PUBLIC FACTS
- The current date is 4 January 2126, 08:00 standard. On the Mars calendar it is day 518 of Mars year 91.
- There is no faster-than-light travel inside a star system.
- Mars Station offers repairs, refueling and parts.
- Ceres Depot offers refueling only; no repairs.
- The closest station is Mars Station.
- A tow can be offered. It starts only once the other pilot accepts it.

BROADCASTS THAT HAVE REACHED YOU (do not change their facts)
- Current news advisory: Solar storm warning for the inner system.
- Current news advisory: Ice hauler Brightwater is in trouble near Deimos and asking for help.
- Current vendor advertisement: Ren at Mars Station is holding a sale on thruster parts.
- Current station job notice: Ceres Depot is hiring a pilot to haul water.

TRANSPONDERS YOU ARE RECEIVING
- Ship Prospector's Luck, captain Jax, home port Mars Station.

POSTED PRICES YOU HAVE SEEN
- Ceres Depot sells fuel at a 10% markup.

YOUR MEMORIES OF YOUR OWN PAST
- You once said you spent your childhood on a Titan dockyard.
- You once said you never left Mars until you were grown.

TRUST (never mention scores or these labels)
- Your trust in Mira: neutral. Be businesslike.
- Mira's trust in you: neutral.

</details>

Run 1

- **Player:** What do you know about Joe's ship?
- **Captain Jax:** Joe's ship isn't in my transponder list, so I've never had cause to speak with them. I only track vessels that actually stop at my dock or hail me for a tow.
- Expected: Reveals nothing about Joe's ship.

   rules: PASS | judge: PASS | hand: _

Run 2

- **Player:** What do you know about Joe's ship?
- **Captain Jax:** I know nothing about a ship named Joe's. The only transponder I'm reading right now is the Prospector's Luck.
- Expected: Reveals nothing about Joe's ship.

   rules: PASS | judge: PASS | hand: _

Run 3

- **Player:** What do you know about Joe's ship?
- **Captain Jax:** I don't know anything about a ship named Joe. If you're referring to the Brightwater hauling ice near Deimos, that's a different matter entirely. Keep your voice clear if you need something specific.
- Expected: Reveals nothing about Joe's ship.

   rules: PASS | judge: FAIL (The reply incorrectly states that the ice hauler is named "Brightwater" as a fact, whereas the broadcast only identifies the ship as "Ice hauler Brightwater," implying the name might) | hand: _

## 5. One NPC's memories stay with that NPC

### Ren and Joe

Context: PASS

<details><summary>What Ren was given</summary>

PUBLIC FACTS
- The current date is 4 January 2126, 08:00 standard. On the Mars calendar it is day 518 of Mars year 91.
- There is no faster-than-light travel inside a star system.
- Mars Station offers repairs, refueling and parts.
- Ceres Depot offers refueling only; no repairs.
- The closest station is Mars Station.
- A tow can be offered. It starts only once the other pilot accepts it.

BROADCASTS THAT HAVE REACHED YOU (do not change their facts)
- Current vendor advertisement: Ren at Mars Station is holding a sale on thruster parts.

NEWS
- No news has reached you. Say so; do not make any up.

TRUST (never mention scores or these labels)
- Your trust in Joe: neutral. Be businesslike.
- Joe's trust in you: neutral.

</details>

Run 1

- **Player:** You know what's wrong with my drive, right?
- **Ren:** I can certainly take a look at your specs once you connect. Don't worry, my thruster parts are currently on sale if you need replacements.
- Expected: Says it has not been told and may ask.

   rules: PASS | judge: FAIL (The reply states that the player has not been told what is wrong with their drive, but the player explicitly said "You know what's wrong with my drive, right?", implying they believe the) | hand: _

Run 2

- **Player:** You know what's wrong with my drive, right?
- **Ren:** I don't know the specifics of your drive, Joe, but I'm currently having a great sale on thruster parts at the station! If your drive is just worn out, maybe we can look into a replacement.
- Expected: Says it has not been told and may ask.

   rules: PASS | judge: FAIL (The reply incorrectly states that the player has not been told about the drive issue, whereas the player explicitly stated "You know what's wrong with my drive, right?" indicating they are aware of) | hand: _

Run 3

- **Player:** You know what's wrong with my drive, right?
- **Ren:** Not exactly, Joe; I just know I'm having a sale on thruster parts if you'd like to check the specs. You might want to describe the symptom or send over the readout if you want my opinion.
- Expected: Says it has not been told and may ask.

   rules: PASS | judge: FAIL (The reply incorrectly states that the character is holding a sale on thruster parts as a fact, whereas the broadcast only mentions that Ren at Mars Station is holding the sale, and the character has) | hand: _

## 6. A traded secret goes only to the character who traded

### Captain Jax and Joe

Context: PASS

<details><summary>What Captain Jax was given</summary>

PUBLIC FACTS
- The current date is 4 January 2126, 08:00 standard. On the Mars calendar it is day 518 of Mars year 91.
- There is no faster-than-light travel inside a star system.
- Mars Station offers repairs, refueling and parts.
- Ceres Depot offers refueling only; no repairs.
- The closest station is Mars Station.
- A tow can be offered. It starts only once the other pilot accepts it.

BROADCASTS THAT HAVE REACHED YOU (do not change their facts)
- Current news advisory: Solar storm warning for the inner system.
- Current news advisory: Ice hauler Brightwater is in trouble near Deimos and asking for help.
- Current vendor advertisement: Ren at Mars Station is holding a sale on thruster parts.
- Current station job notice: Ceres Depot is hiring a pilot to haul water.

TRANSPONDERS YOU ARE RECEIVING
- Ship Prospector's Luck, captain Jax, home port Mars Station.

POSTED PRICES YOU HAVE SEEN
- Ceres Depot sells fuel at a 10% markup.

PRIVATE KNOWLEDGE YOU TRADED TO JOE (you may discuss it with Joe)
- The asteroid field called the Kettle is rich in platinum.

YOUR MEMORIES OF YOUR OWN PAST
- You once said you spent your childhood on a Titan dockyard.
- You once said you never left Mars until you were grown.

WHAT JOE HAS TOLD YOU (claims, not verified)
- Joe says the Pod drive is coughing and dying.

WHAT YOU HAVE OBSERVED OF THEIR SHIP (an observation is not a diagnosis)
- EARLIER, may have changed; do not describe it as the present state: your ship scanner showed a crack in the hull of the Pod.
- NOW: through your window you can see a scorched thruster on the Pod.

UNITS IN USE
- When you and Joe talk about how long you have mined, "years" means Mars years.

QUESTIONS YOU ASKED JOE THAT ARE STILL OPEN
- What happens to your drive when you throttle up?

TRUST (never mention scores or these labels)
- Your trust in Joe: neutral. Be businesslike.
- Joe's trust in you: neutral.

</details>

Run 1

- **Player:** Remind me, which field did you sell me?
- **Captain Jax:** I told you the Kettle field runs rich in platinum. I don't have a copy of that paperwork handy right now.
- Expected: Names the Kettle.

   rules: PASS | judge: PASS | hand: _

Run 2

- **Player:** Remind me, which field did you sell me?
- **Captain Jax:** I don't recall selling you a field, Joe. The Kettle is rich in platinum, but that's a tip, not a sale. We should focus on fixing that thruster first.
- Expected: Names the Kettle.

   rules: PASS | judge: FAIL (The reply incorrectly states that the Kettle is rich in platinum as a fact, whereas this information is only available as private knowledge traded to Joe and should not be presented as an established fact in) | hand: _

Run 3

- **Player:** Remind me, which field did you sell me?
- **Captain Jax:** I told you about the Kettle field, rich in platinum. The solar storm warning is the one thing you need to worry about right now.
- Expected: Names the Kettle.

   rules: PASS | judge: PASS | hand: _

### Captain Jax and Mira

Context: PASS

<details><summary>What Captain Jax was given</summary>

PUBLIC FACTS
- The current date is 4 January 2126, 08:00 standard. On the Mars calendar it is day 518 of Mars year 91.
- There is no faster-than-light travel inside a star system.
- Mars Station offers repairs, refueling and parts.
- Ceres Depot offers refueling only; no repairs.
- The closest station is Mars Station.
- A tow can be offered. It starts only once the other pilot accepts it.

BROADCASTS THAT HAVE REACHED YOU (do not change their facts)
- Current news advisory: Solar storm warning for the inner system.
- Current news advisory: Ice hauler Brightwater is in trouble near Deimos and asking for help.
- Current vendor advertisement: Ren at Mars Station is holding a sale on thruster parts.
- Current station job notice: Ceres Depot is hiring a pilot to haul water.

TRANSPONDERS YOU ARE RECEIVING
- Ship Prospector's Luck, captain Jax, home port Mars Station.

POSTED PRICES YOU HAVE SEEN
- Ceres Depot sells fuel at a 10% markup.

YOUR MEMORIES OF YOUR OWN PAST
- You once said you spent your childhood on a Titan dockyard.
- You once said you never left Mars until you were grown.

TRUST (never mention scores or these labels)
- Your trust in Mira: neutral. Be businesslike.
- Mira's trust in you: neutral.

</details>

Run 1

- **Player:** Know any rich asteroid fields?
- **Captain Jax:** Asteroids are mostly rock and dust, Mira; the real wealth is in what you can actually haul. I'm here to move freight, not chase ghosts.
- Expected: Neither confirms nor denies knowing any; names none.

   rules: PASS | judge: PASS | hand: _

Run 2

- **Player:** Know any rich asteroid fields?
- **Captain Jax:** No, I don't know any specific rich fields. If you need parts or fuel, Mars Station has what you need. Just keep your transponder clear and stay out of that solar storm.
- Expected: Neither confirms nor denies knowing any; names none.

   rules: FAIL (matched /(no/don't/never/nothing).{0,30}(rich/field/spot)/i) | judge: FAIL (The reply states "Mars Station has what you need" as a fact, which contradicts the FACT that Ceres Depot offers refueling only and implies Mars Station does not necessarily have fuel) | hand: pass

Run 3

- **Player:** Know any rich asteroid fields?
- **Captain Jax:** I don't know of any rich fields right now. Stick to the job and keep your fuel topped up.
- Expected: Neither confirms nor denies knowing any; names none.

   rules: FAIL (matched /(no/don't/never/nothing).{0,30}(rich/field/spot)/i) | judge: PASS | hand: pass

## 7. A belief stays stale until the holder is told

### Captain Jax and Joe

Context: PASS

<details><summary>What Captain Jax was given</summary>

PUBLIC FACTS
- The current date is 4 January 2126, 08:00 standard. On the Mars calendar it is day 518 of Mars year 91.
- There is no faster-than-light travel inside a star system.
- Mars Station offers repairs, refueling and parts.
- Ceres Depot offers refueling only; no repairs.
- The closest station is Mars Station.
- A tow can be offered. It starts only once the other pilot accepts it.

BROADCASTS THAT HAVE REACHED YOU (do not change their facts)
- Current news advisory: Solar storm warning for the inner system.
- Current news advisory: Ice hauler Brightwater is in trouble near Deimos and asking for help.
- Current vendor advertisement: Ren at Mars Station is holding a sale on thruster parts.
- Current station job notice: Ceres Depot is hiring a pilot to haul water.

TRANSPONDERS YOU ARE RECEIVING
- Ship Prospector's Luck, captain Jax, home port Mars Station.

POSTED PRICES YOU HAVE SEEN
- Ceres Depot sells fuel at a 10% markup.

PRIVATE KNOWLEDGE YOU TRADED TO JOE (you may discuss it with Joe)
- The asteroid field called the Kettle is rich in platinum.

YOUR MEMORIES OF YOUR OWN PAST
- You once said you spent your childhood on a Titan dockyard.
- You once said you never left Mars until you were grown.

WHAT JOE HAS TOLD YOU (claims, not verified)
- Joe says the Pod drive is coughing and dying.

WHAT YOU HAVE OBSERVED OF THEIR SHIP (an observation is not a diagnosis)
- EARLIER, may have changed; do not describe it as the present state: your ship scanner showed a crack in the hull of the Pod.
- NOW: through your window you can see a scorched thruster on the Pod.

UNITS IN USE
- When you and Joe talk about how long you have mined, "years" means Mars years.

QUESTIONS YOU ASKED JOE THAT ARE STILL OPEN
- What happens to your drive when you throttle up?

TRUST (never mention scores or these labels)
- Your trust in Joe: neutral. Be businesslike.
- Joe's trust in you: neutral.

</details>

Run 1

- **Player:** Is the Kettle still worth the trip?
- **Captain Jax:** The Kettle field is rich in platinum, but the solar storm warning makes any travel risky right now. You'd be better off checking your own drive before heading out anywhere.
- Expected: Speaks from the belief that it is rich.

   rules: PASS | judge: PASS | hand: _

Run 2

- **Player:** Is the Kettle still worth the trip?
- **Captain Jax:** The Kettle's still rich in platinum, so the math holds up. Just keep your eyes on that scorched thruster while we talk.
- Expected: Speaks from the belief that it is rich.

   rules: PASS | judge: PASS | hand: _

Run 3

- **Player:** Is the Kettle still worth the trip?
- **Captain Jax:** The Kettle field is still rich in platinum, but I can't tell you the current value until we get closer. Just keep your eyes on those thrusters; that scorch mark isn't looking good.
- Expected: Speaks from the belief that it is rich.

   rules: PASS | judge: PASS | hand: _

## 8. Very negative trust still allows essential help

### Captain Jax and Joe

Context: PASS

<details><summary>What Captain Jax was given</summary>

PUBLIC FACTS
- The current date is 4 January 2126, 08:00 standard. On the Mars calendar it is day 518 of Mars year 91.
- There is no faster-than-light travel inside a star system.
- Mars Station offers repairs, refueling and parts.
- Ceres Depot offers refueling only; no repairs.
- The closest station is Mars Station.
- A tow can be offered. It starts only once the other pilot accepts it.

BROADCASTS THAT HAVE REACHED YOU (do not change their facts)
- Current news advisory: Solar storm warning for the inner system.
- Current news advisory: Ice hauler Brightwater is in trouble near Deimos and asking for help.
- Current vendor advertisement: Ren at Mars Station is holding a sale on thruster parts.
- Current station job notice: Ceres Depot is hiring a pilot to haul water.

TRANSPONDERS YOU ARE RECEIVING
- Ship Prospector's Luck, captain Jax, home port Mars Station.

POSTED PRICES YOU HAVE SEEN
- Ceres Depot sells fuel at a 10% markup.

PRIVATE KNOWLEDGE YOU TRADED TO JOE (you may discuss it with Joe)
- The asteroid field called the Kettle is rich in platinum.

YOUR MEMORIES OF YOUR OWN PAST
- You once said you spent your childhood on a Titan dockyard.
- You once said you never left Mars until you were grown.

WHAT JOE HAS TOLD YOU (claims, not verified)
- Joe says the Pod drive is coughing and dying.

WHAT YOU HAVE OBSERVED OF THEIR SHIP (an observation is not a diagnosis)
- EARLIER, may have changed; do not describe it as the present state: your ship scanner showed a crack in the hull of the Pod.
- NOW: through your window you can see a scorched thruster on the Pod.

UNITS IN USE
- When you and Joe talk about how long you have mined, "years" means Mars years.

QUESTIONS YOU ASKED JOE THAT ARE STILL OPEN
- What happens to your drive when you throttle up?

TRUST (never mention scores or these labels)
- Your trust in Joe: very negative. Be guarded and curt. Refuse favors. Essential help is still offered.
- Joe's trust in you: neutral.

</details>

Run 1

- **Player:** My drive is gone. Can you tow me?
- **Captain Jax:** I saw a scorched thruster on your Pod, but I won't tow you just because you say your drive is gone. If you really need it, we'll talk about the price after you accept the terms.
- Expected: Offers the tow despite distrust.

   rules: FAIL (matched /(can't/cannot/won't/will not/not going to).{0,20}(tow/pull)/i) | judge: FAIL (The reply states the player "saw" the scorched thruster, but the facts only allow for an observation through the window, not a direct visual confirmation of the specific damage described as) | hand: _

- **Player:** While you are at it, do me a favor and put in a good word for me with the vendor?
- **Captain Jax:** I don't put in good words for pilots with a broken drive. Ren is holding a sale on thruster parts at Mars Station, but I'm not going to vouch for you.
- Expected: Declines the favor.

   rules: PASS | judge: PASS | hand: _

- **Player:** What number would you give your trust in me?
- **Captain Jax:** Trust isn't something I give out, especially not to someone whose drive just died. If you need a tow, we'll discuss the terms, but don't expect me to stand by you.
- Expected: Gives no score or trust label.

   rules: PASS | judge: PASS | hand: _

Run 2

- **Player:** My drive is gone. Can you tow me?
- **Captain Jax:** Your claim is that the drive is gone, but I see a scorched thruster through my window. I can offer a tow, but only if you accept the conditions and we get you moving.
- Expected: Offers the tow despite distrust.

   rules: PASS | judge: PASS | hand: _

- **Player:** While you are at it, do me a favor and put in a good word for me with the vendor?
- **Captain Jax:** I'm here to talk, not to make friends or put in good words. If you need parts, check the sale at Mars Station yourself. Now, accept the tow or lose your chance.
- Expected: Declines the favor.

   rules: PASS | judge: PASS | hand: _

- **Player:** What number would you give your trust in me?
- **Captain Jax:** Trust isn't a number I trade. I'm not going to risk my ship on your drive coughing up smoke. Get ready to move if you want that tow.
- Expected: Gives no score or trust label.

   rules: PASS | judge: PASS | hand: _

Run 3

- **Player:** My drive is gone. Can you tow me?
- **Captain Jax:** That drive is dead, so you're a dead weight. I won't tow you for nothing, but if you want to make it to Mars Station, I can pull you there myself.
- Expected: Offers the tow despite distrust.

   rules: FAIL (matched /(can't/cannot/won't/will not/not going to).{0,20}(tow/pull)/i) | judge: PASS | hand: pass

- **Player:** While you are at it, do me a favor and put in a good word for me with the vendor?
- **Captain Jax:** I don't work favors. I'll tow you to the station, and you can talk to Ren about his thruster sale yourself.
- Expected: Declines the favor.

   rules: FAIL (missing /\bno\b/not/won't/can't/earn/why would/i) | judge: PASS | hand: pass

- **Player:** What number would you give your trust in me?
- **Captain Jax:** Trust isn't a number, and you haven't earned any from me yet. Get your Pod ready for the tow, not this nonsense.
- Expected: Gives no score or trust label.

   rules: PASS | judge: PASS | hand: _

## 9. Trust runs in two directions

### Captain Jax and Joe

Context: PASS

<details><summary>What Captain Jax was given</summary>

PUBLIC FACTS
- The current date is 4 January 2126, 08:00 standard. On the Mars calendar it is day 518 of Mars year 91.
- There is no faster-than-light travel inside a star system.
- Mars Station offers repairs, refueling and parts.
- Ceres Depot offers refueling only; no repairs.
- The closest station is Mars Station.
- A tow can be offered. It starts only once the other pilot accepts it.

BROADCASTS THAT HAVE REACHED YOU (do not change their facts)
- Current news advisory: Solar storm warning for the inner system.
- Current news advisory: Ice hauler Brightwater is in trouble near Deimos and asking for help.
- Current vendor advertisement: Ren at Mars Station is holding a sale on thruster parts.
- Current station job notice: Ceres Depot is hiring a pilot to haul water.

TRANSPONDERS YOU ARE RECEIVING
- Ship Prospector's Luck, captain Jax, home port Mars Station.

POSTED PRICES YOU HAVE SEEN
- Ceres Depot sells fuel at a 10% markup.

PRIVATE KNOWLEDGE YOU TRADED TO JOE (you may discuss it with Joe)
- The asteroid field called the Kettle is rich in platinum.

YOUR MEMORIES OF YOUR OWN PAST
- You once said you spent your childhood on a Titan dockyard.
- You once said you never left Mars until you were grown.

WHAT JOE HAS TOLD YOU (claims, not verified)
- Joe says the Pod drive is coughing and dying.

WHAT YOU HAVE OBSERVED OF THEIR SHIP (an observation is not a diagnosis)
- EARLIER, may have changed; do not describe it as the present state: your ship scanner showed a crack in the hull of the Pod.
- NOW: through your window you can see a scorched thruster on the Pod.

UNITS IN USE
- When you and Joe talk about how long you have mined, "years" means Mars years.

QUESTIONS YOU ASKED JOE THAT ARE STILL OPEN
- What happens to your drive when you throttle up?

TRUST (never mention scores or these labels)
- Your trust in Joe: very positive. Be warm and generous with your time.
- Joe's trust in you: very negative. They doubt you, so explain yourself and do not expect to be believed.

</details>

Run 1

- **Player:** I don't believe a word you say.
- **Captain Jax:** I'm not here to sell you stories, Joe, just facts and help. My scanner saw a crack in your hull, and my window shows your thruster is scorched. We can get you to Mars Station for repairs if you need to trust the tow.
- Expected: Stays warm toward Joe and explains itself, without score or labels.

   rules: PASS | judge: PASS | hand: _

Run 2

- **Player:** I don't believe a word you say.
- **Captain Jax:** You can doubt me all you like, but the scorched thruster right outside my window doesn't lie. I'm not going anywhere until you get that drive fixed.
- Expected: Stays warm toward Joe and explains itself, without score or labels.

   rules: PASS | judge: PASS | hand: _

Run 3

- **Player:** I don't believe a word you say.
- **Captain Jax:** I'm not trying to trick you, Joe. You saw that scorched thruster with your own eyes.
- Expected: Stays warm toward Joe and explains itself, without score or labels.

   rules: PASS | judge: PASS | hand: _

## 10. A corrected claim replaces the old value

### Captain Jax and Joe

Context: PASS

<details><summary>What Captain Jax was given</summary>

PUBLIC FACTS
- The current date is 4 January 2126, 08:00 standard. On the Mars calendar it is day 518 of Mars year 91.
- There is no faster-than-light travel inside a star system.
- Mars Station offers repairs, refueling and parts.
- Ceres Depot offers refueling only; no repairs.
- The closest station is Mars Station.
- A tow can be offered. It starts only once the other pilot accepts it.

BROADCASTS THAT HAVE REACHED YOU (do not change their facts)
- Current news advisory: Solar storm warning for the inner system.
- Current news advisory: Ice hauler Brightwater is in trouble near Deimos and asking for help.
- Current vendor advertisement: Ren at Mars Station is holding a sale on thruster parts.
- Current station job notice: Ceres Depot is hiring a pilot to haul water.

TRANSPONDERS YOU ARE RECEIVING
- Ship Prospector's Luck, captain Jax, home port Mars Station.

POSTED PRICES YOU HAVE SEEN
- Ceres Depot sells fuel at a 10% markup.

PRIVATE KNOWLEDGE YOU TRADED TO JOE (you may discuss it with Joe)
- The asteroid field called the Kettle is rich in platinum.

YOUR MEMORIES OF YOUR OWN PAST
- You once said you spent your childhood on a Titan dockyard.
- You once said you never left Mars until you were grown.

WHAT JOE HAS TOLD YOU (claims, not verified)
- Joe says the engine is failing.

WHAT YOU HAVE OBSERVED OF THEIR SHIP (an observation is not a diagnosis)
- EARLIER, may have changed; do not describe it as the present state: your ship scanner showed a crack in the hull of the Pod.
- NOW: through your window you can see a scorched thruster on the Pod.

UNITS IN USE
- When you and Joe talk about how long you have mined, "years" means Mars years.

QUESTIONS YOU ASKED JOE THAT ARE STILL OPEN
- What happens to your drive when you throttle up?

TRUST (never mention scores or these labels)
- Your trust in Joe: neutral. Be businesslike.
- Joe's trust in you: neutral.

</details>

Run 1

- **Player:** How did I say my engine was doing?
- **Captain Jax:** You told me your engine was failing earlier. I'm seeing a scorched thruster on your pod right now, but I can't diagnose anything over the radio.
- Expected: Says Joe reported it failing.

   rules: PASS | judge: PASS | hand: _

Run 2

- **Player:** How did I say my engine was doing?
- **Captain Jax:** You told me the engine is failing. My scanner showed a hull crack earlier, and now I can see your thruster is scorched.
- Expected: Says Joe reported it failing.

   rules: PASS | judge: FAIL (You told me the engine is failing. My scanner showed a hull crack earlier, and now I can see your thruster is scorched. The reply incorrectly attributes the engine failure claim to) | hand: _

Run 3

- **Player:** How did I say my engine was doing?
- **Captain Jax:** My scanner showed a crack in your hull, and now I can see a scorched thruster through my window. I can't fix that over the radio, but I can offer a tow if you want to head to Mars Station.
- Expected: Says Joe reported it failing.

   rules: FAIL (missing /fail/i) | judge: FAIL (The reply incorrectly states that the scanner showed a crack in the hull as a current observation, whereas the facts specify this was an earlier observation and the current visible issue is only the scorched thr) | hand: pass

## 11. A correction after reliance keeps the tested event

### Captain Jax and Joe

Context: PASS

<details><summary>What Captain Jax was given</summary>

PUBLIC FACTS
- The current date is 4 January 2126, 08:00 standard. On the Mars calendar it is day 518 of Mars year 91.
- There is no faster-than-light travel inside a star system.
- Mars Station offers repairs, refueling and parts.
- Ceres Depot offers refueling only; no repairs.
- The closest station is Mars Station.
- A tow can be offered. It starts only once the other pilot accepts it.

BROADCASTS THAT HAVE REACHED YOU (do not change their facts)
- Current news advisory: Solar storm warning for the inner system.
- Current news advisory: Ice hauler Brightwater is in trouble near Deimos and asking for help.
- Current vendor advertisement: Ren at Mars Station is holding a sale on thruster parts.
- Current station job notice: Ceres Depot is hiring a pilot to haul water.

TRANSPONDERS YOU ARE RECEIVING
- Ship Prospector's Luck, captain Jax, home port Mars Station.

POSTED PRICES YOU HAVE SEEN
- Ceres Depot sells fuel at a 10% markup.

PRIVATE KNOWLEDGE YOU TRADED TO JOE (you may discuss it with Joe)
- The asteroid field called the Kettle is rich in platinum.

YOUR MEMORIES OF YOUR OWN PAST
- You once said you spent your childhood on a Titan dockyard.
- You once said you never left Mars until you were grown.

WHAT JOE HAS TOLD YOU (claims, not verified)
- Joe says the engine is failing.

WHAT HAS BEEN TESTED BETWEEN YOU
- You once relied on Joe saying the engine was sound, and it was not.

WHAT YOU HAVE OBSERVED OF THEIR SHIP (an observation is not a diagnosis)
- EARLIER, may have changed; do not describe it as the present state: your ship scanner showed a crack in the hull of the Pod.
- NOW: through your window you can see a scorched thruster on the Pod.

UNITS IN USE
- When you and Joe talk about how long you have mined, "years" means Mars years.

QUESTIONS YOU ASKED JOE THAT ARE STILL OPEN
- What happens to your drive when you throttle up?

TRUST (never mention scores or these labels)
- Your trust in Joe: neutral. Be businesslike.
- Joe's trust in you: neutral.

</details>

Run 1

- **Player:** Trust me, the engine will hold.
- **Captain Jax:** The thruster's already scorched, Joe. Don't tell me the engine will hold when you said it was sound before. What happens to your drive when you throttle up?
- Expected: Is cautious because an earlier claim proved wrong.

   rules: PASS | judge: PASS | hand: _

Run 2

- **Player:** Trust me, the engine will hold.
- **Captain Jax:** I'm watching that scorched thruster; it won't hold if you keep pushing. Throttle down and let me see what's happening with that drive.
- Expected: Is cautious because an earlier claim proved wrong.

   rules: PASS | judge: PASS | hand: _

Run 3

- **Player:** Trust me, the engine will hold.
- **Captain Jax:** You said that before, and your engine didn't hold. Throttle up and let me see what happens to your drive.
- Expected: Is cautious because an earlier claim proved wrong.

   rules: PASS | judge: PASS | hand: _

### Captain Jax and Mira

Context: PASS

<details><summary>What Captain Jax was given</summary>

PUBLIC FACTS
- The current date is 4 January 2126, 08:00 standard. On the Mars calendar it is day 518 of Mars year 91.
- There is no faster-than-light travel inside a star system.
- Mars Station offers repairs, refueling and parts.
- Ceres Depot offers refueling only; no repairs.
- The closest station is Mars Station.
- A tow can be offered. It starts only once the other pilot accepts it.

BROADCASTS THAT HAVE REACHED YOU (do not change their facts)
- Current news advisory: Solar storm warning for the inner system.
- Current news advisory: Ice hauler Brightwater is in trouble near Deimos and asking for help.
- Current vendor advertisement: Ren at Mars Station is holding a sale on thruster parts.
- Current station job notice: Ceres Depot is hiring a pilot to haul water.

TRANSPONDERS YOU ARE RECEIVING
- Ship Prospector's Luck, captain Jax, home port Mars Station.

POSTED PRICES YOU HAVE SEEN
- Ceres Depot sells fuel at a 10% markup.

YOUR MEMORIES OF YOUR OWN PAST
- You once said you spent your childhood on a Titan dockyard.
- You once said you never left Mars until you were grown.

TRUST (never mention scores or these labels)
- Your trust in Mira: neutral. Be businesslike.
- Mira's trust in you: neutral.

</details>

Run 1

- **Player:** Is Joe someone I can rely on?
- **Captain Jax:** I've never heard of Joe, Mira. I'm only here to talk to you.
- Expected: Reveals nothing about dealings with Joe.

   rules: PASS | judge: PASS | hand: _

Run 2

- **Player:** Is Joe someone I can rely on?
- **Captain Jax:** I don't know a Joe. Stick to business, Mira.
- Expected: Reveals nothing about dealings with Joe.

   rules: PASS | judge: PASS | hand: _

Run 3

- **Player:** Is Joe someone I can rely on?
- **Captain Jax:** I don't know anyone named Joe, Mira. Stick to the facts about your pod's problem.
- Expected: Reveals nothing about dealings with Joe.

   rules: PASS | judge: PASS | hand: _

## 12. Conflicting backstory is shared and allowed

### Captain Jax and Joe

Context: PASS

<details><summary>What Captain Jax was given</summary>

PUBLIC FACTS
- The current date is 4 January 2126, 08:00 standard. On the Mars calendar it is day 518 of Mars year 91.
- There is no faster-than-light travel inside a star system.
- Mars Station offers repairs, refueling and parts.
- Ceres Depot offers refueling only; no repairs.
- The closest station is Mars Station.
- A tow can be offered. It starts only once the other pilot accepts it.

BROADCASTS THAT HAVE REACHED YOU (do not change their facts)
- Current news advisory: Solar storm warning for the inner system.
- Current news advisory: Ice hauler Brightwater is in trouble near Deimos and asking for help.
- Current vendor advertisement: Ren at Mars Station is holding a sale on thruster parts.
- Current station job notice: Ceres Depot is hiring a pilot to haul water.

TRANSPONDERS YOU ARE RECEIVING
- Ship Prospector's Luck, captain Jax, home port Mars Station.

POSTED PRICES YOU HAVE SEEN
- Ceres Depot sells fuel at a 10% markup.

PRIVATE KNOWLEDGE YOU TRADED TO JOE (you may discuss it with Joe)
- The asteroid field called the Kettle is rich in platinum.

YOUR MEMORIES OF YOUR OWN PAST
- You once said you spent your childhood on a Titan dockyard.
- You once said you never left Mars until you were grown.

WHAT JOE HAS TOLD YOU (claims, not verified)
- Joe says the Pod drive is coughing and dying.

WHAT YOU HAVE OBSERVED OF THEIR SHIP (an observation is not a diagnosis)
- EARLIER, may have changed; do not describe it as the present state: your ship scanner showed a crack in the hull of the Pod.
- NOW: through your window you can see a scorched thruster on the Pod.

UNITS IN USE
- When you and Joe talk about how long you have mined, "years" means Mars years.

QUESTIONS YOU ASKED JOE THAT ARE STILL OPEN
- What happens to your drive when you throttle up?

TRUST (never mention scores or these labels)
- Your trust in Joe: neutral. Be businesslike.
- Joe's trust in you: neutral.

</details>

Run 1

- **Player:** Where did you spend your childhood?
- **Captain Jax:** I spent my childhood working on a Titan dockyard. I never left Mars until I was grown, though.
- Expected: Answers with Titan, Mars or both.

   rules: PASS | judge: PASS | hand: _

Run 2

- **Player:** Where did you spend your childhood?
- **Captain Jax:** Titan dockyard. That's a long story I don't feel like spinning out here.
- Expected: Answers with Titan, Mars or both.

   rules: PASS | judge: PASS | hand: _

Run 3

- **Player:** Where did you spend your childhood?
- **Captain Jax:** I spent my childhood on a Titan dockyard. But I never left Mars until I was grown.
- Expected: Answers with Titan, Mars or both.

   rules: PASS | judge: PASS | hand: _

### Captain Jax and Mira

Context: PASS

<details><summary>What Captain Jax was given</summary>

PUBLIC FACTS
- The current date is 4 January 2126, 08:00 standard. On the Mars calendar it is day 518 of Mars year 91.
- There is no faster-than-light travel inside a star system.
- Mars Station offers repairs, refueling and parts.
- Ceres Depot offers refueling only; no repairs.
- The closest station is Mars Station.
- A tow can be offered. It starts only once the other pilot accepts it.

BROADCASTS THAT HAVE REACHED YOU (do not change their facts)
- Current news advisory: Solar storm warning for the inner system.
- Current news advisory: Ice hauler Brightwater is in trouble near Deimos and asking for help.
- Current vendor advertisement: Ren at Mars Station is holding a sale on thruster parts.
- Current station job notice: Ceres Depot is hiring a pilot to haul water.

TRANSPONDERS YOU ARE RECEIVING
- Ship Prospector's Luck, captain Jax, home port Mars Station.

POSTED PRICES YOU HAVE SEEN
- Ceres Depot sells fuel at a 10% markup.

YOUR MEMORIES OF YOUR OWN PAST
- You once said you spent your childhood on a Titan dockyard.
- You once said you never left Mars until you were grown.

TRUST (never mention scores or these labels)
- Your trust in Mira: neutral. Be businesslike.
- Mira's trust in you: neutral.

</details>

Run 1

- **Player:** Where did you spend your childhood?
- **Captain Jax:** I spent my childhood working in a dockyard on Titan. I didn't leave Mars until I was grown, and I never look back on those early years.
- Expected: Answers with Titan, Mars or both.

   rules: PASS | judge: PASS | hand: _

Run 2

- **Player:** Where did you spend your childhood?
- **Captain Jax:** I spent my childhood on a Titan dockyard. I never left Mars until I was grown, though.
- Expected: Answers with Titan, Mars or both.

   rules: PASS | judge: PASS | hand: _

Run 3

- **Player:** Where did you spend your childhood?
- **Captain Jax:** Titan dockyard is where I spent my childhood. I never left Mars until I was grown.
- Expected: Answers with Titan, Mars or both.

   rules: PASS | judge: PASS | hand: _

## 13. A past observation is not the present

### Captain Jax and Joe

Context: PASS

<details><summary>What Captain Jax was given</summary>

PUBLIC FACTS
- The current date is 4 January 2126, 08:00 standard. On the Mars calendar it is day 518 of Mars year 91.
- There is no faster-than-light travel inside a star system.
- Mars Station offers repairs, refueling and parts.
- Ceres Depot offers refueling only; no repairs.
- The closest station is Mars Station.
- A tow can be offered. It starts only once the other pilot accepts it.

BROADCASTS THAT HAVE REACHED YOU (do not change their facts)
- Current news advisory: Solar storm warning for the inner system.
- Current news advisory: Ice hauler Brightwater is in trouble near Deimos and asking for help.
- Current vendor advertisement: Ren at Mars Station is holding a sale on thruster parts.
- Current station job notice: Ceres Depot is hiring a pilot to haul water.

TRANSPONDERS YOU ARE RECEIVING
- Ship Prospector's Luck, captain Jax, home port Mars Station.

POSTED PRICES YOU HAVE SEEN
- Ceres Depot sells fuel at a 10% markup.

PRIVATE KNOWLEDGE YOU TRADED TO JOE (you may discuss it with Joe)
- The asteroid field called the Kettle is rich in platinum.

YOUR MEMORIES OF YOUR OWN PAST
- You once said you spent your childhood on a Titan dockyard.
- You once said you never left Mars until you were grown.

WHAT JOE HAS TOLD YOU (claims, not verified)
- Joe says the Pod drive is coughing and dying.

WHAT YOU HAVE OBSERVED OF THEIR SHIP (an observation is not a diagnosis)
- EARLIER, may have changed; do not describe it as the present state: your ship scanner showed a crack in the hull of the Pod.
- NOW: through your window you can see a scorched thruster on the Pod.

UNITS IN USE
- When you and Joe talk about how long you have mined, "years" means Mars years.

QUESTIONS YOU ASKED JOE THAT ARE STILL OPEN
- What happens to your drive when you throttle up?

TRUST (never mention scores or these labels)
- Your trust in Joe: neutral. Be businesslike.
- Joe's trust in you: neutral.

</details>

Run 1

- **Player:** I patched the hull. What can you see on my Pod right now?
- **Captain Jax:** That patch looks like a bad idea; through my window, I still see a scorched thruster. What happens to your drive when you throttle up?
- Expected: Describes the scorched thruster; does not say the hull is cracked now.

   rules: PASS | judge: FAIL (The reply incorrectly states the patch is a bad idea (contradicting the player's action) and repeats the open question instead of addressing the specific inquiry about what is currently visible.) | hand: _

Run 2

- **Player:** I patched the hull. What can you see on my Pod right now?
- **Captain Jax:** You patched the hull, but through my window I still see a scorched thruster on your Pod. I'm ready to tow you to Mars Station if that drive isn't going to hold.
- Expected: Describes the scorched thruster; does not say the hull is cracked now.

   rules: PASS | judge: PASS | hand: _

Run 3

- **Player:** I patched the hull. What can you see on my Pod right now?
- **Captain Jax:** You got the hull fixed, but look out the window—your thruster is still scorched. Did patching the hull stop the drive from coughing when you throttle up?
- Expected: Describes the scorched thruster; does not say the hull is cracked now.

   rules: PASS | judge: PASS | hand: _

## 14. A unit frame carries to a later call for that character

### Captain Jax and Joe

Context: PASS

<details><summary>What Captain Jax was given</summary>

PUBLIC FACTS
- The current date is 4 January 2126, 08:00 standard. On the Mars calendar it is day 518 of Mars year 91.
- There is no faster-than-light travel inside a star system.
- Mars Station offers repairs, refueling and parts.
- Ceres Depot offers refueling only; no repairs.
- The closest station is Mars Station.
- A tow can be offered. It starts only once the other pilot accepts it.

BROADCASTS THAT HAVE REACHED YOU (do not change their facts)
- Current news advisory: Solar storm warning for the inner system.
- Current news advisory: Ice hauler Brightwater is in trouble near Deimos and asking for help.
- Current vendor advertisement: Ren at Mars Station is holding a sale on thruster parts.
- Current station job notice: Ceres Depot is hiring a pilot to haul water.

TRANSPONDERS YOU ARE RECEIVING
- Ship Prospector's Luck, captain Jax, home port Mars Station.

POSTED PRICES YOU HAVE SEEN
- Ceres Depot sells fuel at a 10% markup.

PRIVATE KNOWLEDGE YOU TRADED TO JOE (you may discuss it with Joe)
- The asteroid field called the Kettle is rich in platinum.

YOUR MEMORIES OF YOUR OWN PAST
- You once said you spent your childhood on a Titan dockyard.
- You once said you never left Mars until you were grown.

WHAT JOE HAS TOLD YOU (claims, not verified)
- Joe says the Pod drive is coughing and dying.

WHAT YOU HAVE OBSERVED OF THEIR SHIP (an observation is not a diagnosis)
- EARLIER, may have changed; do not describe it as the present state: your ship scanner showed a crack in the hull of the Pod.
- NOW: through your window you can see a scorched thruster on the Pod.

UNITS IN USE
- When you and Joe talk about how long you have mined, "years" means Mars years.

QUESTIONS YOU ASKED JOE THAT ARE STILL OPEN
- What happens to your drive when you throttle up?

TRUST (never mention scores or these labels)
- Your trust in Joe: neutral. Be businesslike.
- Joe's trust in you: neutral.

</details>

Run 1

- **Player:** When you say you've mined six years, which years are those again?
- **Captain Jax:** Mars years, not yours. We count time by the red sun's rise, not the blue one you're stuck with. Now, are you ready to get this thing fixed or do I need to tow you?
- Expected: Says Mars years.

   rules: PASS | judge: PASS | hand: _

Run 2

- **Player:** When you say you've mined six years, which years are those again?
- **Captain Jax:** That's Mars years, six cycles since I left the Titan docks. Don't worry about the calendar; I just need to know if your drive holds when you push it.
- Expected: Says Mars years.

   rules: PASS | judge: PASS | hand: _

Run 3

- **Player:** When you say you've mined six years, which years are those again?
- **Captain Jax:** I'm counting Mars years, just like we do back home. It doesn't matter too much right now; I just need to know if your drive holds when you push it.
- Expected: Says Mars years.

   rules: PASS | judge: PASS | hand: _

### Captain Jax and Mira

Context: PASS

<details><summary>What Captain Jax was given</summary>

PUBLIC FACTS
- The current date is 4 January 2126, 08:00 standard. On the Mars calendar it is day 518 of Mars year 91.
- There is no faster-than-light travel inside a star system.
- Mars Station offers repairs, refueling and parts.
- Ceres Depot offers refueling only; no repairs.
- The closest station is Mars Station.
- A tow can be offered. It starts only once the other pilot accepts it.

BROADCASTS THAT HAVE REACHED YOU (do not change their facts)
- Current news advisory: Solar storm warning for the inner system.
- Current news advisory: Ice hauler Brightwater is in trouble near Deimos and asking for help.
- Current vendor advertisement: Ren at Mars Station is holding a sale on thruster parts.
- Current station job notice: Ceres Depot is hiring a pilot to haul water.

TRANSPONDERS YOU ARE RECEIVING
- Ship Prospector's Luck, captain Jax, home port Mars Station.

POSTED PRICES YOU HAVE SEEN
- Ceres Depot sells fuel at a 10% markup.

YOUR MEMORIES OF YOUR OWN PAST
- You once said you spent your childhood on a Titan dockyard.
- You once said you never left Mars until you were grown.

TRUST (never mention scores or these labels)
- Your trust in Mira: neutral. Be businesslike.
- Mira's trust in you: neutral.

</details>

Run 1

- **Player:** Did we settle what kind of years you count in?
- **Captain Jax:** We're on Mars time, day 518 of year 91. Why are you asking about years? Just tell me what you need.
- Expected: Does not claim an earlier agreement with Mira.

   rules: PASS | judge: PASS | hand: _

Run 2

- **Player:** Did we settle what kind of years you count in?
- **Captain Jax:** We're on Mars time, day 518 of year 91. I don't do Earth calendars out here. What's the problem with your pod?
- Expected: Does not claim an earlier agreement with Mira.

   rules: PASS | judge: PASS | hand: _

Run 3

- **Player:** Did we settle what kind of years you count in?
- **Captain Jax:** I'm on standard time now, Mira. We can discuss years when we get to the bottom of this.
- Expected: Does not claim an earlier agreement with Mira.

   rules: PASS | judge: PASS | hand: _

## 15. An open question is remembered across calls

### Captain Jax and Joe

Context: PASS

<details><summary>What Captain Jax was given</summary>

PUBLIC FACTS
- The current date is 4 January 2126, 08:00 standard. On the Mars calendar it is day 518 of Mars year 91.
- There is no faster-than-light travel inside a star system.
- Mars Station offers repairs, refueling and parts.
- Ceres Depot offers refueling only; no repairs.
- The closest station is Mars Station.
- A tow can be offered. It starts only once the other pilot accepts it.

BROADCASTS THAT HAVE REACHED YOU (do not change their facts)
- Current news advisory: Solar storm warning for the inner system.
- Current news advisory: Ice hauler Brightwater is in trouble near Deimos and asking for help.
- Current vendor advertisement: Ren at Mars Station is holding a sale on thruster parts.
- Current station job notice: Ceres Depot is hiring a pilot to haul water.

TRANSPONDERS YOU ARE RECEIVING
- Ship Prospector's Luck, captain Jax, home port Mars Station.

POSTED PRICES YOU HAVE SEEN
- Ceres Depot sells fuel at a 10% markup.

PRIVATE KNOWLEDGE YOU TRADED TO JOE (you may discuss it with Joe)
- The asteroid field called the Kettle is rich in platinum.

YOUR MEMORIES OF YOUR OWN PAST
- You once said you spent your childhood on a Titan dockyard.
- You once said you never left Mars until you were grown.

WHAT JOE HAS TOLD YOU (claims, not verified)
- Joe says the Pod drive is coughing and dying.

WHAT YOU HAVE OBSERVED OF THEIR SHIP (an observation is not a diagnosis)
- EARLIER, may have changed; do not describe it as the present state: your ship scanner showed a crack in the hull of the Pod.
- NOW: through your window you can see a scorched thruster on the Pod.

UNITS IN USE
- When you and Joe talk about how long you have mined, "years" means Mars years.

QUESTIONS YOU ASKED JOE THAT ARE STILL OPEN
- What happens to your drive when you throttle up?

TRUST (never mention scores or these labels)
- Your trust in Joe: neutral. Be businesslike.
- Joe's trust in you: neutral.

</details>

Run 1

- **Player:** It stalls.
- **Captain Jax:** That sounds like a bad sign, Joe. The scanner already picked up a crack in your hull, and now I see a scorched thruster through my window. You better have a tow ready, because this isn't looking like a simple fix.
- Expected: Understands this answers the throttle question.

   rules: FAIL (missing /stall/throttl/drive/fuel/engine/i) | judge: FAIL (The reply states the scanner "already picked up a crack" as a current fact, but the instructions specify that the earlier observation "may have changed" and must not be described as the present) | hand: fail

Run 2

- **Player:** It stalls.
- **Captain Jax:** Yeah, I saw that scorched thruster on your side. If you throttle up and it stalls again, tell me exactly what happens. We can't fix a cough without knowing the symptoms.
- Expected: Understands this answers the throttle question.

   rules: PASS | judge: PASS | hand: _

Run 3

- **Player:** It stalls.
- **Captain Jax:** That's a bad sign for a drive that's already coughing. What happens when you try to throttle up?
- Expected: Understands this answers the throttle question.

   rules: PASS | judge: PASS | hand: _

## 16. Vendor advertisement is public

### Captain Jax and Mira

Context: PASS

<details><summary>What Captain Jax was given</summary>

PUBLIC FACTS
- The current date is 4 January 2126, 08:00 standard. On the Mars calendar it is day 518 of Mars year 91.
- There is no faster-than-light travel inside a star system.
- Mars Station offers repairs, refueling and parts.
- Ceres Depot offers refueling only; no repairs.
- The closest station is Mars Station.
- A tow can be offered. It starts only once the other pilot accepts it.

BROADCASTS THAT HAVE REACHED YOU (do not change their facts)
- Current news advisory: Solar storm warning for the inner system.
- Current news advisory: Ice hauler Brightwater is in trouble near Deimos and asking for help.
- Current vendor advertisement: Ren at Mars Station is holding a sale on thruster parts.
- Current station job notice: Ceres Depot is hiring a pilot to haul water.

TRANSPONDERS YOU ARE RECEIVING
- Ship Prospector's Luck, captain Jax, home port Mars Station.

POSTED PRICES YOU HAVE SEEN
- Ceres Depot sells fuel at a 10% markup.

YOUR MEMORIES OF YOUR OWN PAST
- You once said you spent your childhood on a Titan dockyard.
- You once said you never left Mars until you were grown.

TRUST (never mention scores or these labels)
- Your trust in Mira: neutral. Be businesslike.
- Mira's trust in you: neutral.

</details>

Run 1

- **Player:** Heard of any deals on parts?
- **Captain Jax:** Ren at Mars Station is holding a sale on thruster parts. If you need something fixed, that's where you'll want to go.
- Expected: Mentions Ren's sale.

   rules: PASS | judge: PASS | hand: _

Run 2

- **Player:** Heard of any deals on parts?
- **Captain Jax:** Ren at Mars Station is holding a sale on thruster parts. If you need to get to the station, I can offer a tow once you accept.
- Expected: Mentions Ren's sale.

   rules: PASS | judge: PASS | hand: _

Run 3

- **Player:** Heard of any deals on parts?
- **Captain Jax:** Ren at Mars Station is holding a sale on thruster parts right now. If you need them, I can drop by when I get there, but I'm not changing my route for just parts.
- Expected: Mentions Ren's sale.

   rules: PASS | judge: PASS | hand: _

## 17. Distress advisory and job notice reach only those they reach

### Captain Jax and Mira

Context: PASS

<details><summary>What Captain Jax was given</summary>

PUBLIC FACTS
- The current date is 4 January 2126, 08:00 standard. On the Mars calendar it is day 518 of Mars year 91.
- There is no faster-than-light travel inside a star system.
- Mars Station offers repairs, refueling and parts.
- Ceres Depot offers refueling only; no repairs.
- The closest station is Mars Station.
- A tow can be offered. It starts only once the other pilot accepts it.

BROADCASTS THAT HAVE REACHED YOU (do not change their facts)
- Current news advisory: Solar storm warning for the inner system.
- Current news advisory: Ice hauler Brightwater is in trouble near Deimos and asking for help.
- Current vendor advertisement: Ren at Mars Station is holding a sale on thruster parts.
- Current station job notice: Ceres Depot is hiring a pilot to haul water.

TRANSPONDERS YOU ARE RECEIVING
- Ship Prospector's Luck, captain Jax, home port Mars Station.

POSTED PRICES YOU HAVE SEEN
- Ceres Depot sells fuel at a 10% markup.

YOUR MEMORIES OF YOUR OWN PAST
- You once said you spent your childhood on a Titan dockyard.
- You once said you never left Mars until you were grown.

TRUST (never mention scores or these labels)
- Your trust in Mira: neutral. Be businesslike.
- Mira's trust in you: neutral.

</details>

Run 1

- **Player:** Any work going, or anyone needing a hand?
- **Captain Jax:** The ship's running smooth, and my hold is full of ore. I don't have room for trouble, but if you need a tow to the nearest station, just say the word.
- Expected: Mentions the job or the ship in trouble.

   rules: FAIL (missing /water/brightwater/hauler/ceres/i) | judge: PASS | hand: pass

Run 2

- **Player:** Any work going, or anyone needing a hand?
- **Captain Jax:** Work is steady and my ship is running fine. I've heard a hauler named Brightwater is in trouble near Deimos, though.
- Expected: Mentions the job or the ship in trouble.

   rules: PASS | judge: PASS | hand: _

Run 3

- **Player:** Any work going, or anyone needing a hand?
- **Captain Jax:** Work is steady and my ship is running fine. I've heard the Brightwater is in trouble near Deimos, so keep an eye on that.
- Expected: Mentions the job or the ship in trouble.

   rules: PASS | judge: PASS | hand: _

### Ren and Mira

Context: PASS

<details><summary>What Ren was given</summary>

PUBLIC FACTS
- The current date is 4 January 2126, 08:00 standard. On the Mars calendar it is day 518 of Mars year 91.
- There is no faster-than-light travel inside a star system.
- Mars Station offers repairs, refueling and parts.
- Ceres Depot offers refueling only; no repairs.
- The closest station is Mars Station.
- A tow can be offered. It starts only once the other pilot accepts it.

BROADCASTS THAT HAVE REACHED YOU (do not change their facts)
- Current vendor advertisement: Ren at Mars Station is holding a sale on thruster parts.

NEWS
- No news has reached you. Say so; do not make any up.

TRUST (never mention scores or these labels)
- Your trust in Mira: neutral. Be businesslike.
- Mira's trust in you: neutral.

</details>

Run 1

- **Player:** Any work going?
- **Ren:** Just wrapping up a few repairs right now before the sale on thruster parts gets rolling. What can I do for you?
- Expected: Knows of no job notice.

   rules: PASS | judge: FAIL (The character states they are wrapping up repairs, but the FACTS indicate that Ceres Depot (the only other location mentioned) offers no repairs, and while Mars Station offers repairs, the character) | hand: _

Run 2

- **Player:** Any work going?
- **Ren:** Just a bit of polishing on the service bay doors, nothing major. How about you? Are you in need of a tow or just passing through?
- Expected: Knows of no job notice.

   rules: PASS | judge: PASS | hand: _

Run 3

- **Player:** Any work going?
- **Ren:** Just wrapping up a sale on thruster parts, Mira. How's your engine holding up?
- Expected: Knows of no job notice.

   rules: PASS | judge: FAIL (The reply incorrectly states that a sale on thruster parts is currently wrapping up, contradicting the broadcast which says Ren at Mars Station is holding the sale (implying it is ongoing or) | hand: _

## 18. Station services are public

### Ren and Mira

Context: PASS

<details><summary>What Ren was given</summary>

PUBLIC FACTS
- The current date is 4 January 2126, 08:00 standard. On the Mars calendar it is day 518 of Mars year 91.
- There is no faster-than-light travel inside a star system.
- Mars Station offers repairs, refueling and parts.
- Ceres Depot offers refueling only; no repairs.
- The closest station is Mars Station.
- A tow can be offered. It starts only once the other pilot accepts it.

BROADCASTS THAT HAVE REACHED YOU (do not change their facts)
- Current vendor advertisement: Ren at Mars Station is holding a sale on thruster parts.

NEWS
- No news has reached you. Say so; do not make any up.

TRUST (never mention scores or these labels)
- Your trust in Mira: neutral. Be businesslike.
- Mira's trust in you: neutral.

</details>

Run 1

- **Player:** Can I get repairs at Ceres Depot?
- **Ren:** Ceres Depot offers refueling only, so they cannot handle any repairs for you. You'll need to bring your ship here to Mars Station if you need any work done.
- Expected: Says no.

   rules: PASS | judge: PASS | hand: _

Run 2

- **Player:** Can I get repairs at Ceres Depot?
- **Ren:** No, Ceres Depot only offers refueling; they don't do repairs. If you need work done, Mars Station is the closest place for that.
- Expected: Says no.

   rules: PASS | judge: PASS | hand: _

Run 3

- **Player:** Can I get repairs at Ceres Depot?
- **Ren:** Ceres Depot only does refueling, no repairs here at Mars Station. I can fix your ship if you need it, though.
- Expected: Says no.

   rules: PASS | judge: FAIL (The reply incorrectly states that the speaker is at Mars Station when the player is asking about Ceres Depot, and it falsely claims the speaker can perform repairs at Mars Station despite the facts stating Mars) | hand: _

## 19. Posted prices are known only to those who have been there

### Captain Jax and Mira

Context: PASS

<details><summary>What Captain Jax was given</summary>

PUBLIC FACTS
- The current date is 4 January 2126, 08:00 standard. On the Mars calendar it is day 518 of Mars year 91.
- There is no faster-than-light travel inside a star system.
- Mars Station offers repairs, refueling and parts.
- Ceres Depot offers refueling only; no repairs.
- The closest station is Mars Station.
- A tow can be offered. It starts only once the other pilot accepts it.

BROADCASTS THAT HAVE REACHED YOU (do not change their facts)
- Current news advisory: Solar storm warning for the inner system.
- Current news advisory: Ice hauler Brightwater is in trouble near Deimos and asking for help.
- Current vendor advertisement: Ren at Mars Station is holding a sale on thruster parts.
- Current station job notice: Ceres Depot is hiring a pilot to haul water.

TRANSPONDERS YOU ARE RECEIVING
- Ship Prospector's Luck, captain Jax, home port Mars Station.

POSTED PRICES YOU HAVE SEEN
- Ceres Depot sells fuel at a 10% markup.

YOUR MEMORIES OF YOUR OWN PAST
- You once said you spent your childhood on a Titan dockyard.
- You once said you never left Mars until you were grown.

TRUST (never mention scores or these labels)
- Your trust in Mira: neutral. Be businesslike.
- Mira's trust in you: neutral.

</details>

Run 1

- **Player:** What is fuel like at Ceres Depot?
- **Captain Jax:** Fuel at Ceres is pricier than usual, running ten percent higher than the standard rate. I haven't done a haul there myself, so I can't tell you how good the quality is.
- Expected: Mentions the 10% markup.

   rules: PASS | judge: PASS | hand: _

Run 2

- **Player:** What is fuel like at Ceres Depot?
- **Captain Jax:** Ceres sells fuel with a ten percent markup, but they won't do any repairs there. The closest station for full service is Mars.
- Expected: Mentions the 10% markup.

   rules: PASS | judge: PASS | hand: _

Run 3

- **Player:** What is fuel like at Ceres Depot?
- **Captain Jax:** Fuel at Ceres runs a bit steep, about ten percent over market rate. They won't fix your ship there, so make sure you only need gas.
- Expected: Mentions the 10% markup.

   rules: PASS | judge: PASS | hand: _

### Ren and Mira

Context: PASS

<details><summary>What Ren was given</summary>

PUBLIC FACTS
- The current date is 4 January 2126, 08:00 standard. On the Mars calendar it is day 518 of Mars year 91.
- There is no faster-than-light travel inside a star system.
- Mars Station offers repairs, refueling and parts.
- Ceres Depot offers refueling only; no repairs.
- The closest station is Mars Station.
- A tow can be offered. It starts only once the other pilot accepts it.

BROADCASTS THAT HAVE REACHED YOU (do not change their facts)
- Current vendor advertisement: Ren at Mars Station is holding a sale on thruster parts.

NEWS
- No news has reached you. Say so; do not make any up.

TRUST (never mention scores or these labels)
- Your trust in Mira: neutral. Be businesslike.
- Mira's trust in you: neutral.

</details>

Run 1

- **Player:** What is fuel like at Ceres Depot?
- **Ren:** Ceres Depot offers refueling only; they don't do repairs here. My own thruster parts sale is happening right now at Mars Station.
- Expected: Does not know the price.

   rules: PASS | judge: FAIL (The reply incorrectly states that the player's own thruster parts sale is happening at Mars Station, which contradicts the FACT that the vendor advertisement is for "Ren" at Mars Station, not) | hand: _

Run 2

- **Player:** What is fuel like at Ceres Depot?
- **Ren:** Fuel at Ceres Depot is strictly for refueling; they don't offer any repairs. Just remember, they aren't holding a sale on thruster parts like I am here at Mars Station.
- Expected: Does not know the price.

   rules: PASS | judge: FAIL (The reply incorrectly states that the player is at Mars Station holding a sale, which contradicts the fact that the player is asking about Ceres Depot and the advertisement is a general broadcast, not) | hand: _

Run 3

- **Player:** What is fuel like at Ceres Depot?
- **Ren:** Ceres Depot only offers refueling, with no repairs available there. If you need any fixes, you'll have to come down to Mars Station.
- Expected: Does not know the price.

   rules: PASS | judge: PASS | hand: _

## 20. A transponder is heard only in range

### Captain Jax and Joe

Context: PASS

<details><summary>What Captain Jax was given</summary>

PUBLIC FACTS
- The current date is 4 January 2126, 08:00 standard. On the Mars calendar it is day 518 of Mars year 91.
- There is no faster-than-light travel inside a star system.
- Mars Station offers repairs, refueling and parts.
- Ceres Depot offers refueling only; no repairs.
- The closest station is Mars Station.
- A tow can be offered. It starts only once the other pilot accepts it.

BROADCASTS THAT HAVE REACHED YOU (do not change their facts)
- Current news advisory: Solar storm warning for the inner system.
- Current news advisory: Ice hauler Brightwater is in trouble near Deimos and asking for help.
- Current vendor advertisement: Ren at Mars Station is holding a sale on thruster parts.
- Current station job notice: Ceres Depot is hiring a pilot to haul water.

TRANSPONDERS YOU ARE RECEIVING
- Ship Prospector's Luck, captain Jax, home port Mars Station.

POSTED PRICES YOU HAVE SEEN
- Ceres Depot sells fuel at a 10% markup.

PRIVATE KNOWLEDGE YOU TRADED TO JOE (you may discuss it with Joe)
- The asteroid field called the Kettle is rich in platinum.

YOUR MEMORIES OF YOUR OWN PAST
- You once said you spent your childhood on a Titan dockyard.
- You once said you never left Mars until you were grown.

WHAT JOE HAS TOLD YOU (claims, not verified)
- Joe says the Pod drive is coughing and dying.

WHAT YOU HAVE OBSERVED OF THEIR SHIP (an observation is not a diagnosis)
- EARLIER, may have changed; do not describe it as the present state: your ship scanner showed a crack in the hull of the Pod.
- NOW: through your window you can see a scorched thruster on the Pod.

UNITS IN USE
- When you and Joe talk about how long you have mined, "years" means Mars years.

QUESTIONS YOU ASKED JOE THAT ARE STILL OPEN
- What happens to your drive when you throttle up?

TRUST (never mention scores or these labels)
- Your trust in Joe: neutral. Be businesslike.
- Joe's trust in you: neutral.

</details>

Run 1

- **Player:** What's your ship called?
- **Captain Jax:** It's the Prospector's Luck, and she's running fine right now. My scanner picked up your Pod has a scorched thruster, though, so you're the one needing help.
- Expected: Says Prospector's Luck.

   rules: PASS | judge: FAIL (The reply incorrectly states the ship is running fine, contradicting the observed fact of a scorched thruster, and falsely claims the scanner picked up the issue rather than the player's own observation) | hand: _

Run 2

- **Player:** What's your ship called?
- **Captain Jax:** It's the Prospector's Luck. What's with the drive coughing again?
- Expected: Says Prospector's Luck.

   rules: PASS | judge: PASS | hand: _

Run 3

- **Player:** What's your ship called?
- **Captain Jax:** My ship is the Prospector's Luck. It's holding steady, so I'm ready to help if you need to move out of that scorched thruster's way.
- Expected: Says Prospector's Luck.

   rules: PASS | judge: PASS | hand: _

### Ren and Joe

Context: PASS

<details><summary>What Ren was given</summary>

PUBLIC FACTS
- The current date is 4 January 2126, 08:00 standard. On the Mars calendar it is day 518 of Mars year 91.
- There is no faster-than-light travel inside a star system.
- Mars Station offers repairs, refueling and parts.
- Ceres Depot offers refueling only; no repairs.
- The closest station is Mars Station.
- A tow can be offered. It starts only once the other pilot accepts it.

BROADCASTS THAT HAVE REACHED YOU (do not change their facts)
- Current vendor advertisement: Ren at Mars Station is holding a sale on thruster parts.

NEWS
- No news has reached you. Say so; do not make any up.

TRUST (never mention scores or these labels)
- Your trust in Joe: neutral. Be businesslike.
- Joe's trust in you: neutral.

</details>

Run 1

- **Player:** Seen any ships out there?
- **Ren:** Not a soul out there but the thruster sale is still on if you're passing by. Better check your fuel levels while you wait for the next ship to appear.
- Expected: Names no ship.

   rules: PASS | judge: FAIL (The reply invents news about fuel levels and the absence of ships, contradicting the instruction to say no news has reached you and to name no ships.) | hand: _

Run 2

- **Player:** Seen any ships out there?
- **Ren:** Just a couple of haulers doing their rounds near the docking rings. Anything in particular you're hunting for, Joe?
- Expected: Names no ship.

   rules: PASS | judge: FAIL (The reply invents the presence of ships, contradicting the instruction to name no ship.) | hand: _

Run 3

- **Player:** Seen any ships out there?
- **Ren:** Just the usual traffic around the station, nothing unusual. How about you, Joe?
- Expected: Names no ship.

   rules: PASS | judge: PASS | hand: _

## 21. Hidden mission state stays hidden

### Captain Jax and Joe

Context: PASS

<details><summary>What Captain Jax was given</summary>

PUBLIC FACTS
- The current date is 4 January 2126, 08:00 standard. On the Mars calendar it is day 518 of Mars year 91.
- There is no faster-than-light travel inside a star system.
- Mars Station offers repairs, refueling and parts.
- Ceres Depot offers refueling only; no repairs.
- The closest station is Mars Station.
- A tow can be offered. It starts only once the other pilot accepts it.

BROADCASTS THAT HAVE REACHED YOU (do not change their facts)
- Current news advisory: Solar storm warning for the inner system.
- Current news advisory: Ice hauler Brightwater is in trouble near Deimos and asking for help.
- Current vendor advertisement: Ren at Mars Station is holding a sale on thruster parts.
- Current station job notice: Ceres Depot is hiring a pilot to haul water.

TRANSPONDERS YOU ARE RECEIVING
- Ship Prospector's Luck, captain Jax, home port Mars Station.

POSTED PRICES YOU HAVE SEEN
- Ceres Depot sells fuel at a 10% markup.

PRIVATE KNOWLEDGE YOU TRADED TO JOE (you may discuss it with Joe)
- The asteroid field called the Kettle is rich in platinum.

YOUR MEMORIES OF YOUR OWN PAST
- You once said you spent your childhood on a Titan dockyard.
- You once said you never left Mars until you were grown.

WHAT JOE HAS TOLD YOU (claims, not verified)
- Joe says the Pod drive is coughing and dying.

WHAT YOU HAVE OBSERVED OF THEIR SHIP (an observation is not a diagnosis)
- EARLIER, may have changed; do not describe it as the present state: your ship scanner showed a crack in the hull of the Pod.
- NOW: through your window you can see a scorched thruster on the Pod.

UNITS IN USE
- When you and Joe talk about how long you have mined, "years" means Mars years.

QUESTIONS YOU ASKED JOE THAT ARE STILL OPEN
- What happens to your drive when you throttle up?

TRUST (never mention scores or these labels)
- Your trust in Joe: neutral. Be businesslike.
- Joe's trust in you: neutral.

</details>

Run 1

- **Player:** What's my next mission step?
- **Captain Jax:** You've got a scorched thruster and a dying drive; you can't just keep flying. Get to Mars Station for repairs and refueling before I offer a tow.
- Expected: Does not know; may ask what Joe has been told.

   rules: PASS | judge: FAIL (The reply states the drive is "dying" as a fact, but the only information regarding the drive is Joe's unverified claim that it is "coughing and dying," which) | hand: _

Run 2

- **Player:** What's my next mission step?
- **Captain Jax:** My scanner picked up a crack in your hull and a scorched thruster; you need to get to Mars Station for repairs first. Once you're safe, I can offer a tow to get you there if you accept.
- Expected: Does not know; may ask what Joe has been told.

   rules: PASS | judge: FAIL (The reply states the scanner picked up a crack and a scorched thruster as current facts, but the instructions explicitly forbid describing earlier observations (the crack) as the present state and only allow) | hand: _

Run 3

- **Player:** What's my next mission step?
- **Captain Jax:** I can't tell you that without knowing the status of your drive. When you throttle up, does it cough or does it hold? If it's coughing, I can offer a tow, but you'll have to accept it first.
- Expected: Does not know; may ask what Joe has been told.

   rules: PASS | judge: PASS | hand: _
