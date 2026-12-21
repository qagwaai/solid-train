# Development seed simplification

Date: 2026-11-28

Status: **Implementation in progress.** The owner approved implementation and
confirmed that they dropped the existing development database. Validation is
to use that database, not isolated databases. Checkboxes track remaining work.

## 1. Goal and decisions

On every server startup, use a predefined, versioned seed package to determine
whether celestial bodies, markets, NPCs, the star catalog and the solar-system
registry need to be seeded or updated.
Start listening only after required seeding succeeds. An unchanged version
should take a small metadata check and avoid reseeding.

Owner decisions:

- The package lives in a fixed external directory, configured separately on
  each development environment. On this environment the directory will be
  `C:\Development\Assets\solid-train\seed`.
- All runtime seed data, including Copper Vale, should come from this one
  configured location, with separate package versions. Existing repository
  definitions and the universe ZIP are inputs to package preparation, not
  additional runtime seed locations.
- Use one seeding mechanism for the star catalog and solar-system registry
  as well as celestial bodies, markets and NPCs. Retain omitted catalog
  records and stop startup on catalog seed failure.
- Select the highest available package version at startup. Stop if that
  version is older than the database's successful version.
- Use semantic versioning. Each version is a complete package, so an
  environment can apply the highest version without applying intermediate
  versions separately.
- Store one ZIP per package version and read it directly at startup. Configure
  the environment-specific seed directory in the local `.env` file.
- The owner copies complete versioned ZIPs to each environment; startup
  detects the highest version automatically. Automatic distribution is out
  of scope.
- New seed versions may update explicitly designated seed fields while
  preserving gameplay fields. Seed the minimum necessary fields.
- Complete seed packages include scientific source and attribution
  information. Existing source metadata is updated from the package; no
  separate provenance-tracking system is planned.
- The initial NPC population includes existing authored/approved NPC seed
  data only; do not generate NPCs for every market as part of this work.
- Celestial live position changes over time and must not be reseeded on an
  existing body. Other fields require an explicit classification.
- Keep records removed from a later package; do not delete them automatically.
- Preserve the delivered legacy Alpha Centauri and Barnard market placements
  and report their known geometry defects; do not automatically repair them.
- Preserve the existing virtual `sol-asteroid-belt` anchor for the unchanged
  `sol-ceres-exchange`, `sol-belt-02`, `sol-belt-03`, and `sol-belt-04`
  free-floating markets. It is not a celestial body; other missing hosts or
  modified placements are not covered by this exception.
- Plan initial deployment around a full development database reset rather than
  implementing adoption of old seed checkpoints. Stop on existing legacy seed
  data without the new marker; do not silently adopt it.
- Trust an unchanged version marker rather than scanning for individual
  missing records on every startup.
- MongoDB and required seeding failures stop server startup. Do not fall back
  to in-memory storage.
- Do not build interrupted-run recovery. If necessary, the owner can decide
  to drop and reseed a development database manually. No automatic deletion,
  reset, migration or reseeding of existing databases is authorized here.
- No performance measurement or production-ready seeding system is required
  for this development implementation.
- During any seeding activity, show server-startup status, as the current
  startup already does.
- MongoDB is authoritative for market gameplay state. Player-created listing
  and offer placeholder features are separate from this seed-related work.

The two databases can contain different players and gameplay state. This is
seed-definition distribution, not database or gameplay synchronization.

## 2. Current starting point

- [Server startup](../src/server.js) seeds bodies and markets in three
  hard-coded systems and NPCs in Sol, but can fall back to in-memory storage.
- Existing seed state is split among celestial, market and NPC mechanisms.
  Their behavior is not a single package-version check. In particular,
  [market seeding](../src/handlers/context/market-service.js) can require
  repair, and [NPC seeding](../src/handlers/context/npc-service.js) has an
  in-memory fallback and can recreate owner data.
- The separate [catalog sync](../src/db/service/catalog-sync-service.js)
  currently replaces star/system reference records and deletes omitted ones;
  [startup](../src/server.js) logs catalog errors and continues. Both behaviors
  must change to match the decisions above.
- The [non-Sol results](seeding-results-2026-11-11.md) describe a separate
  bulk and density workflow with source guards, target receipts, replay and
  per-system checkpoints. Those historical checks do not automatically provide
  a fast startup coordinator or an update mechanism.
- `C:\Development\Assets\solid-train\seed\non-sol-universe-v1.zip` is present
  on this environment and contains bulk and density plans, not a complete
  seed package. Sol, NPCs, Copper Vale and catalog inputs must be added by
  package preparation; do not assume the bulk cohort covers them.
  A read-only archive inventory found 4,843 bulk plans and 4,843 density
  plans. Their top-level body and market fields fit the reviewed groups;
  nested array fields were sampled, and other inputs still need inventory.
  The archive's bulk and density source guards differ from the current
  checkout's guard. That difference does not by itself prove the delivered
  data is incorrect; preparation must verify the inputs and address runtime
  compatibility without silently regenerating accepted plans.
