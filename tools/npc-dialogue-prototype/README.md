# NPC dialogue prototype

A disposable test harness for NPC dialogue rules, run against a local LM Studio
model. It is not production code, and nothing in the server imports it.

The design decisions and findings are in the `laughing-octo-journey` repo, in
`docs/npc-dialogue-architecture-2026-12-26.md`.

## Requirements

- Node.js (the version in `.nvmrc`); no extra packages.
- LM Studio serving on `http://127.0.0.1:1234` with `qwen_qwen3.5-9b` loaded
  (`bartowski/Qwen_Qwen3.5-9B-GGUF`, Q4_K_M). Use `--model` for another one.

## Commands

Run from this folder.

```powershell
node gate1.mjs chat --news --temperament prickly --home titan
node gate1.mjs matrix --news --temperament all --runs 1
node gate1.mjs matrix --news --home all --temperament all --runs 1
node gate1.mjs matrix --news --home mars --temperament all --style all --runs 1
node gate1.mjs matrix --news --home all --runs 5 --only "How long|What year|today|date where|How old"
node gate1.mjs labels
```

| Option                  | Meaning                                        |
| ----------------------- | ---------------------------------------------- |
| `--runs N`              | Repeats per case (default 3)                   |
| `--news`                | Give the NPC two news items                    |
| `--only REGEX`          | Run only matching cases (`matrix`)             |
| `--temperament ID\|all` | Default `patient-gruff`; `all` is for `matrix` |
| `--home ID\|all`        | Default `mars`; `all` is for `matrix`          |
| `--style ID\|all`       | No style by default; `all` is for `matrix`     |
| `--gender ID`           | `female`, `male`, `nonbinary`, `unspecified`   |
| `--vendor-gender ID`    | Same values; defaults to `--gender`            |

`--gender` sets Jax's gender, adds a test vendor, Ren, and a vendor question
with a follow-up to check pronouns. It is off by default.

In chat, `/reset` starts a new call and `/quit` exits.

## Gate 2 checks

These test the information scopes: isolation between speakers and NPCs, trust
bands, memory, freshness and continuity.

```powershell
node gate1.mjs gate2 --context-only
node gate1.mjs gate2 --runs 3 --judge
node gate1.mjs calibrate results-qwen_qwen3.5-9b-gate2.md
```

- Context checks are code only and need no model. Any hidden fact in a call's
  context fails the run (exit code 1), and that context is not sent to the
  model.
- Reply rules decide pass or fail for each reply and are reported as a pass
  rate. They are regular expressions, so read the replies too.
- `--judge` adds a second opinion from the same model. It is advisory until
  calibrated.
- To calibrate, replace `hand: _` with `hand: pass` or `hand: fail` in a results
  file, then run `calibrate` on it. A results file with hand grades is not
  overwritten.
- `matrix` adds the same reply rules, and `--judge`, to the Gate 1 cases.

The broadcast reach of advertisements, distress advisories and job notices is a
modelling assumption. Trust bands are set by hand. Picking up new personal
colour from a reply, profile revisions, retention and Italian are not covered.

## Simulated first call

```powershell
node gate1.mjs call --name Joe
```

Type to Jax and the model answers from the Gate 2 access filter. It starts as
the first call does: the Pod has been repaired, and nothing has passed between
Jax and the caller. The broadcasts and the scanned hull repair are test data.

Jax is also told the tow status (`none` at the start). Only `/tow` changes it;
nothing Jax or the player says does.

| Command                   | Effect                                       |
| ------------------------- | -------------------------------------------- |
| `/hangup`                 | End the call                                 |
| `/call [joe\|mira]`       | Call again, or as the other character        |
| `/facts`                  | Show what Jax is given besides the history   |
| `/tow <state>`            | none, offered, accepted, under way, complete |
| `/pass`, `/fail [reason]` | Grade the last reply                         |
| `/quit`                   | Save and exit                                |

Each session saves a `results-call-*.md` transcript, which `calibrate` can
read. Memory is the conversation history, held until you quit. Typed words are
not turned into structured claims, trust changes or shared backstory, so what
one character hears does not carry to the other.

### Replay

```powershell
node gate1.mjs replay --runs 3
```

Plays the fixed lines in `call-script.mjs` against three versions of the call:
`baseline` (as first hand-tested), `fixes` (tow time, repaired hull, fuller
temperament, asking what is wrong) and `fixes + tow status`. It saves a
`results-replay-*.md` with all replies and word counts. The counts only point at
problems: the tow claim flag also catches harmless conditional sentences. The
script sets the tow status; the player lines do not react to Jax.

## Files

- `gate2-call.mjs`: the simulated first call.
- `gate2-replay.mjs`, `call-script.mjs`: the replay and its lines.

- `gate1.mjs`: prompt, test cases, input labelling, mood and grudge logic.
- `temperaments.mjs`: ten temperaments and labelling test inputs.
- `speech-styles.mjs`: ten reusable experimental speech styles.
- `homes.mjs`: home worlds and local date calculation (approximate values).
- `gate2-world.mjs`, `gate2-context.mjs`: in-memory test world and the access
  filter that builds each call's context.
- `gate2-scenarios.mjs`, `gate2-run.mjs`: Gate 2 cases and runner.
- `checks.mjs`: reply rules, model judge and calibration.
- `results-*.md`: saved model replies. A matrix run overwrites the file with the
  same name. The temperament results predate the home-world and ready-answer
  changes to the prompt. Partial results are saved after each completed case.

Jax's upbringing, the 5-hour tow, the news items, the grudge settings and the
shared calendar starting point are test values, not game canon. The prompt
also explores shared conversational time frames; it is not an implementation
of the architecture.
