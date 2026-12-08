# Celestial appearance subtypes and provenance plan

Date: 2026-12-08

Status: **Closed for this session; remaining verification handed off.**
The owner performed the local v1.0.4 deployment. Local readback is partial;
Nova, gameplay preservation, and future-deployment safety will be addressed
in a different session. Further deployment or database changes remain separate
decisions; local verification does not establish safety elsewhere.

## 1. Goal and owner direction

Use the existing `surfaceArchetype` as the renderer-facing appearance subtype.
This seed version changes classification and provenance **only for planets**;
other body types remain unchanged in the complete package. For planets, track
why an appearance was chosen where historical evidence is available.
Ground choices in available scientific information; where observations are
insufficient, use plausible, explicitly modeled or procedurally generated
game-world choices. Do not present invented bodies, appearance, composition, or
habitability as observed facts.

`bodyType` remains the canonical body category. `surfaceArchetype` is an
appearance input, not a scientific classification or proof of composition.
`planetType` is an independent physical-category field, not an alias of
appearance. The owner wants it populated even before a gameplay use is defined,
using clearly labeled modeled estimates when evidence is insufficient. Preserve
unknown underlying measurements and never present estimates as observations.
Update the OpenAPI contract without backward-compatibility support; Nova will
take an explicit step to consume the changed contract. Actual Nova renderer
behavior and coverage still need verification.

The complete package still covers stars, black holes, planets, dwarf planets,
moons, asteroids, trans-Neptunian objects (TNOs), and comets, but new
classification and provenance work is limited to planets. Rings are
properties, and belts and reservoirs are population descriptors, not extra
body types. Player-created bodies are not seed definitions and must not be
included in the seed package or overwritten by it.

Every new seed version is a **complete package** containing all seed-defined
bodies, not only changed records. Preserve existing entities and gameplay data
when the package is applied; player-created bodies and other gameplay state
are not reconstructed from a seed package.

### Decisions and open questions

| Item | Status | Direction or decision needed |
| --- | --- | --- |
| Renderer-facing subtype | Owner direction | Use existing `surfaceArchetype`; do not introduce a duplicate appearance subtype. |
| Classification and provenance scope | Owner direction | Planets only for this version; keep all other body definitions unchanged in the complete package. |
| Evidence and invention | Owner direction | Use scientific evidence where available and invent plausibly where needed; distinguish both in provenance. |
| Seed version and scope | Owner direction | Create the next complete seed version after plan review; include all seed-defined bodies, preserve existing entities and gameplay data. |
| Sequence | Owner direction | Review this plan first, then proceed directly to implementation and package creation; do not treat package creation as database application. |
| Appearance and scientific classification | Existing contract | Keep them distinct; a modeled appearance is not an observed physical claim. |
| `planetType` | Owner direction | Retain a separate physical category and plan to populate missing values; use evidence where available and clearly labeled modeled estimates otherwise. Its future gameplay use is unknown. Do not copy appearance as a default. |
| Physical-category families | Owner direction | Use existing strings `rocky`, `sub-neptune`, `ice-giant`, and `gas-giant` for new terrestrial-like, sub-Neptune-like, ice-giant-like, and gas-giant-like assignments. |
| Existing detailed `planetType` values | Owner direction | Retain them in this version and support them in the new contract; do not reclassify populated values. This is support for current data, not an old-contract compatibility shim. |
| Physical-category boundaries | Owner direction | Reuse existing appearance thresholds where possible, after reviewing their suitability for the independent physical families; document deviations and modeled assumptions. |
| Unclassifiable planets | Owner direction | Use an explicit `unclassified` value and record the reason. It is an exception status, not a fifth physical family; verify consumer compatibility. |
| `planetType` rules | Implemented | See the candidate policy and limitations in Section 6. Existing classifications remain unchanged. |
| Provenance storage | Owner direction | Reuse existing metadata, extending the contract only where necessary; do not introduce a separate tracking system. |
| Contract and Nova | Owner direction | Update OpenAPI without backward-compatibility support. Nova takes an explicit step to consume the changed contract; no compatibility shims for old contracts. |
| Player-facing provenance | Owner direction | No new UI in this version. Store provenance; update the API contract as required by the later contract decision. |
| Appearance changes for existing bodies | Owner direction | Preserve all existing appearances in this seed version. |
| Unrecoverable historical appearance provenance | Owner direction | Preserve the appearance and mark its original reason unknown; do not make a new appearance assessment. Never invent original generation evidence. |
| Player-created bodies | Owner direction | Exclude them from seed definitions and preserve existing records. Defer provenance for future gameplay-created bodies. |
| Detailed model rules | Implemented for candidate | Radius-based modeled families and curated Sol exceptions are documented below; no new occurrence distribution is introduced. |
| Nova consumption | Pending verification | Verify actual renderer use and arrange Nova's explicit adoption of the updated contract; do not infer client support from Forge alone. |

