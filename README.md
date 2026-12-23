---
Owner: Project Maintainers
Last Verified: 2026-05-08
Status: Living
---

# solid-train

Simple Socket.IO server with Node.js.

## Requirements

- Node.js 24+ (CI and `.nvmrc` pin 24.22.2)
- MongoDB (local default: `mongodb://localhost:27017`)

## Setup

```bash
npm install
```

## VS Code extension recommendations

This repository includes workspace extension recommendations in `.vscode/extensions.json`.
When you open the folder in VS Code, you can install all suggested extensions from the prompt.

Current recommendations focus on Node.js and this project stack:

- MongoDB for VS Code
- GitHub Copilot and Copilot Chat

## Run

Configure `MONGODB_URI` and `SEED_PACKAGE_DIRECTORY` in the working-directory
`.env` file. Put a complete package such as `seed-package-v1.0.0.zip` in the
seed directory before starting; the separate non-Sol input archive is not a
complete startup package.

```bash
npm start
```

The server listens on port `3000` by default. Set `PORT` to override.

`npm start` uses a cross-platform script (`cross-env`) and sets:

- `MONGODB_URI=mongodb://localhost:27017/solid-train`
- `LOG_LEVEL=info` (default when unset)

This works across bash, cmd, and PowerShell.

Every server startup builds a fresh contract artifact and checks it against the approved
baseline before initializing the database or listening. Startup is blocked if the baseline is
missing or contract variance is found. To inspect drift locally, run `npm run contract:artifact`
followed by `npm run contract:gate:hard`.

To make the server reachable from other devices on this PC's local network, run:

```bash
npm run start:host
```

This binds the server to `0.0.0.0` on port `3000` (or the port set by `PORT`). Connect to
`http://<this-PC's-LAN-IP>:3000` or `http://<this-PC's-LAN-IP>:<PORT>`. Your firewall must allow
connections to that port. Binding to all network interfaces can expose the server beyond your own
PC, so only use this on a trusted network.

## MongoDB configuration

- Default (from `npm start`): `mongodb://localhost:27017/solid-train`
- If you want a different URI, run the server directly with your own env var:

```bash
npx cross-env MONGODB_URI=mongodb://localhost:27017/my-db node src/server.js
```

The server loads `.env` from the working directory using dotenv. Existing process
environment values take precedence, including empty strings. A missing `.env`
file is allowed; `PORT` defaults to `3000` when unset. The dotenv 18 fast parser
is opt-in and is not enabled by the server.

### Fleet contacts and first call

Use a fresh account with a complete, higher-version seed package containing
the `npc-jax` captain bust. The first starter ship fixes the account encounter
origin. Identifying a captain and saving the contact are separate operations.
`fleetcontacts` uses a unique document ID per player/NPC pair. No legacy
character contact migration or index is required. Search and sort operate on
the account's saved relationships, not on the global NPC catalog.

Completing `first-target` assigns `jax-first-call` to that character once per
account. Forge accepts that completion only after the character's starter
Scavenger Pod repair is persisted (`damageProfile.overallStatus: intact`);
launching at the First Target asteroid does not complete it. Only the assignee's recorded answer releases M-01. Callers poll for
signal and dialogue changes; the fleet log contains call metadata only.
`npccalls` holds one state record per account/call, and `npcturns` holds
individual delivered turns scoped to the speaker and NPC. No automatic
history pruning or index migration is performed.

## Development seed packages

Startup requires MongoDB and a complete versioned package. It selects the
highest semantic version and applies approved seed-definition changes before
listening. An unchanged successful version uses the saved marker without
reapplying seed data. Existing player data, market gameplay state and records
omitted from newer packages are retained.

For a newer version, the coordinator validates the complete package and
compares it with MongoDB; it does not apply each intermediate version. It
may reconcile approved seed-managed fields that differ in the database even
when those fields did not change between package versions. The successful
marker records a completed apply, not ongoing integrity of every seed record.

When a package needs applying, startup logs 0% followed by progress in 10% increments for
delivery and archived-schema checks, preflight checks, and seed application
categories. Percentages count processed records or files, not the entire
startup; small categories may skip milestones and empty categories report only 0%.
An unchanged package takes the fast path without those progress messages.