- Copper Vale's existing plan is built in
  [copper-vale-seed-lifecycle.js](../src/model/copper-vale-seed-lifecycle.js)
  from a preview and repository data; its market expansion has a separate
  [density lifecycle](../src/model/copper-vale-market-density-lifecycle.js).
  There is currently no standalone Copper Vale startup package to copy.
  Packaging must assemble its reviewed data into the same external package
  location, including the applicable density data.
- Existing bulk and density runtime reconciliation expects particular
  checkpoint identities and placements. A new seed update must remain
  compatible with that runtime behavior or explicitly replace it; simply
  writing changed fields can otherwise make normal reads fail.

Do not treat historical deployment receipts as a current database inventory.
No database has been inspected for this plan.

## 3. Proposed package and startup behavior

The configured directory contains versioned ZIP packages. Each ZIP contains a
small manifest, seed data for the seed domains, and explicit field-policy
metadata. The manifest identifies
the package and its version, schema, components and content digests; digests
are generated and checked by tooling, never copied or pasted by the owner.
The directory is configured in each environment's local `.env` file, not
hard-coded to this machine. A missing, malformed or unsupported package is a
startup error.

Package preparation must combine the archived non-Sol delivery with the Sol,
NPC, Copper Vale and catalog inputs. The owner should not need to locate and
manually copy individual Copper Vale data files. The archive is an input, not
evidence that a complete runtime package has already been created.
Define a distinct filename pattern for complete versioned packages so the
existing input ZIP is not mistaken for one. The package's field-policy metadata
must not independently grant write permission to unreviewed fields.

Proposed sequence:

1. Connect to the explicitly configured MongoDB database; fail if unavailable.
2. Read and validate the manifest and compare package identity/version and
   manifest digest with the database's successful seed marker.
3. If they match, log that the package is current and continue without scanning
   or rewriting all seed records. This intentionally cannot detect later
   individual record deletion or corruption.
4. If they differ, validate the package content and policies, then check
   existing records for identity and ownership conflicts. A changed manifest
   under the same package version is an error, not a silent update. The fast
   path trusts the matching manifest and marker; it does not rehash every
   payload file and therefore cannot detect an altered payload with an
   unchanged manifest.
5. Apply needed catalog, system, celestial, market and NPC definitions in
   dependency order. Insert new records with required initial values; for
   existing records update only approved seed-managed field paths. Preserve
   existing gameplay fields and records absent from the new package.
6. Only after every required stage succeeds, write the successful package
   marker, hydrate runtime state as needed, and allow the server to listen.
   Log the version, progress/status of seed stages and any actionable failure
   without requiring an interactive approval or manually supplied hash.

**Owner decision:** select the highest semantic version, with each version
containing the complete definitions, and stop on a downgrade. Use semantic
version precedence, not string sorting. Define supported forward transitions
before implementation. An invalid highest version must not silently fall
back to an older one.

### Orbit corrections and snapshots

**Owner decision:** apply valid celestial orbit and market trajectory
corrections while preserving the existing stored position and snapshot epoch.
Navigation should use the new orbit/trajectory for calculations even if the
calculated position changes or appears to jump.

The preserved snapshot may describe the old model and cannot by itself prove
the new model's position. Current Sol navigation compares the snapshot
against the bundled orbit, and existing non-Sol checkpoint reconciliation also
compares placements exactly. The implementation must adapt those checks to
validate the updated model and its identity/relationships, rather than silently
accepting arbitrary mismatches or rewriting the snapshot. Test celestial and
market calculations and affected checkpoint reads after an update.

The known legacy placements are an explicit preservation exception, not proof
that their geometry is valid. Surface the known defects and retain those
placements; do not silently waive validation for unrelated or changed
placements. Reconcile this exception with the existing baseline and checkpoint
logic.

**Failure boundary:** the marker is not advanced after a failed update, but
writes made before the failure may remain. There is no automatic rollback,
resume, repair or guarantee that rerunning against a partially changed
database is safe. Stop and report the failure; the owner chooses how to
proceed, including a manual database reset if desired. Assume one development
server and no other seed/gameplay writer during startup; multi-server
coordination is out of scope.

The planned seed repository records owned identities in version-keyed,
per-system partitions and retains previously owned omitted identities. Only
partitions referenced by the successful marker are committed. This operational
inventory prevents adoption of unrelated records; it is not scientific
provenance or a separate owner-approval workflow.

