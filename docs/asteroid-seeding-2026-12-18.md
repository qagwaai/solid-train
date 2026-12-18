# Sol asteroid seeding and mining

Date: 2026-12-18

Status: **Planning.** This document records the current scope and owner
decisions, research findings, unresolved choices, and implementation progress.
No asteroid seed package or mining implementation has been created.

## Scope and research

The requested catalog addition is the approximately 4,825 objects that the
Asteroid Institute reported as confirmed new discoveries from its THOR search
of July 2025 Rubin Observatory data. The count was reported as of 2026-12-03;
it is a dated result, not a current or guaranteed count.

The B612 Foundation's [press release](https://b612foundation.org/press-release-asteroid-institute-finds-more-than-6000-new-solar-system-objects-in-rubin-observatory-data/)
and [FAQ](https://b612foundation.org/thor-discoveries-in-rubin-observatory-data-frequently-asked-questions/)
are the primary sources for the reported cohort and its status. The public
release and FAQ do not provide the complete object-ID roster. AIMS is a
normalized survey-detection and reference-observation catalog, not the THOR
result manifest ([AIMS provenance](https://b612.ai/data/aims/provenance/)).
Do not claim an exact 4,825-object seed until cohort membership can be
cross-checked from an exact, traceable list.

Use the [Minor Planet Center (MPC)](https://www.minorplanetcenter.net/) as the
authoritative source for designations and published orbits, with the
[NASA/JPL Small-Body Database](https://ssd-api.jpl.nasa.gov/doc/sbdb.html) as
an independent orbit and physical-parameter cross-check. The MPC's
[Centaurs and Scattered-Disk Objects list](https://www.minorplanetcenter.net/iau/lists/Centaurs.html)
and JPL's [orbit-class documentation](https://ssd-api.jpl.nasa.gov/doc/sbdb_filter.html)
are useful for classification, but neither by itself proves membership in
the THOR cohort.

The checked-in Sol catalog contains 5,147 bodies and intentionally excludes
asteroids as a performance-test policy ([Sol catalog data](./sol-catalog-data.md)).
Adding this cohort is an intentional catalog expansion. The current refresh
process is local-only and produces a complete versioned package
([refresh prompt](./sol-refresh-prompt-2026-12-08.md)).

## Owner decisions

### Catalog scope and classification

- Focus on the reported 4,825 confirmed-new THOR discoveries, not all ~6,200
  candidates and not the separate 12,000-13,000 objects reported by Rubin's
  team and the wider community. Proceed with this cohort when each object can
  be uniquely identified; do not invent identities for unresolved records.
- Expand the Sol catalog beyond its current asteroid exclusion. Seeding time
  is not a limiting factor.
- Do not add a new Centaur body type or Centaur-specific field. Include
  Centaurs in the cohort using the existing asteroid body type.
- Cross-check and classify every object before assigning asteroid mining
  resources. Do not silently treat an officially classified comet or other
  non-asteroid as mineable asteroid material.

### Per-system material distribution

- Each mineable asteroid has one raw-material assignment.
- Prefer authoritative, object-specific composition evidence when it exists.
  If evidence is unavailable, use a procedural model; do not present its
  output as measured composition.
- The expected Sol rarity mix is **Common 56%, Uncommon 28%, Rare 12%,
  Exotic 4%**. These values came from the Cold Boot UI and are Sol-specific
  expectations, not universal constants.
- Future procedurally generated systems may have different rarity mixes.
  Keep the distribution system-specific; do not hard-code or assume Sol's
  percentages apply to every system.
- Exact per-object material assignments do not need to be identical across
  seed versions.

The [mineable-material catalog](./Stellar%20mineable%20raw%20elements%20-%20Mineable%20Materials.csv)
defines 21 raw materials, rarity tiers, mining requirements, and broad
typical locations. It does not map individual asteroids to materials.
JPL physical parameters and asteroid taxonomies may help for some objects,
but spectral taxonomy is not proof of the presence of a specific raw element
([NASA PDS asteroid taxonomy](https://pds.nasa.gov/ds-view/pds/viewProfile.jsp?dsid=EAR-A-5-DDR-TAXONOMY-V4.0)).

### Resource stock and depletion

- Each mineable asteroid has finite stock. Initial stock is to be derived from
  source size or absolute magnitude, with a fallback for missing or
  insufficient data.
- Partial depletion does not change the celestial body's size, mass, or
  appearance.
- At zero stock, keep the asteroid in the shared catalog, visible, and
  unmineable. Do not hard-delete or hide it.
- The resource assignment and remaining stock are gameplay state. They must
  not be reset by later catalog refreshes or seed-package application.

## Implementation constraints and open decisions

- **Exact cohort manifest:** Obtain a machine-readable list for the reported
  4,825 discoveries and cross-check each designation against MPC/JPL. If an
  exact manifest cannot be obtained, do not present a reconstructed
  Rubin/MPC cohort as the exact THOR set. The target is the cohort reported
  as confirmed on 2026-12-03; later status changes should be recorded rather
  than silently changing cohort membership.
- **Mining eligibility:** Establish the final count of asteroid-type objects
  after source classification. Apply the Sol rarity percentages to that
  eligible set, not automatically to every record in the 4,825-object cohort.
- **Material fallback:** Decide how to use the CSV's typical-location and
  rarity fields, including how materials are selected within each tier.
  Implement a procedural model where object-specific composition evidence
  is unavailable. Object-specific evidence coverage is expected to be partial.
- **Stock formula:** Diameter estimates from absolute magnitude require an
  albedo assumption. Choose the size-to-stock scale, units, bounds, and
  fallback amount; preserve source uncertainty and avoid implying precision
  the data does not support.
- **Persistence boundary:** There is no existing asteroid-mining/depletion
  implementation to extend. Design persistent per-asteroid resource state
  separately from celestial identity and orbital data. Mining must consume
  shared stock without allowing concurrent players to extract more than
  remains. Seed updates must preserve live assignments and remaining stock.
- **Distribution configuration:** Locate and verify the Cold Boot UI source
  for the Sol 56/28/12/4 mix. Define how other systems provide their own mix;
  do not rely on a global default equal to Sol.
- **Performance and package:** The 4,825 bodies could nearly double the current
  Sol catalog before overlap or non-asteroid exclusions. Performance
  measurement and optimization are out of scope for this update unless
  ordinary validation reveals a concrete problem. Preserve the existing
  package and gameplay data; do not publish or apply a package as part of
  offline validation.

## Progress checklist

- [x] Record the intended cohort, Sol expansion, Centaur handling, and
  depletion behavior.
- [x] Record the Sol-only rarity expectation and the per-system distribution
  requirement.
- [x] Confirm the cohort target, unique-identity requirement, evidence-first
  material choice with procedural fallback, finite stock, and that performance
  work is out of scope.
- [ ] Obtain and validate the exact THOR object roster.
- [ ] Cross-match IDs and classifications against MPC/JPL and the current
  seeded catalog.
- [ ] Inventory authoritative object-specific composition and size data.
- [ ] Define material fallback and within-tier assignment rules.
- [ ] Define and document the finite-stock formula and fallback.
- [ ] Design persistent shared mining state and depletion behavior.
- [ ] Implement the catalog ingestion, per-system configuration, and mining
  state changes.
- [ ] Add focused tests for imports, identities, assignments, depletion,
  concurrent extraction, and seed-update preservation.
- [ ] Prepare and validate a complete local seed package; record checksum and
  component comparison.
- [ ] Record any later startup/database verification separately from offline
  validation.

## Progress log

| Date       | Phase     | Progress | Validation / evidence | Next |
| ---------- | --------- | -------- | --------------------- | ---- |
| 2026-12-18 | Planning  | Owner confirmed the 4,825-object target subject to unique IDs, no new Centaur class, evidence-first/procedural material assignment, finite stock, and no performance work in scope. No code or package changes. | B612 release/FAQ, MPC/JPL sources, current seed docs, and materials CSV reviewed. | Obtain and validate the exact cohort roster; resolve remaining material and stock rules. |

When implementation begins, add dated entries with the affected files or
package, exact validation commands and results, and remaining blockers.
Distinguish source-level/offline validation from any owner-reported
startup/database result.