## 2. Baseline: read-only local database

Measured 2026-12-08 at approximately 15:34 UTC against the owner's local
`solid-train` database. These are stored records, not estimates of actual
astronomical populations; the reads were not a transactional snapshot.

| Metric | Baseline |
| --- | ---: |
| Registered systems | 4,845 |
| Seed-owned bodies (`createdByCharacterId = system-catalog`) | 125,770 |
| Seed-owned bodies with missing/null `surfaceArchetype` | 0 |
| Seed-owned planets | 25,746 |
| Planets with missing/null `planetType` | 19,290 |
| Of those: bulk hypothetical / science-v2 pilot / Sol | 19,278 / 4 / 8 |
| Planets with existing detailed values outside the four selected families | 2,916 |
| Non-seed bodies excluded from that census | 10 player-created asteroids |

All 19,290 missing planet subtypes are stored as null, not missing fields.
The bulk and pilot body builder writes an appearance but does not set
`planetType`; the Sol catalog conversion writes null when no subtype is
provided. Proxima Centauri d demonstrates why the two fields are not
interchangeable: its `planetType` is `rocky` and its appearance is `lava`.
The 19,290 count is therefore a **`planetType` coverage issue**, not 19,290
missing renderer appearances.

`surfaceArchetype` presence alone does not establish scientific validity,
renderer support, or field-level provenance. Prior reports grouped by
`universeMetadata.provenance.origin`; an absent origin is unknown, not evidence
that a body is observed or lacks all other source information. Measure
field-specific coverage separately.

Relevant sources of current behavior:

- [Celestial contract](celestial-body-contract.md) and
  [classification rules](../src/model/celestial-body-upsert.js).
- [Bulk generator](../scripts/lib/non-sol-bulk-generator.js),
  [expanded candidate generator](../src/model/non-sol-expanded-augmentation.js),
  and [hypothetical body builder](../src/model/non-sol-augmentation.js).
- [Sol catalog](../src/model/sol-system-catalog.js),
  [catalog-to-body conversion](../src/model/solar-system-celestial-seed.js), and
  [exoplanet classification](../src/model/exoplanet-system-generator.js).
- [Existing universe metadata schema](../api/schemas/celestial-universe-metadata.schema.json)
  and [validation](../src/model/celestial-universe-metadata.js).
- [Seed field ownership decisions](seeding-simplification-2026-11-28.md) and
  [accepted non-Sol seed plan](seed-non-Sol-systems-2026-11-07.md).

The original seed policy described `planetType` as fill-missing source facts.
The owner expanded it to permit labeled modeled categories where evidence is
insufficient. The implementation preserves populated values and does not
represent estimates as observed facts.

### Complete seed-package version baseline