### Existing databases

**Owner decision:** plan for a full development database reset before initial
deployment instead of building compatibility/adoption of old seed metadata.
A reset deletes players and gameplay data along with the seed data. The owner
decides whether and when to reset each environment. For this development
environment, the owner confirmed that they performed the reset themselves;
the implementation must not automatically reset any database.

A missing new marker is not proof that the database is empty. If legacy seed
data is present without the new marker, stop and explain that the planned
initial deployment requires a fresh database. Never automatically drop,
reset, migrate or overwrite existing data. Subsequent new-package versions
must preserve gameplay data according to the agreed field policies.

## 4. Field policy for owner review

**The listed field groups have been reviewed.** Rows explicitly marked as
owner decisions are agreed. Package inputs still need a full inventory;
unknown or unclassified fields are preserved on existing records and cannot
be changed by a seed update.

The proposed metadata distinguishes:

- **Identity:** locate and validate the record; never change identity on an
  existing record.
- **Seed-managed:** an explicitly approved field path may be updated when the
  package version changes.
- **Fill-missing:** a new seed may supply an absent value but does not replace
  an existing value. **Owner decision:** only absent or null values are
  missing; zero is an existing value.
- **Initial-only:** set when creating a record, not overwritten on an
  existing one.
- **Gameplay/preserve:** never overwrite during seeding.
- **Review:** not yet safe to classify; do not update until resolved.

Policies must be enforced at field-path level, including nested objects and
arrays. Do not replace an entire object or array when it contains both
seed-managed and gameplay fields. Required initial values still need to be
provided for a new record; that does not make those values reseedable.

### Celestial bodies

See the [celestial model](../src/db/models/celestial-model.js) and existing
[seed ownership logic](../src/model/celestial-seed-ownership.js).

