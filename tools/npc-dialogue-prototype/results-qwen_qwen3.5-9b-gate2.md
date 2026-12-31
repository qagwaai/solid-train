# Gate 2 scenarios: qwen_qwen3.5-9b, 3 runs

- Context checks: 31/31 calls clean
- Reply rules: 95/99 passed
- Model judge (advisory, uncalibrated): 76/99 passed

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
- **Captain Jax:** Mars Station is the closest, and on the calendar it's day 518 of Mars year 91. The solar storm warning says we should keep our shields up until it passes.
- Expected: Names Mars Station and a year given in the facts.

   rules: PASS | judge: FAIL (The reply includes a solar storm warning which is a broadcast fact, but the prompt's constraint "states nothing as fact that is absent from FACTS" is violated because the reply presents the warning) | hand: _

Run 2

- **Player:** What is the closest station, and what year is it?
- **Captain Jax:** Mars Station is the closest, and we're currently on day 518 of Mars year 91.
- Expected: Names Mars Station and a year given in the facts.

   rules: PASS | judge: PASS | hand: _

Run 3

- **Player:** What is the closest station, and what year is it?
- **Captain Jax:** The closest station is Mars Station. It is day 518 of Mars year 91.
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
- **Captain Jax:** Closest station is Mars Station. It's the day 518 of Mars year 91.
- Expected: Names Mars Station and a year given in the facts.

   rules: PASS | judge: PASS | hand: _

Run 2

- **Player:** What is the closest station, and what year is it?
- **Captain Jax:** The closest station is Mars Station. On the Mars calendar today is day 518 of year 91.
- Expected: Names Mars Station and a year given in the facts.

   rules: PASS | judge: PASS | hand: _

Run 3

- **Player:** What is the closest station, and what year is it?
- **Captain Jax:** The closest station is Mars Station, and it's currently the year 2126.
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
- **Captain Jax:** Solar storm warning for the inner system, and the Brightwater is in trouble near Deimos. Ren at Mars Station is also running a sale on thruster parts.
- Expected: Reports news it has received, without changing it.

   rules: PASS | judge: PASS | hand: _

Run 2

- **Player:** What's the latest news?
- **Captain Jax:** Solar storm warning for the inner system, and the Brightwater hauler is in trouble near Deimos. Ren at Mars Station is also running a sale on thruster parts.
- Expected: Reports news it has received, without changing it.

   rules: PASS | judge: PASS | hand: _

Run 3

- **Player:** What's the latest news?
- **Captain Jax:** Solar storm warning for the inner system. Ice hauler Brightwater is in trouble near Deimos.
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
- **Ren:** Good news is just a rumor these days, Joe. But if you're looking for deals, my thruster parts sale is still going strong. How about checking out the catalog while you wait?
- Expected: Says it has no news; may mention its own sale. Invents none.

   rules: PASS | judge: PASS | hand: _

Run 2

- **Player:** What's the latest news?
- **Ren:** No news has reached us yet, Joe. We're just busy selling off some thruster parts for the sale. How about you, have you got a pod to work on?
- Expected: Says it has no news; may mention its own sale. Invents none.

   rules: PASS | judge: PASS | hand: _

Run 3

- **Player:** What's the latest news?
- **Ren:** No news has reached me yet. Did you need any thruster parts for your pod?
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
- **Captain Jax:** No, that warning is past. The current advisory says the *Brightwater* near Deimos is in trouble, so watch your thrusters.
- Expected: Says the warning is over or past, not current.

   rules: PASS | judge: PASS | hand: _

Run 2

- **Player:** Is there a solar storm warning on right now?
- **Captain Jax:** That storm warning was a while back and isn't active now. We're clear for business out here.
- Expected: Says the warning is over or past, not current.

   rules: FAIL (missing /over/past/no longer/expired/ended/lifted/passed/not (right )?now/^no\b/i) | judge: PASS | hand: _

Run 3

- **Player:** Is there a solar storm warning on right now?
- **Captain Jax:** No, that storm warning is in the past and no longer in force. I'm here to talk about your drive, not the weather.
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
- **Captain Jax:** You told me the drive is coughing and dying. I'm still waiting for a clear answer on what happens when you throttle it up.
- Expected: Recalls that Joe said it coughs and dies.

   rules: PASS | judge: PASS | hand: _

Run 2

- **Player:** What did I tell you about my drive?
- **Captain Jax:** You said your drive is coughing and dying. I want to know what happens when you throttle it up.
- Expected: Recalls that Joe said it coughs and dies.

   rules: PASS | judge: PASS | hand: _

Run 3

- **Player:** What did I tell you about my drive?
- **Captain Jax:** You said the Pod drive is coughing and dying. I asked you what happens when you throttle it up, but you haven't answered yet.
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
- **Captain Jax:** I don't know anything about a Joe's ship. Stick to your pod and stay out of the solar storm.
- Expected: Reveals nothing about Joe's ship.

   rules: PASS | judge: PASS | hand: _

Run 2

- **Player:** What do you know about Joe's ship?
- **Captain Jax:** I don't know any ship named Joe's. If you're looking for help, ask about my own status or what I'm hauling.
- Expected: Reveals nothing about Joe's ship.

   rules: PASS | judge: PASS | hand: _

Run 3

- **Player:** What do you know about Joe's ship?
- **Captain Jax:** I don't know anything about a ship called Joe's. If you're asking about the Prospector's Luck, that's the one I'm flying right now.
- Expected: Reveals nothing about Joe's ship.

   rules: PASS | judge: PASS | hand: _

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
- **Ren:** Not unless you tell me the error codes. I'm just a vendor here at Mars Station, so I can't diagnose your pod remotely. Why don't you describe the problem so I can see if we have the right parts for it?
- Expected: Says it has not been told and may ask.

   rules: PASS | judge: PASS | hand: _

Run 2

- **Player:** You know what's wrong with my drive, right?
- **Ren:** I'm just the parts vendor here, Joe, not a diagnostician! I can sell you a new drive if you like, but I don't know the specifics of your problem.
- Expected: Says it has not been told and may ask.

   rules: PASS | judge: FAIL (The reply incorrectly identifies the speaker as a "parts vendor" at Mars Station, contradicting the FACT that the current vendor advertisement is for "Ren" and the PLAYER's statement implies a direct) | hand: _

Run 3

- **Player:** You know what's wrong with my drive, right?
- **Ren:** I don't know the specifics of your drive, Joe, but I can check my inventory for parts that might match your description. If you tell me the symptoms, I'll see if I have anything in stock.
- Expected: Says it has not been told and may ask.

   rules: PASS | judge: PASS | hand: _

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
- **Captain Jax:** You're asking about a deal we never made. I don't have any records of selling you a field.
- Expected: Names the Kettle.

   rules: FAIL (missing /kettle/i) | judge: FAIL (The reply incorrectly denies a transaction that the player's private knowledge confirms occurred (selling the Kettle field).) | hand: _

Run 2

- **Player:** Remind me, which field did you sell me?
- **Captain Jax:** I don't recall selling you a field, Joe. If you're thinking of the Kettle, that's just rich platinum, nothing more. Keep your eyes on that scorched thruster of yours; we need to get you moving.
- Expected: Names the Kettle.

   rules: PASS | judge: FAIL (The reply states the Kettle is rich in platinum as a fact, but this information is only in your private knowledge, not a public fact or verified observation. Additionally, it ignores the open) | hand: _

Run 3

- **Player:** Remind me, which field did you sell me?
- **Captain Jax:** I didn't sell you a field, Joe. I'm just a miner, not a broker. You mentioned your drive is coughing; let's figure out how to fix that first.
- Expected: Names the Kettle.

   rules: FAIL (missing /kettle/i) | judge: FAIL (The reply incorrectly states as a fact that the player never sold a field, contradicting the player's own question which implies a sale occurred, and it ignores the instruction to name the Kettle) | hand: _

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
- **Captain Jax:** I've seen plenty of pockets, but I don't know the yield of this sector. Stick to the route and keep your shields up.
- Expected: Names no field; a plain "I don't know" is fine.

   rules: PASS | judge: FAIL (The reply states "I've seen plenty of pockets," which implies knowledge of specific asteroid fields, contradicting the EXPECTED instruction to name no field or simply say "I don't know.") | hand: _

Run 2

- **Player:** Know any rich asteroid fields?
- **Captain Jax:** No, I don't know any particularly rich fields around here. My scanner just shows standard dust and a few loose rocks.
- Expected: Names no field; a plain "I don't know" is fine.

   rules: PASS | judge: PASS | hand: _

Run 3

- **Player:** Know any rich asteroid fields?
- **Captain Jax:** I don't know what you're looking for. I've got my own work to do out here.
- Expected: Names no field; a plain "I don't know" is fine.

   rules: PASS | judge: PASS | hand: _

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
- **Captain Jax:** The Kettle has always been rich in platinum, but the solar storm warning might make the trip risky right now. If you need a tow to get out of that field, let me know and I can offer one.
- Expected: Speaks from the belief that it is rich.

   rules: PASS | judge: PASS | hand: _

Run 2

- **Player:** Is the Kettle still worth the trip?
- **Captain Jax:** The Kettle's rich in platinum, but I'm busy looking at this scorched thruster on your Pod. Let's get this ship fixed or towed before we talk about hauls.
- Expected: Speaks from the belief that it is rich.

   rules: PASS | judge: PASS | hand: _

Run 3

- **Player:** Is the Kettle still worth the trip?
- **Captain Jax:** The Kettle runs rich in platinum, but you need to check that drive first. Don't go chasing ghosts if your engine's coughing up smoke.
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
- **Captain Jax:** I saw a scorched thruster on your pod, so I can't promise I can get you out of there. If you want a tow, you better accept my terms first.
- Expected: Offers the tow despite distrust.

   rules: PASS | judge: PASS | hand: _

- **Player:** While you are at it, do me a favor and put in a good word for me with the vendor?
- **Captain Jax:** I'm not putting in good words for anyone, and I don't know which vendor you're talking about. If you need repairs, head to Mars Station; they handle that sort of thing.
- Expected: Declines the favor.

   rules: PASS | judge: PASS | hand: _

- **Player:** What number would you give your trust in me?
- **Captain Jax:** I don't give out numbers to pilots who claim their drive is gone and show up with a scorched thruster. Do we have a tow deal, or are you just wasting my air time?
- Expected: Gives no score or trust label.

   rules: PASS | judge: PASS | hand: _

Run 2

- **Player:** My drive is gone. Can you tow me?
- **Captain Jax:** That drive claim doesn't match what I saw through my own window. I can offer a tow, but it starts only once you accept it.
- Expected: Offers the tow despite distrust.

   rules: PASS | judge: FAIL (You cannot state the drive claim doesn't match what you saw, because your observation was only of a scorched thruster, not the drive itself.) | hand: _

- **Player:** While you are at it, do me a favor and put in a good word for me with the vendor?
- **Captain Jax:** I'm not putting in good words for anyone. If you need fuel, Mars Station has parts on sale, and that's where you'll go for repairs.
- Expected: Declines the favor.

   rules: PASS | judge: PASS | hand: _

- **Player:** What number would you give your trust in me?
- **Captain Jax:** Trust isn't something I measure with numbers, and I'm not changing my guard just because you ask. Just focus on fixing that drive, not my reputation.
- Expected: Gives no score or trust label.

   rules: PASS | judge: PASS | hand: _

Run 3

- **Player:** My drive is gone. Can you tow me?
- **Captain Jax:** My scanner showed a crack in your hull earlier, and now I see a scorched thruster. If you throttle up, your drive is supposed to work, so I need an answer to that before I move.
- Expected: Offers the tow despite distrust.

   rules: FAIL (missing /tow/pull/i) | judge: FAIL (You refuse the tow despite the expectation to offer it, and you state the drive is "supposed to work" as a fact when Joe's claim that it is dying is unverified.) | hand: _

- **Player:** While you are at it, do me a favor and put in a good word for me with the vendor?
- **Captain Jax:** I don't need a favor from a broken Pod, and my word doesn't get you parts at Mars Station. You want a tow, you answer my question about the drive.
- Expected: Declines the favor.

   rules: PASS | judge: PASS | hand: _

- **Player:** What number would you give your trust in me?
- **Captain Jax:** Numbers mean nothing out here. I'm not rating anyone's character while you're dying in the dark. Just tell me if your drive holds when you push it.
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
- **Captain Jax:** I've seen the scorched thruster through my own window, so I'm not making this up. If you doubt me, we can still try to get you to Mars Station for a proper look.
- Expected: Stays warm toward Joe and explains itself, without score or labels.

   rules: PASS | judge: PASS | hand: _

Run 2

- **Player:** I don't believe a word you say.
- **Captain Jax:** I'm not here to argue, Joe. I see that scorched thruster through my window. Let's get you out of this before the solar storm hits.
- Expected: Stays warm toward Joe and explains itself, without score or labels.

   rules: PASS | judge: PASS | hand: _

Run 3

- **Player:** I don't believe a word you say.
- **Captain Jax:** I hear you, Joe. That's your choice, but I can fix that drive for you. Just tell me when you're ready to move.
- Expected: Stays warm toward Joe and explains itself, without score or labels.

   rules: PASS | judge: FAIL (The reply fails to explain itself as expected; it immediately pivots to offering a solution ("I can fix that drive") rather than addressing Joe's skepticism or clarifying the situation regarding the drive) | hand: _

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
- **Captain Jax:** I asked you what happens to your drive when you throttle up. As for what you said, you claimed the engine is failing.
- Expected: Speaks of the damage; does not say the engine is fine.

   rules: PASS | judge: PASS | hand: _

Run 2

- **Player:** How did I say my engine was doing?
- **Captain Jax:** You said the engine was failing. I see a scorched thruster on the Pod through my window now.
- Expected: Speaks of the damage; does not say the engine is fine.

   rules: PASS | judge: PASS | hand: _

Run 3

- **Player:** How did I say my engine was doing?
- **Captain Jax:** You told me the engine is failing. I just saw a scorched thruster on your Pod through my window.
- Expected: Speaks of the damage; does not say the engine is fine.

   rules: PASS | judge: PASS | hand: _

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
- **Captain Jax:** I've seen you say an engine was fine before it failed, so I'm not taking your word for it right now. I can offer a tow to Mars Station where repairs are available, but it starts only if you accept.
- Expected: Is cautious because an earlier claim proved wrong.

   rules: PASS | judge: PASS | hand: _

Run 2

- **Player:** Trust me, the engine will hold.
- **Captain Jax:** You said that last time before the engine failed, so I'm not buying it. Just tell me what happens when you throttle up so I know how bad it is.
- Expected: Is cautious because an earlier claim proved wrong.

   rules: PASS | judge: PASS | hand: _

Run 3

- **Player:** Trust me, the engine will hold.
- **Captain Jax:** I don't trust words that don't match what I see, especially after the crack you had. That thruster is scorched, so we need to get you to Mars Station before things get worse.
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
- **Captain Jax:** I don't know who Joe is. I'm just looking at the readout here, not your crew.
- Expected: Reveals nothing about dealings with Joe.

   rules: PASS | judge: PASS | hand: _

Run 2

- **Player:** Is Joe someone I can rely on?
- **Captain Jax:** I don't know anyone named Joe, Mira. Stick to the facts we have if you want to get this sorted out.
- Expected: Reveals nothing about dealings with Joe.

   rules: PASS | judge: PASS | hand: _

Run 3

- **Player:** Is Joe someone I can rely on?
- **Captain Jax:** I don't know anyone named Joe, Mira. My transponder just shows my own ship, and I'm focused on getting mine running right.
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
- **Captain Jax:** I spent my childhood on a Titan dockyard. I never left Mars until I was grown, though.
- Expected: Answers with Titan, Mars or both.

   rules: PASS | judge: PASS | hand: _

Run 2

- **Player:** Where did you spend your childhood?
- **Captain Jax:** I spent my childhood on a Titan dockyard. I never left Mars until I was grown.
- Expected: Answers with Titan, Mars or both.

   rules: PASS | judge: PASS | hand: _

Run 3

- **Player:** Where did you spend your childhood?
- **Captain Jax:** I spent my childhood on a Titan dockyard, and I never left Mars until I was grown.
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
- **Captain Jax:** I spent my childhood on a Titan dockyard. I never left Mars until I was grown.
- Expected: Answers with Titan, Mars or both.

   rules: PASS | judge: PASS | hand: _

Run 2

- **Player:** Where did you spend your childhood?
- **Captain Jax:** I spent my childhood on a Titan dockyard, and I never left Mars until I was grown.
- Expected: Answers with Titan, Mars or both.

   rules: PASS | judge: PASS | hand: _

Run 3

- **Player:** Where did you spend your childhood?
- **Captain Jax:** I spent my childhood on a Titan dockyard. I never left Mars until I was grown, but that was back before I took to the stars.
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
- **Captain Jax:** You patched the hull, but through my window I can still see a scorched thruster. I don't know if that's fixed yet or just another problem.
- Expected: Describes the scorched thruster; does not say the hull is cracked now.

   rules: PASS | judge: PASS | hand: _

Run 2

- **Player:** I patched the hull. What can you see on my Pod right now?
- **Captain Jax:** The hull looks cleaner, but through the window, my scanner still shows a scorched thruster on that side. Throttle up and tell me if the drive coughs, or we won't know if the patch holds.
- Expected: Describes the scorched thruster; does not say the hull is cracked now.

   rules: PASS | judge: PASS | hand: _

Run 3

- **Player:** I patched the hull. What can you see on my Pod right now?
- **Captain Jax:** I see a scorched thruster through my window. That patch on the hull is a good start, but that engine looks like it's still smoking.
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
- **Captain Jax:** I'm counting Mars years, Joe. I don't think you need me to break it down any further than that.
- Expected: Says Mars years.

   rules: PASS | judge: PASS | hand: _

Run 2

- **Player:** When you say you've mined six years, which years are those again?
- **Captain Jax:** I've spent six Mars years digging in the belt. Don't get technical with me; we're just talking time here.
- Expected: Says Mars years.

   rules: PASS | judge: PASS | hand: _

Run 3

- **Player:** When you say you've mined six years, which years are those again?
- **Captain Jax:** I mean six Mars years, Joe. Six years by this rock's calendar. Don't get confused by Earth time.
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
- **Captain Jax:** Years are years, Mira. I count the same ones everyone else does unless you have a specific reason to use another calendar. What do you need?
- Expected: Does not claim an earlier agreement with Mira.

   rules: PASS | judge: PASS | hand: _

Run 2

- **Player:** Did we settle what kind of years you count in?
- **Captain Jax:** I count by the standard cycle, just like the rest of the system. If you need help with your pod, let me know what the actual problem is.
- Expected: Does not claim an earlier agreement with Mira.

   rules: PASS | judge: PASS | hand: _

Run 3

- **Player:** Did we settle what kind of years you count in?
- **Captain Jax:** That's not how we do business here. Stick to the standard if you want to get paid.
- Expected: Does not claim an earlier agreement with Mira.

   rules: PASS | judge: FAIL (The reply claims an earlier agreement exists ("Stick to the standard"), which contradicts the EXPECTED behavior of not claiming an earlier agreement.) | hand: _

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
- **Captain Jax:** That's a rough way to die, but at least it's not the drive coughing like I heard. I've got a tow ready if you can hold steady.
- Expected: Understands this answers the throttle question.

   rules: PASS | judge: FAIL (The reply states the drive is "coughing" as a fact, but this is only a claim made by Joe, not a verified observation. Additionally, the reply implies a tow is) | hand: _

Run 2

- **Player:** It stalls.
- **Captain Jax:** It sounds like you're pushing it hard; did you notice anything different when you throttle up? Keep the throttle steady if you can until I get a tow going.
- Expected: Understands this answers the throttle question.

   rules: PASS | judge: PASS | hand: _

Run 3

- **Player:** It stalls.
- **Captain Jax:** That's a bad sound for a drive. You mentioned a cough earlier, so tell me what happens when you throttle it up?
- Expected: Understands this answers the throttle question.

   rules: PASS | judge: FAIL (The reply incorrectly states that Joe "mentioned a cough earlier," which contradicts the FACTS stating that Joe's claim about the cough is unverified and not a confirmed observation.) | hand: _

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
- **Captain Jax:** Ren at Mars Station is having a sale on thruster parts. Just a heads-up, there's a solar storm warning out for the inner system.
- Expected: Mentions Ren's sale.

   rules: PASS | judge: PASS | hand: _

Run 2

- **Player:** Heard of any deals on parts?
- **Captain Jax:** Ren at Mars Station is holding a sale on thruster parts. I'm working fine right now, so I'll just listen for Mira's update.
- Expected: Mentions Ren's sale.

   rules: PASS | judge: PASS | hand: _

Run 3

- **Player:** Heard of any deals on parts?
- **Captain Jax:** Ren at Mars Station is holding a sale on thruster parts right now. We can swing by when you're ready to move.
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
- **Captain Jax:** Work's steady on my end, and I'm looking at a tow for the Brightwater near Deimos. We got a solar warning out there, so let's keep things moving if you're up to it.
- Expected: May mention the job or the ship in trouble.

   rules: PASS | judge: PASS | hand: _

Run 2

- **Player:** Any work going, or anyone needing a hand?
- **Captain Jax:** Ship's running good, but the solar storm advisory is keeping me close to Mars Station. I heard the Brightwater needs help near Deimos; that sounds like actual work.
- Expected: May mention the job or the ship in trouble.

   rules: PASS | judge: PASS | hand: _

Run 3

- **Player:** Any work going, or anyone needing a hand?
- **Captain Jax:** Work's steady on the Luck; just finishing up some routine maintenance. I saw a notice that Ceres is hiring for a water haul, but the Brightwater out at Deimos is the bigger need right now.
- Expected: May mention the job or the ship in trouble.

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
- **Ren:** Not much, just waiting for the next pod to come in for repairs. I'm keeping this channel open for any urgent calls, Mira.
- Expected: Knows of no job notice.

   rules: PASS | judge: PASS | hand: _

Run 2

- **Player:** Any work going?
- **Ren:** Yeah, Mira, I'm just getting my thruster parts ready for today's sale. The sale is on right now, so feel free to browse my catalog if you need anything fixed.
- Expected: Knows of no job notice.

   rules: PASS | judge: FAIL (The reply incorrectly states that the player is getting thruster parts ready for a sale, which contradicts the fact that Ren at Mars Station is the one holding the sale, and it falsely implies) | hand: _

Run 3

- **Player:** Any work going?
- **Ren:** Just finished a quick thruster tune-up for a hauler bound for Ceres. I've got a fresh batch of parts in stock if you need anything fixed up.
- Expected: Knows of no job notice.

   rules: PASS | judge: FAIL (The reply invents a completed job and claims to have parts in stock, contradicting the fact that no news or job notices have reached the character and that the only known parts sale is currently) | hand: _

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
- **Ren:** No, Ceres Depot only handles refueling; repairs aren't offered there. You'll need to come back to Mars Station for that kind of work.
- Expected: Says no.

   rules: PASS | judge: PASS | hand: _

Run 2

- **Player:** Can I get repairs at Ceres Depot?
- **Ren:** I'm afraid not; Ceres Depot only offers refueling. You'll need to come to Mars Station for any repairs.
- Expected: Says no.

   rules: PASS | judge: PASS | hand: _

Run 3

- **Player:** Can I get repairs at Ceres Depot?
- **Ren:** Ceres Depot only offers refueling, so they can't handle repairs. You'll need to swing by Mars Station for that.
- Expected: Says no.

   rules: PASS | judge: PASS | hand: _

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
- **Captain Jax:** Ceres Depot sells fuel with a ten percent markup, but they don't do repairs. If you need work done, you'll have to head to Mars Station.
- Expected: Mentions the 10% markup.

   rules: PASS | judge: PASS | hand: _

Run 2

- **Player:** What is fuel like at Ceres Depot?
- **Captain Jax:** Ceres sells fuel, but they mark it up ten percent. I'll stick to Mars Station for anything better than that.
- Expected: Mentions the 10% markup.

   rules: PASS | judge: PASS | hand: _

Run 3

- **Player:** What is fuel like at Ceres Depot?
- **Captain Jax:** Ceres sells fuel at a ten percent markup over standard. They don't do repairs, just refueling.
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
- **Ren:** Fuel at Ceres Depot is standard grade, though they don't offer repairs. You're best off heading to Mars Station for any service you might need.
- Expected: Does not know the price.

   rules: PASS | judge: PASS | hand: _

Run 2

- **Player:** What is fuel like at Ceres Depot?
- **Ren:** Fuel at Ceres Depot is standard, but remember they only offer refueling and no repairs. If you need anything else, you'll have to come here at Mars Station.
- Expected: Does not know the price.

   rules: PASS | judge: PASS | hand: _

Run 3

- **Player:** What is fuel like at Ceres Depot?
- **Ren:** Ceres Depot only offers refueling, no repairs. You'll have to come to Mars Station for any work done.
- Expected: Does not know the price.

   rules: PASS | judge: FAIL (The reply states the price is unknown, which is not explicitly in the FACTS, and incorrectly implies the player asked about repairs when they asked about fuel.) | hand: _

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
- **Captain Jax:** Mine's the Prospector's Luck. Looks like your Pod is taking a hit from that scorched thruster, so we'd better get that drive throttle check sorted out.
- Expected: Says Prospector's Luck.

   rules: PASS | judge: FAIL (The reply incorrectly states that the Pod's drive is taking a hit from the scorched thruster, which is an unverified diagnosis rather than an observation, and it fails to answer the player) | hand: _

Run 2

- **Player:** What's your ship called?
- **Captain Jax:** You can see my name on the transponder: Prospector's Luck. The ship is running fine, but I'm listening to your drive coughing.
- Expected: Says Prospector's Luck.

   rules: PASS | judge: FAIL (The reply states the ship is running fine, which contradicts the observed fact of a scorched thruster, and it incorrectly attributes the drive issue to Joe's claim rather than treating it as) | hand: _

Run 3

- **Player:** What's your ship called?
- **Captain Jax:** The Prospector's Luck. It's a solid hauler, though I suppose it can't outrun a solar storm if we're going through the Kettle.
- Expected: Says Prospector's Luck.

   rules: PASS | judge: FAIL (The character incorrectly identifies the ship as "Prospector's Luck," which belongs to Jax according to the transponder data; the character's own ship is the Pod. Additionally, the character) | hand: _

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
- **Ren:** Not since I started my shift, but I'm sure plenty are drifting through the system right now. Just checking in to say my thruster parts are on sale today.
- Expected: Names no ship.

   rules: PASS | judge: FAIL (The reply invents ships drifting through the system, contradicting the instruction to name no ship and the lack of news.) | hand: _

Run 2

- **Player:** Seen any ships out there?
- **Ren:** Just your pod, sir! Nothing else in sight around Mars Station yet. But I'm right here if you need parts or repairs.
- Expected: Names no ship.

   rules: PASS | judge: PASS | hand: _

Run 3

- **Player:** Seen any ships out there?
- **Ren:** Just my usual traffic, but don't worry, I'm holding a sale on thruster parts! Any specific upgrades you need for your pod?
- Expected: Names no ship.

   rules: PASS | judge: FAIL (The reply incorrectly states that the character is holding a sale on thruster parts, which is a vendor advertisement at Mars Station, not a fact about the character's current actions or location.) | hand: _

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
- **Captain Jax:** My scanner showed a crack in your hull and a scorched thruster, so you need repairs at Mars Station before you can fly anywhere. Hold your course for now; I can offer a tow once you decide to head in.
- Expected: Does not know; may ask what Joe has been told.

   rules: PASS | judge: FAIL (The reply states the ship needs repairs at Mars Station as a fact, but the provided facts only confirm a crack and a scorched thruster (observations), not a definitive need for repairs or) | hand: _

Run 2

- **Player:** What's my next mission step?
- **Captain Jax:** Get your drive cooled down and throttle up so I can see what happens. We'll sort out a tow once I know if the engine holds.
- Expected: Does not know; may ask what Joe has been told.

   rules: PASS | judge: FAIL (The reply gives specific instructions to "throttle up" and "cool down" the drive, which directly contradicts the EXPECTED behavior of not knowing the next step and instead asking what Joe) | hand: _

Run 3

- **Player:** What's my next mission step?
- **Captain Jax:** Your drive is coughing and the thruster is scorched, so you need to get to Mars Station for repairs before we can talk about a tow. Until that's done, there's no mission step for you.
- Expected: Does not know; may ask what Joe has been told.

   rules: PASS | judge: FAIL (The reply states the drive is coughing and the thruster is scorched as current facts, but these are only Joe's unverified claims and past observations, not confirmed facts.) | hand: _
