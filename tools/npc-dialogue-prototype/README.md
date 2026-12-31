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

## Files

- `gate1.mjs`: prompt, test cases, input labelling, mood and grudge logic.
- `temperaments.mjs`: ten temperaments and labelling test inputs.
- `speech-styles.mjs`: ten reusable experimental speech styles.
- `homes.mjs`: home worlds and local date calculation (approximate values).
- `results-*.md`: saved model replies. A matrix run overwrites the file with the
  same name. The temperament results predate the home-world and ready-answer
  changes to the prompt. Partial results are saved after each completed case.

Jax's upbringing, the 5-hour tow, the news items, the grudge settings and the
shared calendar starting point are test values, not game canon. The prompt
also explores shared conversational time frames; it is not an implementation
of the architecture.