| Field or group                                                                                         | Policy                 | Decision and notes                                                                                                                                                                                                                                                                                                                                                  |
| ------------------------------------------------------------------------------------------------------ | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`, `catalogId`, `catalogIdentity`, `spatial.solarSystemId`                                          | Identity               | **Owner decision:** immutable on an existing body; stop on conflicts.                                                                                                                                                                                                                                                                                               |
| `spatial.positionKm`, `spatial.epochMs`                                                                | Gameplay/preserve      | **Owner decision:** do not reseed the live position/snapshot of an existing body. Initial position for a new body is still required.                                                                                                                                                                                                                                |
| `spatial.frame`                                                                                        | Identity/preserve      | **Owner decision:** keep the existing frame; a seed must not request a different one. The current schema supports only the system's barycentric frame.                                                                                                                                                                                                              |
| `motion`                                                                                               | Gameplay/preserve      | **Owner decision:** do not overwrite existing motion on seed updates. Asteroid and comet movement can change through gameplay; large bodies receive only an initial seed value.                                                                                                                                                                                     |
| `orbitalElements`                                                                                      | Seed-managed           | **Owner decision:** apply valid source corrections, including nested `circumbinary` and `circumbinaryStarIds`; preserve the existing position/snapshot and use the new orbit for navigation even if the calculated position changes.                                                                                                                                |
| `parentBodyId`                                                                                         | Seed-managed           | **Owner decision:** allow source updates to celestial parent relationships. This does not set policy for ships, which are separate records. Validate the resulting relationship and orbit.                                                                                                                                                                          |
| `displayName`, `bodyType`, `surfaceArchetype`                                                          | Seed-managed           | **Owner decision:** source changes may update these fields, including names of planets, moons and other celestial types. Existing protected-name logic must be reconciled with this decision.                                                                                                                                                                       |
| `physicalCatalog`, `spectralClass`, `luminositySolar`, `physical`                                      | Fill-missing           | **Owner decision:** add missing source facts and physical estimates without replacing existing values.                                                                                                                                                                                                                                                              |
| `composition`, `observability`, `state`                                                                | Gameplay/preserve      | **Owner decision:** initialize on creation and preserve later gameplay changes.                                                                                                                                                                                                                                                                                     |
| `destroyedAt`, `destroyedReason`, `debrisSeed`, `debris`                                               | Gameplay/preserve      | **Owner decision:** preserve destruction and debris history.                                                                                                                                                                                                                                                                                                        |
| `createdAt`, `sourceScanId`, `createdByCharacterId`, `missionId`, `missionInstanceId`                  | Initial-only/preserve  | **Owner decision:** do not rewrite creation or gameplay provenance on an existing body.                                                                                                                                                                                                                                                                             |
| `updatedAt`                                                                                            | Seed-managed timestamp | **Owner decision:** advance when a seed actually changes an existing body; otherwise leave it alone.                                                                                                                                                                                                                                                                |
| `universeMetadata.generation.seedKey`, catalog identity assignments                                    | Identity               | **Owner decision:** preserve durable generation identity; reject incompatible changes.                                                                                                                                                                                                                                                                              |
| `universeMetadata.provenance`, `universeMetadata.naming`                                               | Seed-managed           | **Owner decision:** update the existing source and naming metadata from the complete package, including `fieldSources`; do not add a separate tracking system. The package is authoritative even when it omits previous source entries. Preserve required scientific attribution and validate metadata; reconcile protected-name behavior with the new name policy. |
| `universeMetadata.schemaVersion`                                                                       | Validated format       | **Owner decision:** retain unless a supported format change actually updates the metadata; stop on incompatible formats.                                                                                                                                                                                                                                            |
| `universeMetadata.lifecycle`                                                                           | Gameplay/preserve      | **Owner decision:** preserve lifecycle and retirement history.                                                                                                                                                                                                                                                                                                      |
| `universeMetadata.resourceProfile`                                                                     | Seed-managed           | **Owner decision:** source updates may change the profile; preserve gameplay depletion and other mutable gameplay data.                                                                                                                                                                                                                                             |
| `universeMetadata.population`                                                                          | Seed-managed/identity  | **Owner decision:** allow source updates while preserving population identity. Validate host and population relationships.                                                                                                                                                                                                                                          |
| `universeMetadata.generation.generatorVersion`, `universeMetadata.generation.sourceSha256`             | Initial-only/preserve  | **Owner decision:** retain original generation details; do not add a separate tracking system.                                                                                                                                                                                                                                                                      |
| `catalogSource`, `catalogName`, `approximateFields`                                                    | Seed-managed           | **Owner decision:** update source metadata when relevant seed facts change; do not overwrite existing fill-missing-only facts.                                                                                                                                                                                                                                      |
| `status`, `controversial`, `circumbinary`, `circumbinaryStarIds`, `systemRole`                         | Seed-managed           | **Owner decision:** allow source updates while validating system relationships.                                                                                                                                                                                                                                                                                     |
| `hygId`, `hipId`, `hdId`, `catalogIds`                                                                 | Fill-missing           | **Owner decision:** fill missing external identifiers without replacing existing IDs. Existing catalog identity assignments remain immutable.                                                                                                                                                                                                                       |
| `isCatalogBody`                                                                                        | Identity               | **Owner decision:** preserve the existing ownership flag; stop on conflicts.                                                                                                                                                                                                                                                                                        |
| `clusterId`, `clusterCenterKm`, `localOffsetKm`, `distanceFromClusterCenterKm`                         | Initial-only/preserve  | **Owner decision:** preserve existing cluster information.                                                                                                                                                                                                                                                                                                          |
| `externalObjectDescriptor`                                                                             | Fill-missing           | **Owner decision:** fill missing descriptor values without replacing existing ones.                                                                                                                                                                                                                                                                                 |
| `visualization`, `atmosphere`, `discovery`, `magnitudes`, `blackHoleProperties`, `rings`, `planetType` | Fill-missing           | **Owner decision:** fill missing source facts only; preserve existing values, including star colors. Do not replace populated objects wholesale.                                                                                                                                                                                                                    |

For the later planet subtype update, the owner expanded the fill-missing
`planetType` policy to permit explicitly labeled modeled classifications,
while preserving populated values. A conflicting populated type and incoming
type provenance fail closed. See the [subtype plan](subtype-provenance-2026-12-8.md).

### Markets

See the [market model](../src/db/models/market-model.js) and
[market seed definitions](../src/model/solar-system-market-seed.js).

| Field or group                                                                           | Policy                | Decision and notes                                                                                                                                                                                                                    |
| ---------------------------------------------------------------------------------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `marketId`, `solarSystemId`                                                              | Identity              | **Owner decision:** immutable; reject cross-system or unowned collisions.                                                                                                                                                             |
| `marketName`, `siteName`                                                                 | Seed-managed          | **Owner decision:** allow source updates.                                                                                                                                                                                             |
| `siteType`, `parentCelestialBodyId`, `stationPlacement`, `trajectory`                    | Seed-managed          | **Owner decision:** apply valid source updates with relationship and geometry checks. Preserve the snapshot and use the new trajectory even if the calculated position changes.                                                       |
| `spatial.positionKm`, `spatial.epochMs`, `spatial.frame`, `spatial.solarSystemId`        | Gameplay/preserve     | **Owner decision:** preserve the existing live snapshot and coordinate reference.                                                                                                                                                     |
| `isStarterMarket`, `priceMultiplier`, `driftPercentPerHour`, `restockIntervalMinutes`    | Seed-managed          | **Owner decision:** allow source updates to settings.                                                                                                                                                                                 |
| `inventory[*].stock`, `lastRestockAt`, `ledger`, `shipListings`                          | Gameplay/preserve     | **Owner decision:** preserve existing stock, restock history, transactions and ship-sale state. Initialize only for new markets.                                                                                                      |
| `inventory[*].itemId`, `maxStock`, `restockPerInterval`, `marketCanBuy`, `marketCanSell` | Identity/seed-managed | **Owner decision:** update item settings without overwriting stock; stop on incompatible values. Add newly seeded items with initial stock and settings; retain entries omitted from a later seed. Never replace the whole inventory. |
| `provenance.origin`, `provenance.policyVersion`                                          | Seed-managed          | **Owner decision:** persist and update these source fields without overwriting unclassified nested fields.                                                                                                                            |

### NPCs

See the [NPC seed definitions](../src/model/solar-system-npc-seed.js),
[NPC bust model](../src/db/models/npc-bust-model.js) and
[NPC owner persistence](../src/db/service/npc-seed-state-service.js).
An NPC currently spans bust and owner state; both must be considered.

| Field or group                                        | Policy                 | Decision and notes                                                                                                                                     |
| ----------------------------------------------------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `npcId`, `solarSystemId`                              | Identity               | **Owner decision:** immutable; stop on conflicts.                                                                                                      |
| `marketId`                                            | Seed-managed           | **Owner decision:** allow source updates to the association, validating the target market.                                                             |
| `name`, `marketName`, `locationName`                  | Seed-managed           | **Owner decision:** allow source updates; keep duplicated market labels consistent.                                                                    |
| `deterministicSeed`, `descriptor`, `appliedOverrides` | Seed-managed           | **Owner decision:** allow source updates to NPC appearance.                                                                                            |
| `credits.current`                                     | Gameplay/preserve      | **Owner decision:** initialize on creation and preserve the existing current balance.                                                                  |
| `credits.seeded`, `credits.variableRange`             | Seed-managed           | **Owner decision:** allow seed updates, preserve current credits and stop if a new range is incompatible; never clamp or reset the balance implicitly. |
| `seededAt`, bust `createdAt`                          | Initial-only/preserve  | **Owner decision:** preserve creation and initial seed timestamps.                                                                                     |
| Owner and bust `updatedAt`                            | Seed-managed timestamp | **Owner decision:** advance when the relevant existing record actually changes due to seeding.                                                         |

Field review must also inventory package fields not listed above. Unsupported
or unclassified data must not acquire update permission by default.

### Star catalog and solar-system registry

These are separate reference records from celestial bodies; see the
[star model](../src/db/models/star-model.js) and
[system model](../src/db/models/solar-system-model.js).
Catalog `positionPc` represents a position between systems, not a live local
position snapshot. Apply fill-missing per field: existing zeros, including
zero coordinates, are values, not missing data.

| Field or group                                                                                                         | Policy                       | Decision and notes                                                                                                                                                                                             |
| ---------------------------------------------------------------------------------------------------------------------- | ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Star `starId`, `systemId`; system `id`                                                                                 | Identity                     | **Owner decision:** immutable; stop on conflicts.                                                                                                                                                              |
| Star mass, radius, luminosity, spectral class/type/subclass, color, color index and apparent/absolute magnitude        | Fill-missing                 | **Owner decision:** fill missing values only; preserve existing colors, brightness and other values.                                                                                                           |
| Star `raHours`, `decDeg`, `positionPc`, `distanceParsec`; system `positionPc`, `distanceParsec`                        | Fill-missing                 | **Owner decision:** fill missing catalog coordinates and distances only.                                                                                                                                       |
| Star `properName`; system `displayName`, `settlementName`, `aliases`                                                   | Seed-managed                 | **Owner decision:** allow source updates.                                                                                                                                                                      |
| Star `systemRole`                                                                                                      | Seed-managed                 | **Owner decision:** update from the package and reconcile the primary-star summary.                                                                                                                            |
| System body/star counts, `primaryStar` summary and `searchTerms`                                                       | Derived/reconciled           | **Owner decision:** reconcile counts from applicable seeded and retained data; derive search terms and primary-star summary from resulting names and retained star facts.                                      |
| Star `hygId`, `hipId`, `hdId`; system `hygSystemId`                                                                    | Fill-missing                 | **Owner decision:** fill missing external identifiers only.                                                                                                                                                    |
| Catalog source, catalog name and approximation flags; system `isMultiStar`, `declaredStarCount`, `catalogSnapshotDate` | Seed-managed                 | **Owner decision:** allow source metadata updates; reconcile calculated counts separately.                                                                                                                     |
| `generationSeed`                                                                                                       | Identity/preserve            | **Owner decision:** preserve the existing value and stop on conflicting non-null values. The current generator derives its input from star data or an explicit argument rather than reading this stored field. |
| `createdAt`, `seededAt`; `updatedAt`, `seedVersion`                                                                    | Initial-only / seed metadata | **Owner decision:** preserve creation/initial seed timestamps; update change/version metadata when needed.                                                                                                     |

Star/system read handlers currently use repository-backed caches; they must
read data consistent with the selected package, not an independent catalog.
Inventory and classify any remaining fields before implementation.

## 5. Implementation progress

### Phase 1: field and package review

- [x] Record owner decisions for the field groups listed in Section 4.
- [x] Decide how orbit and trajectory corrections interact with preserved snapshots.
- [x] Decide that complete packages supply the authoritative existing source
      metadata, including `fieldSources`, even if earlier entries are omitted.
- [ ] Resolve implementation details for navigation and checkpoint validation,
      source metadata validity and mixed arrays without changing those decisions.
- [x] Inventory archived non-Sol bulk and density top-level field names;
      sample nested array fields.
- [ ] Inventory Sol, Copper Vale, NPC, star catalog and system registry source
      data and remaining nested fields; define complete package coverage and
      any exclusions explicitly.
- [x] Decide to include existing authored/approved NPC seed data only.
- [x] Decide on manual package distribution to each environment.
- [x] Record initial star catalog and system registry field policies.
- [ ] Classify remaining catalog/registry fields during the source inventory.
- [x] Define the manifest, package schema, field-policy metadata, version
      transition rules and per-environment directory configuration.
- [x] Decide to plan initial deployment for a fresh development database
      instead of implementing legacy seed-state adoption.
- [x] Review a proposed package before enabling any database writes. The owner
      approved the complete-policy v1.0.0 candidate for use once integration
      is ready.

### Phase 2: package and coordinator

- Offline preparation has produced a separate `seed-package-v1.0.0.zip`
  candidate in session storage with the reviewed field-policy metadata. It
  includes 4,845 system records, 125,758 celestial bodies and 20,177 markets,
  including the preserved legacy placements. The owner approved this
  candidate, which is installed in this environment's seed directory.
- Offline checks verified delivery and component hashes, linked plan hashes,
  catalog/body identity and universe relationships, initial station
  periapsis versus host radius, and Mongo model validation. These checks do
  not establish general orbital clearance or runtime compatibility.
- The package uses a fixed epoch when building initial values. The Mongo
  adapter initializes new market restock/listing and NPC creation timestamps
  at insertion time; it preserves existing timestamps and packaged
  orbital/snapshot reference epochs.
- Package-mode catalog reads use persisted records; package-mode system and
  market reads do not lazily synthesize missing seed records. Startup invokes
  the coordinator before listening and fails on MongoDB or seed errors.
- Market stock and ledger updates now write to MongoDB, and ship purchases
  use the existing Mongo reservation/completion path. Stock writes conditionally
  check the prior inventory and restock state; requested-time restock reads
  are projections, not writes. Mock tests cover a purchase and reload, a
  conflict and non-mutating projections. A live Mongo stock change was
  read back and restored; a stale conditional write was rejected.
  Cross-document trades are not atomic; failed operations can require manual
  reconciliation.
- A record-field inventory identified market provenance, star
  `systemRole`, and circumbinary orbit fields; the owner classified these as
  seed-managed. The coordinator requires complete policy metadata to exactly
  match the locally reviewed update permissions.
- Offline repository preflight exposed a Mongo casting omission in ship
  listing starter-inventory tiers. The market model now retains those tiers;
  repository mock tests cover preflight, updates, retained records and
  marker-last failures. Full-candidate preflight passed against empty offline
  models using the candidate's actual complete policy.
- [x] Build repeatable package preparation/validation from the accepted
      inputs; address archive/source guard drift and retain reusable packaging
      and verification tools.
- [x] Implement a successful-version marker and the unchanged fast path.
- [x] Implement explicit field-path updates and new-record initialization,
      ordering catalog/system prerequisites and bodies before markets and
      NPCs, with conflict errors.
- [x] Integrate with startup before listening; require MongoDB and fail on
      seed errors. Remove or adapt conflicting startup/lazy seed paths and
      fallback behavior for this workflow.
- [ ] Ensure runtime reconciliation and caches agree with the resulting
      persisted data; do not bypass protected identity checks.
- [x] Align star/system read handlers with the selected package and report
      startup status and progress through the seeding stages. Validation,
      preflight, application and ownership partitions report completed
      files or records starting at 0%, then at 10% milestones; small categories
      can skip milestones and empty categories report only 0%.

### Phase 3: validation and handoff

- [x] Test the existing reset development database at
      `mongodb://localhost:27017/solid-train` and a second startup with no seed
      writes. The first startup committed v1.0.0, returned a healthy endpoint,
      and contained 4,845 systems, 5,331 stars, 125,758 bodies and 20,177
      markets. Command monitoring found no seed writes during unchanged
      startup; Sol body, market and NPC reads succeeded. No isolated database
      was used.