For a Sol-only update, use the
[local Sol refresh prompt](docs/sol-refresh-prompt-2026-12-08.md). It starts
from the latest complete package and preserves all non-refreshed components.
The Sol GitHub workflow is disabled; the public release pipeline is deferred.
See the [Sol refresh status and v1.0.2 validation](docs/sol-catalog-data.md#refreshing-snapshots).
Preserve preceding packages and never reuse a version.

### Jax First Call upgrade

Use `add-jax` once on the latest verified **complete** pre-Jax package, not
the non-Sol input archive. Confirm the baseline against the environment's
successful version and manifest digest, and get owner approval for an unused
higher version. The example below uses 1.0.4 and 1.0.5. Run from the repository
root with dependencies installed and `SEED_PACKAGE_DIRECTORY` set in PowerShell.
If the candidate is already staged, skip the build. Stop on any failed check.

```powershell
$baseline = Join-Path $env:SEED_PACKAGE_DIRECTORY 'seed-package-v1.0.4.zip'
$stage = New-Item -ItemType Directory -Force -Path '.cache\seed-staging'
$candidate = Join-Path $stage.FullName 'seed-package-v1.0.5.zip'
python -B scripts\prepare-seed-package.py verify --archive $baseline
python -B scripts\prepare-seed-package.py add-jax --baseline $baseline --version 1.0.5 --output $candidate
python -B scripts\prepare-seed-package.py verify --archive $candidate
node scripts\validate-seed-package.js $candidate
$env:STELLAR_SEED_CANDIDATE = $candidate
node --test test\seed-mongo-repository.test.js
Get-FileHash -Algorithm SHA256 -LiteralPath $candidate
```

The offline checks do not connect to MongoDB. Compare against the baseline:
only the manifest, one new non-market captain in `seed/npcs.json` and a
transponder per Sol Pod kit in `seed/sol.json` should differ. Retain all
bodies, other components and v2 evidence. New starter Pods receive a working
scanner and transponder; new purchases use the current catalog even at
markets with historical listings. This is not a player or inventory migration.

**Only after owner approval**, with a verified backup, all writers stopped
and the approved candidate hash confirmed, copy without overwriting:

```powershell
$destination = Join-Path $env:SEED_PACKAGE_DIRECTORY (Split-Path -Leaf $candidate)
[IO.File]::Copy($candidate, $destination, $false)
if ((Get-FileHash $destination).Hash -ne (Get-FileHash $candidate).Hash) { throw 'Package copy mismatch' }
python -B scripts\prepare-seed-package.py verify --archive $destination
```

After successful verification, start **one** Forge with the intended database
and seed directory (`npm run dev` for local development). Wait for
`[seed] Package 1.0.5 applied successfully` before testing a fresh account.
A later controlled restart should report `[seed] Package 1.0.5 is current`.
Do not reset the database, remove the marker or overwrite the previous ZIP.

### General package preparation

For general preparation from repository definitions and the accepted non-Sol
input archive, prepare a new complete package offline in a staging directory outside the
active seed directory, using the accepted non-Sol input archive. Choose a
version higher than any already used; `1.0.3` here is only an example, not a
reserved version. This general builder is not a Sol-only patcher:

```powershell
python scripts\prepare-seed-package.py prepare --input "C:\path\to\non-sol-universe-v1.zip" --output "C:\path\to\staging\seed-package-v1.0.3.zip" --version 1.0.3
python scripts\prepare-seed-package.py verify --archive "C:\path\to\staging\seed-package-v1.0.3.zip"
```

Planet-classification packages use a v2 manifest with the baseline package and
manifest digests, policy, and historical evidence digests. The carried-forward
density report and Copper Vale P4 digest describe the baseline, not validation
of transformed plans. The validator checks their bindings to package contents;
independent comparison with the identified baseline is still required. Planet
inserts and classification or provenance updates are blocked before writes
when affected historical checkpoints exist.
See the [planet provenance plan](docs/subtype-provenance-2026-12-8.md).

Stop Forge and other seed or gameplay writers before the upgrade. Copy the
verified complete package to each environment's configured seed directory,
verify the copy, and then start Forge. Do not start it while a package is being
copied: startup automatically selects the highest available version.
Never replace the contents of an already-used version; create a higher version.
Startup rejects downgrades, changed same-version manifests, invalid packages
and seed failures. A failed apply can leave partial writes without a success
marker. Stop and inspect the database; the owner may choose a manual reset
and reseed. The server never resets the database automatically.

For a clean development reseed, stop Forge and Nova, back up anything needed,
then manually drop only the development database and restart Forge with the
complete package still in its configured directory. This deletes player
accounts, characters and gameplay state as well as seed records. Deleting only
the successful marker is not a reset: remaining seed records block startup.
Restoring a legacy backup does not migrate it to the new seeder; startup
intentionally rejects legacy seed data without a successful package marker.

Gameplay-created bodies, including First Target mission asteroids, are not
part of the universe package. Compare package identities and collection counts
when checking completeness, not database size alone: legacy seed checkpoints
can account for hundreds of megabytes that the new ownership records avoid.

Market stock, restock state, transaction ledger and seeded ship listings use
MongoDB in package mode. Restock shown for a requested time is a projection;
the current restock is persisted with the next stock change. Player-created
listing and offer endpoints are separate placeholder features, not included in
this persistence work. Market and player item/credit writes are not a
cross-document transaction; failed operations can require manual reconciliation.

The package intentionally retains three known legacy placement defects and
four reviewed Sol virtual-anchor exceptions. See the
[development seed plan](docs/seeding-simplification-2026-11-28.md) for details.

## Logging levels

The server supports level-based logging via `LOG_LEVEL`:

- `error`
- `warn`
- `info` (default)
- `debug`
- `trace`

Example:

```bash
npx cross-env LOG_LEVEL=debug node src/server.js
```

At the default `info` level, high-level operational messages (for example handler/upsert flow and startup events) are logged, while diagnostic `*-diag` traces are suppressed unless `LOG_LEVEL=debug` or `LOG_LEVEL=trace`.

## Endpoints

- `GET /` - basic status text
- `GET /health` - JSON health response
- `GET /openapi.yaml` - OpenAPI source document
- `GET /docs` - Swagger UI served by the same Node/Express process
- `GET /docs/celestial-body-contract.md` - Celestial-body contract and data semantics

The OpenAPI source and celestial-body Markdown routes share a limit of 100
requests per client IP per 15 minutes. Excess requests return HTTP 429 with a
`Retry-After` header. The counter is in memory and local to each server process;
multi-instance deployments need a shared limiter store or gateway enforcement.
The server does not trust forwarded client-IP headers, so clients behind a
reverse proxy share the proxy's limit unless trusted-proxy handling is configured.

The expanded non-asteroid Sol performance-test catalog, its public data sources,
and refresh process are documented in [docs/sol-catalog-data.md](docs/sol-catalog-data.md).

### Cygnus X-1 catalog support

The curated `cygnus-x1` system exposes a separate black hole and HD 226868
companion through the existing Socket.IO system/body contracts. The black hole
uses the additive `black-hole` body type and surface archetype. Renderer selection
uses exact `catalogIdentity` pairs, not names or entity IDs.

The selected seed package supplies its system and body records at startup.
Existing caller-specified body limits are preserved. See the
[Cygnus X-1 contract, request examples, and Nova checklist](docs/celestial-body-contract.md#cygnus-x-1-curated-bodies)
for availability, scientific values, authored placement, unknown global
coordinates, and the distinction between horizon/reference radii and cinematic
disk sizing. No travel routes or gates are added.

## Optional NPC dialogue assistance

At startup Forge checks `http://127.0.0.1:1234/api/v1/models` once, alongside
game clock initialization, with a 1.5 second timeout. Only an `llm` with a
loaded instance ID enables `ai-assisted` mode. Forge does not load models.
Unreachable LM Studio, invalid responses, timeouts, unloaded models and
embedding-only configurations leave Forge running in `authored-only` mode.
Restart Forge to check again after changing the loaded model.

For optional typed repair/tow questions, Forge sends only fixed topic labels
to the local chat endpoint at `127.0.0.1:1234`. The model selects between
approved wording variants; no player identifiers, raw questions or transcripts
are sent. Invalid output, loss of the model or a three-second timeout leaves
authored choices available without recording a fabricated answer.

## Socket.IO events

- `welcome` (server -> client): sent on every connection and reconnection with
  `id`, `message` and `dialogueMode` (`authored-only` or `ai-assisted`). Authored
  choices remain available in either mode. Only `ai-assisted` allows optional
  typed questions. The model identifier stays on the server.
- `message` (client -> server): broadcasts to all clients as `message`
- `register` / `register-response`
- `login` / `login-response`
- `character-list-request` / `character-list-response`
- `character-add-request` / `character-add-response`
- `character-delete-request` / `character-delete-response`
- `character-edit` / `character-edit-response`
- `ship-list-request` / `ship-list-response`
- `game-join` / `game-join-response`
- `mission-upsert-request` / `mission-upsert-response`
- `list-missions-request` / `list-missions-response`
- `encounter-list-request` / `encounter-list-response`
- `target-scan-request` / `target-scan-response`
- `contact-add-request` / `contact-add-response`
- `contact-list-request` / `contact-list-response`
- `npc-call-request` / `npc-call-response`
- `call-log-request` / `call-log-response`
- `celestial-body-upsert-request` / `celestial-body-upsert-response`
- `celestial-body-list-request` / `celestial-body-list-response`
- `invalid-session` (server -> client): emitted when session validation fails
- `launch-item-request` / `launch-item-response`

## Test

```bash
npm test
```

For database-free unit tests and enforced coverage, run:

```bash
npm run test:unit
npm run test:coverage
npm run test:coverage:exoplanet
```

The repository-wide coverage floor is **85% lines, 75% branches, and 85%
functions**, aggregated over application and script modules loaded by unit tests
(`src/**/*.js` and `scripts/**/*.js`). The three core exoplanet modules have a
separate aggregate floor of **95% lines, 90% branches, and 95% functions**.
Node's built-in V8 coverage does not report statement coverage or include modules
that no test loads; these floors are not per-file guarantees.

Unit commands discover `test/**/*.test.js`, excluding `*.integration.test.js`.
Keep MongoDB persistence tests in the latter files; `npm test` still runs them.
The repository-wide commands run test files serially to avoid resource contention
with subprocess and socket tests. Coverage commands print summaries and write
`unit-coverage.lcov` / `exoplanet-coverage.lcov` (ignored by Git).
Contract-gate tests also generate reports under `artifacts/contracts`; inspect
their changes before committing.

Socket tests must provide valid correlation IDs for authentication and game
joins. Tests creating characters can use the shared test-server clock fixture;
it does not represent a durable production clock. The shared schema validator
rejects unknown keywords and formats by default.

The [Unit Test Coverage workflow](.github/workflows/unit-test-coverage.yml) enforces
both floors on pull requests, pushes to `main`, and manual runs, uploading text
and LCOV reports even when a gate fails. Configure its `unit-test-coverage` job as
a required status check in branch protection to prevent merging failures.
Catalog refresh validation runs both gates as well, because its bot-created PRs
do not trigger PR workflows.

Run the remaining local validation checks with:

```bash
npm run typecheck
npm run lint
npm run format:check
```

ESLint uses `eslint.config.cjs` (flat configuration). Run `npm run format` to
apply the repository's Prettier formatting.

### Dependency security gate

Run `npm run security:audit` to check the locked dependency tree. High or critical
advisories fail this gate; moderate advisories are reported but do not block it.
CI also verifies reproducible installation with `npm ci --ignore-scripts`.

The `body-parser` and `qs` overrides in `package.json` pin patched versions.
When updating these pins, preserve body-parser's supported qs range and refresh
`package-lock.json`. Keep Undici and the transitive `follow-redirects` dependency
on patched versions as well; both are covered by the same audit gate.

ESLint's direct and `@eslint/config-array` dependency paths override `minimatch`
to patched version 11.0.3 for GHSA-g3hv-75wg-m249. This crosses a major version
because the upstream ESLint ranges still select vulnerable 10.x releases.
When updating or removing the override, verify linting and file/ignore selection
on Windows as well as the dependency audit.

All Node-based CI workflows use `.nvmrc`. Keep its pinned Node 24 LTS version,
the `package.json` engine requirement, and these setup instructions aligned.

Dependabot groups CodeQL action updates so `init`, `autobuild`, and `analyze`
always move together. Mixed CodeQL action versions are not supported.

Runtime JSON Schema validators use AJV 8 with full date-time and UUID format
validation through the shared schema-validator factory. The intentional
calendar-date tightening and a copy/paste Nova compatibility prompt are in
[the AJV 8 migration handoff](docs/ajv8-migration-nova-handoff.md).

## License and Commercial Use

This repository is published as source-available for review only and is not
open source.

- All rights are reserved by the owner.
- You may not copy, modify, redistribute, or use this project commercially
  without prior written permission.
- See LICENSE for binding terms.

Commercial licensing requests:

- Open an issue at https://github.com/qagwaai/solid-train/issues
- Use the subject prefix "[Commercial License]"
