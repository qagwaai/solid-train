# Sol catalog data

The Sol seed catalog contains **5,147 bodies** in the checked-in snapshots,
with comet data refreshed on 2026-12-08:

| Body type                                     | Count |
| --------------------------------------------- | ----: |
| Star                                          |     1 |
| Planets                                       |     8 |
| Official dwarf planets                        |     5 |
| Trans-Neptunian objects, including 2026 ED138 |     4 |
| Planetary moons                               |   461 |
| Comets                                        | 4,668 |

Asteroids are intentionally excluded from this performance-test catalog. The
two interstellar visitors present in this MPC snapshot are also excluded
because they are not Solar System comets. These counts are snapshot-specific
and can change when the source catalogs are refreshed.

## Data sources

The checked-in [MPC comet snapshot](../data/sol-comets.json) was refreshed on
2026-12-08 from the Minor Planet Center's
[AllCometEls data](https://www.minorplanetcenter.net/iau/MPCORB/AllCometEls.txt).
The MPC requests the following acknowledgment:

> This research has made use of data and/or services provided by the
> International Astronomical Union's Minor Planet Center.

The MPC's [comet orbit format](https://docs.minorplanetcenter.net/mpc-ops-docs/orbits/comet-orbit-format/)
documents the fixed-width source fields. Bound comets with eccentricity below
0.999 use elliptic orbital elements. Higher-eccentricity and unbound comets use
their perihelion elements to calculate a snapshot position without representing
them as elliptic orbits.

The checked-in [JPL satellite snapshot](../data/sol-satellites.json) was
refreshed on 2026-10-28 from the JPL Solar System Dynamics
[satellite mean-elements table](https://ssd.jpl.nasa.gov/sats/elem/) and
[discovery table](https://ssd.jpl.nasa.gov/sats/discovery.html). Duplicate
Puck mean-element rows are collapsed to the newer epoch. S/2009 S 1 is included
from the Cassini Imaging Team's [reported ring-moonlet orbit](https://ciclops.org/view_popup.php?id=5926.html);
its circular, zero-phase orbit is an explicitly approximate visualization
fallback because it has no row in the JPL mean-elements table.

The additional object 2026 ED138 is included as a **TNO/dwarf-planet
candidate**, not as a confirmed dwarf planet. Its orbit comes from the
[NASA/JPL Small-Body Database API](https://ssd-api.jpl.nasa.gov/sbdb.api?sstr=2026%20ED138).
The source reports an estimated diameter range of 600–1,500 km; the catalog
preserves that range in discovery notes rather than inventing a precise size.

## Refreshing snapshots

JPL HTML is parsed with Cheerio, and catalog fields are extracted as text with
one pass of entity decoding. Nested encoded entities are not decoded again.
These values are plain text, not sanitized HTML; consumers must use text
rendering or context-appropriate escaping rather than insert them as HTML.

Run `npm run catalog:sol:refresh` to download and regenerate the MPC and JPL
snapshots used by offline package preparation. The importer retains each
snapshot's previous date when its records and other metadata are unchanged,
so a new date alone does not produce a refresh.

Runtime startup uses a complete versioned seed package, not the refreshed
repository snapshots directly. Refreshing snapshots or merging a snapshot PR
does not update the installed package or a database. Runtime seeding does not
download astronomical data.

### Current process: local only

Use the [local Sol refresh prompt](./sol-refresh-prompt-2026-12-08.md).
It builds the next unused `major.minor.patch` version from the latest complete
local package, preserving non-refreshed components and existing body identities.
This is a prompt-driven procedure, not a single-command local updater.
Preserve all preceding packages and never overwrite or reuse a package version.

Build and validate outside the active seed directory, then copy the verified
ZIP atomically and verify its checksum. Placement in the active directory
makes the package eligible for application on the next startup; it does not
itself apply it. Follow the
[seed package deployment procedure](../README.md#development-seed-packages).

### GitHub automation: disabled and deferred

The **Refresh Sol catalog** workflow was disabled in GitHub on 2026-12-08;
its verified state was `disabled_manually`. This is a repository Actions
setting, not removal of the workflow YAML. Its configured quarterly schedule
(January, April, July and October 1 at 09:00 UTC) and manual dispatch must not
be treated as an available refresh process while it is disabled.

The unfinished workflow/package-version integration and its reservation
helper and tests were removed; the original snapshot-only workflow definition
is retained but remains disabled in GitHub. No seed input release or
seed package release was published, and no package-version tags were reserved.
The installed package includes operational receipts with database connection
information and a local path; do not upload it unchanged to this public
repository. Public-safe complete input packaging and release approval remain
deferred. Before enabling automatic version allocation, reconcile its version
registry with locally created versions, including `1.0.2`. The offline
`scripts/validate-seed-package.js` validator is retained for local use.

### Local v1.0.2 refresh: 2026-12-08

The complete `seed-package-v1.0.2.zip` was validated in staging and copied to
`D:\at-template\artifacts\solid-train\seed`. Its size is **68,190,293 bytes**;
SHA-256:
`1e2c57f6987ce0e0b1dce2378a506696e359e3540e1d1de1c379b5a9eaeb2014`.

- Compared with v1.0.1: 12 new comets, 115 changed MPC records, none removed.
  Satellite records and their snapshot bytes are unchanged.
- Only the Sol and MPC attribution components changed. The other 12
  components are byte-identical; Sol markets and the package's Sol epoch
  are also preserved.
- All 5,135 prior Sol body IDs remain, with 12 additions for 5,147 bodies.
  The spelling change for comet designation `0057P` retains its existing
  `id` and `catalogId` to avoid a duplicate on upgrade.
- A new snapshot date updates provenance notes on existing comets; changed
  body counts therefore exceed the number of changed scientific records.
- Both preceding packages, v1.0.0 and v1.0.1, remain unchanged.

Validation passed:

- `python scripts\prepare-seed-package.py verify --archive "D:\at-template\artifacts\solid-train\seed-staging\seed-package-v1.0.2.zip"`
  verified all 14 components before copying.
- `node scripts\validate-seed-package.js "D:\at-template\artifacts\solid-train\seed-staging\seed-package-v1.0.2.zip"`
  passed offline component, delivery and model-schema validation.
- `node --test test\import-sol-catalog-data.test.js test\solar-system-celestial-seed.test.js test\solar-system-get-message-handler.test.js`
  passed all 26 tests.
- Package comparisons verified the component scope, retained body identities,
  unchanged preceding packages and matching checksum after the final copy.

The owner subsequently ran a startup trial and confirmed that new comet
`sol-comet-c-2026-b4-swan-ck26b040` (C/2026 B4 (SWAN)) was seeded correctly.
This is owner-reported targeted verification, not an independent audit of the
database marker, every gameplay record or all upgrade writes. No server
startup or database writes were performed by the assistant for this refresh.

## Nova UI attribution prompt

The Nova UI is maintained in a separate repository. Copy the prompt in
[nova-sol-catalog-attribution-prompt.md](./nova-sol-catalog-attribution-prompt.md)
to add public-data credits and catalog limitations to its Viewer UI.