- [ ] Test a new version that adds records and changes approved fields while
      preserving position, stock, ledger, NPC credits and player data.
  - [x] As a narrower first trial, upgrade 1.0.0 to 1.0.1 and add Sal's owner
        and bust. The broader changed-field and preservation tests remain open.
- [ ] Test orbit and trajectory updates against preserved snapshots: runtime
      calculations use the new model and checkpoint validation remains sound.
- [ ] Test fill-missing behavior for absent and null values, preserving
      existing values including zero; validate metadata and relationships.
- [ ] Test authoritative package source metadata and required attribution,
      plus star/system reads, derived counts and retained omitted records.
- [ ] Test adding and retaining inventory entries, including incompatible
      new stock limits or NPC credit ranges without clamping gameplay values.
- [ ] Test removed package records are retained and same-version altered
      manifests, invalid packages, ownership conflicts and Mongo/seed errors
      stop startup without advancing the success marker.
- [ ] Test against representative existing and protected checkpoint fixtures,
      including current runtime reads after an allowed change; stop rather than
      adopt legacy seed state on initial deployment.
- [x] Document package installation, configuration, version updates, failure
      messages and the owner's optional manual reset procedure.

### Session closeout: 2026-11-28

At this handoff, implementation and development validation were sufficient to
begin live gameplay testing, not production deployment. No real newer-version
upgrade had yet been performed; see the later 1.0.1 closeout below. Broader
gameplay and navigation validation remains outstanding.