The local active package directory contained `seed-package-v1.0.0.zip`,
`seed-package-v1.0.1.zip`, and `seed-package-v1.0.2.zip` on 2026-12-08.
Read-only verification of v1.0.2 confirmed package ID `stellar-universe`,
manifest version `1.0.2`, and all 14 component digests. The
[Sol refresh record](sol-catalog-data.md#local-v102-refresh-2026-12-08)
documents its prior offline validation and limited owner-reported startup
check; neither proves preservation of the entire current database.

At planning time, v1.0.3 was the next local candidate based on v1.0.2. The
owner later moved v1.0.3 and v1.0.4 to the active directory and applied
v1.0.4; see Section 6. Before any future build, recheck used versions and the
baseline's integrity, choose a higher unused semantic version, and never
replace an existing package or reuse its version. Package versions are distinct
from generator policy versions and per-system or historical frozen-manifest
versions.

The complete package includes Sol, Copper Vale, the non-Sol delivery, catalogs,
markets, NPCs, field policy and attribution. Preserve unrelated components
from the selected baseline unless a reviewed change requires otherwise; retain
all previously accepted seed body identities and report intentional additions
or definition changes. Existing database-only and player-created entities
are preserved by update policy, not copied from live gameplay into the package.

## 3. Scientific and gameplay principles

1. **Start with the individual system and body.** Use verified catalog
   identity, source/version, relevant observations, uncertainties, stellar
   properties, existing bodies, orbital context, and known constraints.
   HYG supplies stellar catalog information; it does not by itself identify
   a system's complete planetary population.
2. **Distinguish source evidence from game decisions.** A reported radius,
   an estimated radius, a generated planet, and its visual appearance are
   separate claims. Unknown measurements stay unknown; generated properties
   must not be written back as observations.
3. **Model conditionally, not uniformly.** Any distribution needs a documented
   population, host and orbital applicability, survey selection/completeness,
   uncertainty, and an explicit game-design adjustment. A measured occurrence
   rate is not proof that a particular system has a particular body.
4. **Avoid false precision.** Mass and radius do not uniquely establish
   interior or surface composition. A temperature proxy is not proof of
   oceans, lava, atmospheres, or habitability. If observations do not resolve
   a claim, keep the claim unknown even when a playable appearance is chosen.
5. **Use deterministic, versioned procedural choices** for cases requiring
   invention, with independent per-body/per-purpose random streams. Record
   the applicable policy, inputs, seed identity and source digest where these
   genuinely exist; the same approved inputs should reproduce the same result.
6. **Preserve continuity.** Preserve all existing appearances in this version,
   along with identities, names, orbits, gameplay state and player history.
   Any intended variation or future additions require a separate approved
   plan; representative asteroid/comet records are not literal population
   totals.

Reference starting points, not approval of any new model or thresholds:

- [HYG catalog field documentation](https://github.com/astronexus/HYG-Database/blob/main/hyg/README.md)
  describes stellar inputs and identifiers.
- [Chen and Kipping (2017)](https://arxiv.org/abs/1603.08614) is a probabilistic
  mass-radius forecasting model, not an occurrence survey or proof of surface
  composition. The existing generator uses a simplified implementation.
- [Otegi et al. (2021)](https://arxiv.org/abs/2006.12353) discusses
  observational/model uncertainty and degeneracy in inferred planet interiors.
- The [non-Sol plan's source audit](seed-non-Sol-systems-2026-11-07.md)
  already documents occurrence domains, selection effects and the remaining
  uncertainty gaps for moons and minor bodies. Reuse that work; do not treat
  uncalibrated game budgets as observed rates.

## 4. Decision rules and body-type reference

The planet rule is in scope for this version. Other rows are reference for
preserving the complete package, not instructions to classify, add provenance
to, or rewrite non-planet bodies. These are design rules to review, not new
enums or approved generation algorithms. Start with the compatible values in
the [current backend classification](../src/model/celestial-body-upsert.js);
validate the live contract and Nova coverage rather than relying on an old
rendering table.

| Body type | Current appearance choices | Evidence and provisional approach |
| --- | --- | --- |
| Star | `star` | Keep `star`; use sourced spectral class and stellar properties for any supported visual details. Label synthesized companions and inferred stellar properties as modeled; do not invent a known spectral class. |
| Black hole | `black-hole` | Keep explicit classification and appearance; use individually sourced or reviewed properties. Do not infer one from a star or add new black-hole systems under this plan. |
| Planet | `rocky`, `lava`, `ocean`, `gas-giant`, `ice-giant`, `super-earth`, `sub-neptune`, `hot-neptune`, `hot-jupiter`, `super-jupiter` | Use curated facts and vetted catalog inputs where available; derive an appearance from a documented, applicable model or a deterministic gameplay policy otherwise. Independently populate the physical category using evidence or an explicitly labeled model. Treat appearance labels as visual choices, not direct evidence of surface or composition. |
| Dwarf planet | `rocky`, `icy-moon` | Use existing identity and source facts; otherwise choose a supported modeled appearance using contextual constraints, not a universal ice assumption. Do not infer dwarf status solely from appearance. |
| Moon | `rocky-moon`, `icy-moon`, `lava` | Consider available observations and parent/orbit context; generated tidal or volatile characteristics require a reviewed model. Do not claim liquid or volcanic activity from proximity alone. |
| Asteroid | `asteroid` | Keep the supported appearance; use separately sourced or generated material/resource information only with its own provenance. A representative record does not establish reservoir size. |
| TNO | `icy-moon` | Keep the existing compatible appearance unless an approved contract/renderer change adds alternatives. Do not infer measured surface composition from the appearance label. |
| Comet | `asteroid` | Keep the existing compatible appearance unless an approved contract/renderer change adds alternatives. Its scientific category remains `comet`; a reservoir descriptor is not a body count. |

### Rule order for a planet appearance decision

1. Confirm body identity, type, ownership, source snapshot and applicable
   existing appearance. Reject invalid or unsupported body/appearance pairs.
2. Preserve every existing appearance in this version. Where its historical
   basis cannot be substantiated, report the basis as unknown instead of
   retroactively asserting a derivation.
3. For a new decision, use an explicit curated appearance if appropriate;
   otherwise apply a versioned, reviewed scientific model within its domain.
   Record input measurements, approximations and any model limitations.
4. When evidence cannot choose a unique appearance, select a compatible,
   deterministic game-world appearance under a documented policy. Record
   whether it is estimated, seeded, or authored, and why. Do not turn a
   generated appearance into an observed scientific classification.
5. If no compatible or safe decision is available, put the case in an
   exception queue. Do not create a new enum or silently select an unsupported
   renderer fallback.

For `planetType`, define physical-category rules separately around the owner's
four broad families: **terrestrial-like, sub-Neptune-like, ice-giant-like,
and gas-giant-like**, using the existing stored strings `rocky`, `sub-neptune`,
`ice-giant`, and `gas-giant` respectively. These family labels are not proof of
composition. Boundaries, input precedence, compatibility with existing
more-detailed values, and any mappings require review. The new contract must
support existing detailed values alongside the four families and
`unclassified`; it does not support the old contract. Reuse existing
appearance-classifier thresholds where suitable, while reviewing
temperature-dependent visual decisions separately so that appearance is not
simply copied into physical category. Document the reused rules, departures,
limitations, and modeled assumptions. Prefer supported evidence; where it
cannot determine a category, choose a reproducible, plausible modeled category with provenance
and limitations. Preserve existing non-null values in this seed version. When
a planet cannot be assigned a physical family safely, use the
explicit `unclassified` value, record the reason and report it as an exception;
it is not a fifth family. Invalid or conflicting data must surface explicitly
and follow the reviewed validation policy, not be silently treated as success.
Classifying a planet does not change its appearance, resources, or gameplay
rules. Audit the 19,290 null values and report populated and exception counts;
do not promise full coverage until the rules and inputs are verified.

The existing exoplanet classifier and hypothetical bulk generator already use
different inputs and assumptions. Inventory and test their exact boundaries
before adopting or changing them. Do not assume their output distributions are
scientifically calibrated.

## 5. Provenance design

### Required information for each *new* appearance decision

| Concept | Proposed information |
| --- | --- |
| Decision | Body ID, `bodyType`, `surfaceArchetype`, decision time and policy/version. |
| Origin | Catalog, hypothetical, or gameplay exception when actually known; otherwise explicitly unknown. Origin of the body and derivation of the appearance are separate. |
| Derivation | `observed` only for an explicitly sourced observation of the relevant field; `estimated` for a model-derived result; `seeded` for a deterministic procedural choice; `authored` for a deliberate creative/gameplay choice. |
| Evidence | Source identifier/version and field or input; applicable uncertainty, assumptions, and model/domain limits. Preserve whether an input is measured, estimated or missing. |
| Generation | Actual generator/policy version, source digest and durable seed identity where applicable and recoverable. Do not synthesize historical values. |
| Exceptions | Conflicting sources, unsupported type, missing evidence, incompatible schema, unresolved policy or unverified renderer behavior; retain the reason and review status. |

The original optional `universeMetadata.provenance.fieldSources` supported
`field`, `derivation`, `reference`, and `uncertainty`; observed entries require
a reference. It requires unique field paths and imposes generation identity and
rationale on hypothetical/gameplay origins. The implemented contract now
supports unknown origin and derivation, and records the classification policy
in the field source reference. `unclassified` requires an unknown field source
with a reason. Do not manufacture historical values to satisfy the schema.
An absent metadata record remains distinct from an observed or newly reviewed
decision. Player-created-body provenance is deferred; there is no separate
provenance tracking system.

For already-generated bodies, only attribute what surviving records actually
support. If a body has known original generation identity but no reliable
field-level explanation, leave the original appearance reason unknown without
creating a new appearance assessment. This does not prevent assigning a
separately labeled new modeled `planetType` where it is missing.
Existing `approximateFields`, catalog references, field sources, source hashes,
and seed journals are evidence to assess, not automatically interchangeable.
Preserve existing provenance and generation identity; any changes must respect
the current seed ownership policy and be independently validated.

## 6. New seed version and implementation

The implementation sequence was:

1. Recheck the latest complete package, its manifest and digests, and used
   versions. Record the selected baseline and candidate version before work.
2. Implement the reviewed appearance, physical-category and provenance rules
   and any necessary contract and seed update changes. Resolve outstanding
   category-rule, unknown-provenance and renderer questions as part of
   implementation; do not assume missing `planetType` means missing appearance.
   Update `openapi.yaml` and its referenced schemas without backward-compatibility
   shims, and prepare Nova's explicit contract-consumption step.
3. Build a **complete** candidate from the latest complete package, including
   every seed-defined celestial body across Sol, Copper Vale and the non-Sol
   delivery, alongside all other required seed domains. Compare body IDs and
   package components against the baseline. Unchanged seed definitions remain
   represented; report every omission, addition and changed field.
4. Preserve source attribution and accepted old packages, plans and frozen
   manifests. Create new versioned plan data and valid hashes where a
   component changes; do not rewrite historical artifacts. Evaluate and
   adapt existing package preparation and validation tools where necessary,
   rather than assuming the Sol-only refresh workflow updates the non-Sol
   delivery. Preserve source/target guard distinctions.
5. Build and validate outside the active seed directory. Verify package
   manifest and component digests, complete cohort and identities, schemas,
   field policies, relevant seed-upgrade tests, provenance, renderer
   compatibility and unchanged gameplay fields. Record the output, checksums,
   comparison and test results.
6. Report the validated candidate for the owner. Placing it in the active
   directory is a separate operational decision: startup automatically
   selects the highest version and may apply it. Do not copy it there,
   restart the server or write MongoDB without authorization.

Existing package procedures are documented in the
[development seed plan](seeding-simplification-2026-11-28.md),
[seed package runbook](../README.md#development-seed-packages), and
[local Sol refresh procedure](sol-refresh-prompt-2026-12-08.md). The Sol
procedure is evidence for versioning and staging, not a complete implementation
of this cross-system provenance update.

### Implemented planet policy

The deterministic `planet-physical-family-v1` policy preserves every existing
non-null `planetType` and `surfaceArchetype`. It fills missing classifications
for the eight named Sol planets using curated families: Mercury, Venus, Earth,
and Mars are `rocky`; Jupiter and Saturn `gas-giant`; Uranus and Neptune
`ice-giant`. Neptune is an explicit exception to the radius boundary below.
For other planets, positive finite `physicalCatalog.meanRadiusKm` is divided
by 6,371 km: below 2 Earth radii is `rocky`; 2 to below 4 is `sub-neptune`;
4 to below 6 is `ice-giant`; and 6 or above is `gas-giant`. These thresholds
reuse existing appearance boundaries but are a simple gameplay model, not an
observation of interior, surface, or composition. Without a usable radius,
the value is `unclassified` with an explicit unknown reason.

Existing field provenance is retained. Missing appearance or existing-type
provenance is marked unknown, without claiming to reconstruct the historical
decision. New radius-derived and curated Sol classifications are labeled
estimated with the policy and limitations. A missing metadata object gets an
unknown origin; unknown origin cannot authorize retirement. Conflicting
populated target `planetType` and incoming seed provenance fail closed.

### Staged candidate and evidence limitations

On 2026-12-08 the complete v1.0.3 candidate was built offline from verified
v1.0.2 at
`D:\at-template\artifacts\solid-train\seed-staging\seed-package-v1.0.3.zip`.
Its SHA-256 is
`f17510a1ef5bcb1ede89574038c69709db5f0569e7e787644458be6135a1d17a`.
The owner later moved it into the active package directory; v1.0.4 was selected
and applied. The independent package comparison
found 25,746 planets and 100,024 unchanged non-planet bodies. Of 19,290
previously missing planet types, 10,355 became rocky, 4,300 sub-Neptune,
2,385 ice giant, and 2,250 gas giant; none were unclassified. Existing planet
types, appearances and other body fields were preserved in the package.
These are package counts, not database changes.

The candidate modifies the Sol, Copper Vale seed and density, and non-Sol
delivery components. It recomputes affected plan digests and density links;
the other ten component digests are unchanged.

The owner selected embedded transformation evidence. A separate v1.0.4
candidate was built from v1.0.2, without overwriting v1.0.3. The owner later
moved it to
`D:\at-template\artifacts\solid-train\seed\seed-package-v1.0.4.zip`.
Its SHA-256 is
`c6368aacb784385d09b12b47a5fe2497e45f2ed9dda3aae2b45d7a05c6198188`.
The v2 manifest binds the baseline package and manifest hashes, policy,
historical density report hash and historical Copper Vale P4 output hash.
It explicitly labels these historical references as baseline-only, not
validation of transformed plans. The original report remains unchanged; the
builder checked its plan hashes against the baseline. The transformed Copper
Vale plan retains the original P4 digest as historical source evidence, and
its density plan links to the transformed seed plan. The v2 verifier checks
the embedded report and P4 references against package contents; checking the
baseline hashes requires the separate baseline. A manifest is a bound claim,
not independent proof of its source or of live upgrade safety.
An independent offline comparison verified the baseline package and manifest
digests, the unchanged baseline report and original P4 reference. The other
component payloads and all 9,699 uncompressed delivery entries match v1.0.3;
its body counts and preservation comparison therefore also apply to v1.0.4.

Existing bulk and Copper Vale checkpoints can require exact historical
provenance on reads. Seed preflight now blocks inserted planets and changed
planet classification or provenance in systems with affected historical
checkpoints (except a rolled-back Copper Vale checkpoint), before package
writes. The local read-only inspection found none, but other environments may
have them.
This conservative guard does not reconcile those checkpoints or establish
upgrade safety under concurrent changes. An isolated mock-repository upgrade
test verifies one changed planet, gameplay preservation, and checkpoint
rejection before writes; a reviewed environment-specific procedure and broader
upgrade evidence remain necessary.

Offline checks include package digests, delivery links and archived schemas,
an independent body comparison, focused classification and seed-update tests,
the checkpoint guard, resolved request/read schema checks, ESLint, TypeScript
checking, and OpenAPI validation. On 2026-12-08, the final-schema command
`node scripts\validate-seed-package.js D:\at-template\artifacts\solid-train\seed-staging\seed-package-v1.0.3.zip`
passed offline, checking 9,698 delivery files and 9,697 archived plan schemas.
The replacement v1.0.4 also passed the full offline validation using
`node scripts\validate-seed-package.js D:\at-template\artifacts\solid-train\seed-staging\seed-package-v1.0.4.zip`.
The final focused Node run passed 72 tests, with the resource-intensive
full-candidate mock preflight skipped; lint and TypeScript checks passed.
These offline checks alone do not prove Nova support, live application, or
preservation of all data in an arbitrary environment. Local application and
the limited subsequent readback are recorded below.

### Local application and readback

On 2026-12-08 the owner activated v1.0.4 locally. A read-only MongoDB check
found its successful marker at 17:37:21 UTC with manifest SHA-256
`0906fd9c5b02af8ae22ef65556c2ef9d7e6ac54f59c627d75722b7049083665d`,
matching the active package. All 4,845 ownership partitions passed hash and
identity checks; their 4,845 systems, 5,331 stars, 125,770 bodies and 20,177
markets had corresponding database records. NPC record existence was not
checked.

At 17:45:54 UTC an independent read-only comparison against the verified
package found all 125,770 package bodies, with no extra seed-owned bodies.
Catalog ID, system, seed ownership, body type and appearance matched
for every body. For all 25,746 planets, `planetType` and provenance matched
the package, metadata validation passed, and both field sources were present.
The provenance comparison normalized absent versus null optional reference,
uncertainty and rationale fields. Ten non-seed bodies were present, matching
the earlier count; this count does not establish that their contents or other
gameplay state were preserved.

For those 25,746 planets, physical-classification provenance was estimated
for 19,290 and unknown for 6,456; appearance provenance was estimated for
four and unknown for 25,742. These labels describe recorded provenance, not
independently verified observations.

The reads were non-transactional; the successful marker was unchanged across
the body comparison, but concurrent record changes were not excluded. This
was not a full field-by-field comparison or a before/after gameplay snapshot:
orbits, inventory, player data and other gameplay fields have not been
independently verified against their pre-application state.

### Nova handoff

Nova must explicitly adopt the updated OpenAPI contract and handle the
existing detailed `planetType` strings, the four modeled families and
`unclassified`; it must not treat a modeled family or appearance as an
observed composition. A reason accompanies `unclassified`. Provenance can
have an unknown origin or unknown field derivation. No new provenance UI or
appearance changes are requested. Nova's actual consumption and renderer
coverage have not yet been verified.

## 7. Progress tracker and delivery gates

Update this table and the checkpoint log when handed-off work is completed;
status requires evidence, date, and any owner decision. Local readback does
not establish deployment safety in other environments.

| Phase | Status | Exit evidence |
| --- | --- | --- |
| P0: baseline and decisions | Complete | Section 2 census and owner decisions in the checkpoint log. |
| P1: scientific and visual policy | Implemented | Section 6 defines the bounded model, provenance and Sol exceptions; no appearance changes. |
| P2: contract and provenance design | Implemented; Nova handed off | OpenAPI and metadata updated; Nova consumer verification is assigned to another session. |
| P3: implementation and tests | Closed for this session; safety handed off | Focused checks and a small isolated mock upgrade pass; full-candidate and concurrent-change upgrade safety remain unproven and are assigned to another session. |
| P4: complete seed package | Complete for local candidate | Package-bound historical evidence, offline validation and package comparison passed. |
| P5: activation decision | Locally completed | Owner activated v1.0.4 for local testing; other environments require separate authorization. |
| P6: application and verification | Local readback complete for this session; remainder handed off | Marker, ownership, body IDs and catalog IDs, appearances, planet types and planet provenance checked; pre-application gameplay preservation and Nova verification remain unproven and are assigned to another session. |

### Progress metrics

Report counts with an explicit timestamp, environment, seed/source/policy
versions and denominator. Separate seed-owned and player-created records;
never count an exception, dry run, or generated proposal as persisted work.

- Bodies and systems by `bodyType` and `surfaceArchetype`; invalid/missing
  appearances; representative population records separately from estimated
  physical population totals.
- Planets by `planetType`, including null, and appearance; separately count
  disagreements rather than assuming either is an error.
- Planets with validated **appearance-specific** provenance, broken down by
  observed / estimated / seeded / authored / unknown and by origin. Count
  missing metadata, missing field entries, unsupported or invalid provenance,
  and unresolved conflicts separately.
- For a reviewed frozen cohort: eligible, assessed, policy-approved, proposed,
  persisted, independently verified, and exceptions. State whether categories
  overlap and reconcile counts to the cohort; no estimated percentage without
  a defined denominator.
- Breakdown by system, body type, catalog/hypothetical/gameplay source and
  source or generator version. Distinguish originally supported evidence from
  a later interpretation. Record any changes to existing appearances separately.

### Checkpoint log

- **2026-12-08:** Owner selected the existing renderer-facing appearance
  archetype, with evidence-based and explicitly invented choices. Initial
  all-body classification/provenance scope was later narrowed to planets only
  for this version. Baseline in Section 2 is a read-only database census.
- **2026-12-08:** Owner directed creation of the next complete seed version
  after plan review, preserving existing entities and gameplay data. Local
  v1.0.2 was read-only verified; v1.0.3 is the next candidate, not reserved.
- **2026-12-08:** Owner chose a separate, populated `planetType`, including
  clearly labeled modeled estimates when evidence is insufficient. Gameplay
  uses remain undefined. New assignments should use terrestrial-like,
  sub-Neptune-like, ice-giant-like, and gas-giant-like families, using existing
  `rocky`, `sub-neptune`, `ice-giant`, and `gas-giant` labels. Retain existing
  detailed values in this version and support them in the new contract. Reuse
  existing appearance thresholds where possible after checking physical
  applicability. Record cases that cannot be safely classified as
  `unclassified`, with a reason.
- **2026-12-08:** For an existing appearance with unrecoverable historical
  provenance, preserve it and mark the original reason unknown, without a new
  appearance assessment.
- **2026-12-08:** Owner chose to preserve all existing appearances in this
  seed version.
- **2026-12-08:** Owner confirmed that player-created bodies do not belong in
  seed definitions and deferred runtime provenance for future player-created
  bodies.
- **2026-12-08:** Owner chose existing provenance metadata with contract
  extensions where necessary; no separate tracking system or new player-facing
  UI. The later OpenAPI decision supersedes backward API compatibility.
- **2026-12-08:** Owner narrowed this version's classification and provenance
  changes to planets. The full seed package still includes all seed-defined
  bodies; non-planet body definitions stay unchanged.
- **2026-12-08:** Owner directed an OpenAPI contract update with no backward
  compatibility support; Nova will explicitly consume the changed contract.
- **2026-12-08:** Implemented the candidate policy and created the complete
  v1.0.3 staging candidate. Added a pre-write historical-checkpoint guard.
  Section 6 records counts, tests, Nova handoff and remaining blockers.
- **2026-12-08:** Owner selected embedded transformation evidence. Built a
  separate v1.0.4 candidate using a v2 manifest without replacing v1.0.3.
- **2026-12-08:** Owner applied v1.0.4 locally. Read-only marker, ownership
  and body/planet classification readback results and limitations are recorded
  in Section 6.
- **2026-12-08:** Owner closed remaining items for this session and directed
  that Nova verification, gameplay preservation, and future-deployment safety
  be handled in a different session. They are handoffs, not completed checks.

## 8. Validation and safety requirements

- Test valid/invalid body-archetype pairs, all renderer-supported values,
  unknown and contradictory inputs, source precedence, and model-domain
  boundaries. Verify deterministic reproduction and independent random streams.
- Test that each provenance claim has the appropriate actual evidence;
  hypothetical, estimated and authored decisions cannot be labeled observed.
  Include absent metadata, Sol, existing generated records, and player-created
  records without inventing original hashes or seed keys.
- Test read/write and updated API parity, schema validation, duplicate
  provenance paths, and the explicit Nova consumption step. Do not add old
  contract compatibility shims. An API field existing in Forge alone does not
  prove Nova renders it.
- Test preservation of IDs, names, existing `planetType`, all existing
  appearances in this version, orbit/position, discovery, composition, state,
  depletion, destruction, lifecycle and gameplay history. Refuse ownership,
  identity or concurrent-update conflicts rather than overwriting them.
- Verify that non-planet seed body definitions are unchanged while all remain
  present in the new complete package.
- Any future application or backfill requires separate authorization and a
  reviewed environment-specific safety procedure: isolated fixture tests,
  bounded dry-run, ownership and concurrent-update checks, independently
  verified readback, and explicit handling of interruption and recovery
  without undoing unrelated changes. Do not assume the existing startup
  coordinator provides automated rollback or resume. Do not delete, reset,
  recreate, or reseed accounts or player data.
- Historical frozen manifests and seed versions are independent artifacts:
  report their own progress without treating a different current seed as
  corruption. Run preservation comparisons explicitly when appropriate; do not
  rewrite accepted baselines to make a new version pass.
- No live database writes, package activation, external deployment, migration,
  or generation of additional bodies is implied by completing P0-P4.