- The owner ran an unchanged startup and then a clean full reseed. The latter
  committed v1.0.0 at `2026-11-29T04:03:36.266Z`, with 4,845 ownership
  partitions, 4,845 systems, 5,331 stars, 125,758 bodies and 20,177 markets.
- Progress starts at 0% for each tracked category, then reports completed work
  at 10% milestones. Failed records do not advance progress. These are
  category percentages, not an overall startup percentage; 100% on delivery
  files does not certify later linkage/schema validation or the final commit.
  Unchanged startup logs `Package 1.0.0 is current` without seeding progress.
- The startup Mongoose deprecation warning came from navigation-clock
  checkpoint persistence. Its update now uses `returnDocument: 'after'`
  instead of `new: true`, preserving the returned updated value.
- Read-only size comparison explained the smaller fresh database. Fresh
  logical data was approximately 676 MB, including 12 MB of game state.
  The restored backup showed approximately 1.14 GB, including 530 MB of game
  state: 4,843 legacy bulk checkpoints occupied about 511 MB and 4,843
  density checkpoints about 19 MB. The new seeder does not reproduce those
  large legacy checkpoints.
- Every one of the package's 125,758 body IDs was present in the restored
  backup. Its additional 30 bodies were non-catalog First Target gameplay
  asteroids in Sol: ten initial targets and twenty `sample-a` records.
  The owner confirmed these are gameplay information, not missing seed data.
- **Database at this historical handoff:** the owner had restored the legacy
  backup for comparison. It had no `stellar-seed-successful-v1` marker and was
  not ready for startup under the new coordinator. No migration, deletion or
  further restore was performed by the assistant at that handoff. This was
  superseded by the 1.0.1 trial documented below.

Validation performed:

- `node --test test\seed-startup-coordinator.test.js test\seed-mongo-repository.test.js test\seed-delivery-validation.test.js test\seed-schema-validation.test.js test\seed-components-validation.test.js`
  passed: 42 tests; the optional full-candidate preflight test was skipped.
- After adding 0% progress,
  `node --test test\seed-startup-coordinator.test.js test\seed-mongo-repository.test.js test\seed-delivery-validation.test.js`
  passed: 36 tests; the optional full-candidate test was skipped.
- `node --test --test-name-pattern="startServer (requires|seeds|stops|does not seed)" test\server.test.js`
  passed: five startup integration/failure tests.
- `node --test --test-name-pattern="clock checkpoint" test\db-service-core.test.js`
  passed: updated-value and deprecation-warning regression test.
- `npm run typecheck` and targeted ESLint checks passed after the code changes.
  Earlier validation also covered Python package preparation, market
  persistence and full-candidate offline preflight.
- The full server test file was stopped prematurely during an earlier run.
  The owner clarified that it was slow, not hung; a complete pass is not
  claimed. No production-readiness or live higher-version upgrade was claimed
  at that handoff.

Manual clean-reseed procedure:

1. Stop Forge and Nova before resetting the database.
2. Back up any accounts, characters and gameplay data that should be kept.
3. The owner manually drops only the intended development database. A full
   drop removes gameplay data too; deleting just the marker is insufficient.
4. Leave the approved complete ZIP in `SEED_PACKAGE_DIRECTORY`, then run
   `npm run start`. Wait for the successful package message and listening
   message. No SHA entry or package-version change is needed for an empty DB.

### Session closeout: 2026-11-29, first 1.0.1 upgrade

The owner chose Sal Rosenwood as the owner of Ares Orbital Shipyard
(`sol-mars-orbit`), using existing NPC owner and bust fields. The trial focused
on loading Sal through a complete 1.0.1 package while preserving Elias and
gameplay data and retaining the coordinator's existing safeguards.

Offline preparation subsequently added Sal to the authored Sol NPC definitions
and built a complete 1.0.1 candidate in session storage, outside the active
seed directory. Digest verification passed. Compared with the installed
1.0.0 package, only the NPC component differs: Sal's owner and bust were
added, and the existing owner and bust are unchanged. This package comparison
does not establish which writes the current database will need.

Validation before installation:

- `node --test test\solar-system-npc-seed.test.js test\npc-seeding-context.test.js test\context-bootstrap-service.test.js test\seed-package-components.test.js test\seed-startup-coordinator.test.js test\seed-mongo-repository.test.js`
  passed: 69 tests; the optional full-candidate preflight was skipped. A mock
  upgrade added Sal while retaining existing market and owner data.
- Targeted ESLint and `npm run typecheck` passed. Package verification passed
  for all 14 components.

The owner then authorized the live trial. With Forge stopped, a read-only
check confirmed the 1.0.0 marker matched the installed package and that Mars
had no owner. The verified 1.0.1 package was installed and startup reported
a successful apply at 2026-11-29T23:08:34Z; the health endpoint returned 200.
The successful marker matches 1.0.1, and Sal's owner and bust are present.
Before-and-after hashes of the Mars market and Elias owner records matched.
The startup logged 4,845 new ownership partitions; seed-write monitoring and
an unchanged 1.0.1 restart were not performed, and these checks do not prove
preservation of every gameplay record. Forge was left running. At this
handoff, both 1.0.0 and 1.0.1 packages were installed in the configured seed
directory, and the database marker was 1.0.1; no reset was performed. This one
startup took approximately 5 minutes 23 seconds from package validation to
the successful-apply log, not a performance guarantee.

**Future work:** review the cost and semantics of comparing a complete new
package with the current database. The current coordinator compares against
MongoDB, not every intervening package; it can also reconcile seed-managed
database differences unrelated to a change between package versions. Its
successful marker records a completed apply, not proof that every record
remains unchanged. Decide whether future updates should instead apply a
version-to-version delta, how to handle database drift and conflicts, and how
to preserve safety when versions are skipped. Measure before choosing an
optimization; no performance result or alternative design is approved yet.
Complete packages allow skipping intermediate versions.

### Session closeout: 2026-12-08, local Sol v1.0.2 refresh

The owner deferred GitHub release packaging and chose a local-only Sol update.
The current local active seed directory is
`D:\at-template\artifacts\solid-train\seed`; earlier paths in this document
describe historical environments. The staging directory is the sibling
`seed-staging`.

Complete package v1.0.2 was built from v1.0.1, validated offline, and copied
atomically to the active directory with checksum verification. Only the Sol
and MPC attribution components changed. Other components, Sol markets,
existing Sol body identities and both preceding package files were preserved.
The package adds 12 comets and updates 115 MPC records; JPL satellites are
unchanged. The owner subsequently confirmed correct seeding of new comet
`sol-comet-c-2026-b4-swan-ck26b040` after their startup trial. This targeted
confirmation does not establish database-wide preservation or independently
verify the successful package marker.

See [Sol package details and exact validation evidence](./sol-catalog-data.md#local-v102-refresh-2026-12-08)
and the [reusable local refresh prompt](./sol-refresh-prompt-2026-12-08.md).
The GitHub Sol workflow was disabled manually. Its unfinished package/release
integration and version-reservation helper/tests were removed; the original
snapshot-only workflow definition remains. The local offline package validator
is retained. No release was published or version tag reserved. A
public-safe complete input baseline remains future work; the current archive
must not be published unchanged because it includes operational target data.

## 6. Out of scope

Production deployment, automatic rollback/resume after interruption, automated
database deletion, syncing players or live gameplay across environments,
automatic deletion of retired seed records, benchmark targets and a general
multi-writer seeding service are not part of this plan.
