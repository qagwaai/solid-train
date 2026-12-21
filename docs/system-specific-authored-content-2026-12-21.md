# System-specific authored content review plan

Date: 2026-12-21

Status: **Plan only.** No system content, seed package, runtime behavior, or
database was changed by this plan. Select and review one system at a time;
review, approval, seed application, and verified readback are separate stages.

## 1. Goal and owner decisions

Build a rich, system-specific game environment across the non-Sol systems,
using the rigor of the Sol and Copper Vale examples without copying their
content or assuming every system should have the same density or character.
The intended content includes:

- Evidence-backed system and celestial-body content.
- Appropriate body names.
- Resource-bearing bodies and mining opportunities.
- Markets placed and stocked for the system.
- NPCs associated with those markets.
- A system threat level: the minimum character level intended to survive the
  system's threats.
- Seed preservation, application, and independent readback.

Owner-selected scope and pace:

- **Cohort:** all 4,843 frozen non-Sol targets other than Copper Vale. Sol and
  Copper Vale are the reference systems, not review targets.
- **Cadence:** one active system at a time. One system per day is a possible
  working rhythm, not a deadline or a reason to bypass evidence or approval.
- **Progress:** record the review, owner decision, seed application, and
  verification independently.
- **Meaning of “same rigor”:** aim for rich game environments comparable to the
  content represented by the two blueprint systems, including markets and
  market-associated NPCs. Threat levels are part of the desired environment but
  their model has not yet been built.
- **Out of scope for this plan:** frontend/Nova gameplay validation as a
  completion gate. It can be added later by owner decision; do not claim it was
  performed.

The scope is not a request to change all 4,843 systems at once. Do not infer
authorization to alter seed definitions, publish packages, apply seeds, or
write to any database from the review plan or a completed review.

## 2. Cohort and baseline

The authoritative target is the **4,843 systems remaining after excluding
Copper Vale from the 4,844 frozen non-Sol targets** documented in the
[non-Sol seeding plan](./seed-non-Sol-systems-2026-11-07.md). Sol is already
excluded from that non-Sol roster. Use the frozen registry/manifest and its
system IDs to identify targets; do not hand-maintain a second, divergent
universe roster here.

The existing bulk rollout has accepted celestial-generation and market-density
output for this cohort. That proves deployment of the earlier generic seed
scope, not that every system has received the authored-content review described
here. Existing work can be credited only after its evidence and current
readback are reconciled against this plan.

Initial tracking state:

| Measure | Starting value | Interpretation |
| --- | ---: | --- |
| Cohort size | 4,843 | Frozen non-Sol targets excluding Copper Vale |
| Systems reconciled against this plan | 0 | This ledger has not yet imported earlier per-system evidence |
| Systems with a complete authored-content review under this plan | 0 | Not a claim that no prior reviews or seed data exist |
| Systems with an owner-approved plan under this plan | 0 | Approval must be recorded per system |
| Systems applied and independently read back under this plan | 0 | Earlier bulk deployment is not counted as this plan's authored-content application |
| Threat model | Not designed | No system threat ratings should be represented as implemented or authoritative |

These are the initial **plan ledger** counts. When adopting prior work, update
them only after recording the system ID, source evidence, decision, and
verification in the ledger below. Never count the same system twice.

## 3. Blueprint inventory and open baseline discrepancy

The two reference systems show different kinds of richness; use them as
examples of process and content dimensions, not templates to clone.

| Blueprint | Repository-evidenced content | Review implication |
| --- | --- | --- |
| Sol | The catalog snapshot documents 5,147 bodies. The market seed defines 10 planetary markets and four asteroid-belt markets. The checked-in NPC seed defines two market-owner NPCs. | A rich catalog, differentiated market locations, and authored NPC examples are available. See [Sol catalog data](./sol-catalog-data.md), [market seed](../src/model/solar-system-market-seed.js), and [NPC seed](../src/model/solar-system-npc-seed.js). |
| Copper Vale (`exo-gj-9066`) | Its accepted package verifies 57 bodies, including 18 approved generated-body names, and six markets. Market-density roles are descriptive over ordinary market/ship-sale capability, not separate repair, mining, or research mechanics. | Use its source review, body/resource/naming decisions, exact-site screening, and durable preservation/readback as a rigorous example. See the [density deployment record](./seed-market-density-2026-11-07.md) and [body naming manifest](../data/copper-vale-body-naming-manifest-v1.json). |

**NPC baseline requires reconciliation before treating both systems as an
equivalent NPC blueprint.** In the checked-in `solar-system-npc-seed.js`, the
explicit market-owner seed entries are both for Sol. The Copper Vale seed and
market records cited above do not establish an equivalent authored NPC roster.
Check the current complete seed package and persisted state when the first NPC
baseline is reviewed; do not infer that every Copper Vale market already has a
seeded NPC. This is a blueprint-evidence gap to resolve, not a reason to drop
market-associated NPCs from the desired environment. The
[NPC buildout procedure](./planning/npc/npc-buildout-mechanism.md) provides an
existing intake/persistence workflow.

The exact market and body counts above are examples, not per-system minimums.
Do not copy Sol's market count, Copper Vale's six-market profile, either
system's inventories, cultural choices, or resource allocation to another
system without system-specific review.

## 4. Per-system review packet

Create one evidence-backed packet for each selected system. Record the canonical
system ID and current seed/package revision in every packet. Keep evidence,
proposals, owner decisions, and deployed state distinct.

### 4.1 Identity, sources, and physical content

- Identify catalog, observation, scientific, generated, and authored inputs;
  record source dates/revisions and uncertainty.
- Separate observed/catalog facts, estimates, generated gameplay
  representatives, and explicitly fictional assumptions.
- Review the star/system architecture and current bodies; preserve stable IDs,
  existing names, valid catalog data, and mutable gameplay state.
- Propose additional body/population content only where supported by the
  applicable generation policy and system context. Missing evidence is a
  recorded gap, not permission to invent a physical fact.
- Record system/body counts and compare expected output against the current
  frozen baseline.

Use the existing
[celestial-body contract](./celestial-body-contract.md),
[asteroid seeding review](./asteroid-seeding-2026-12-18.md), and
[non-Sol source/generation plan](./seed-non-Sol-systems-2026-11-07.md) as
related references.

### 4.2 Naming

- Review system-specific cultural/profile inputs, existing names, protected
  catalog names, pronunciation/readability concerns, and collisions.
- Propose names against stable body IDs; describe the motivation without
  implying unsupported discovery, settlement history, surface conditions, or
  demographics.
- Record explicit acceptance, rejection, or deferral. No silent name
  replacement during later seed refreshes.

### 4.3 Resources and mining

- Review physical/compositional evidence and uncertainty for each candidate
  resource-bearing body.
- Separate evidence-based composition from deterministic gameplay fallback.
- Document finite stock/yield assumptions, mineability, and relevant
  preservation behavior. Do not infer that a visual category alone proves a
  resource or deposit.
- Check that proposed resources use supported item IDs and existing mining
  behavior; new mechanics or balance changes require separate approval.

The [asteroid seeding review](./asteroid-seeding-2026-12-18.md) is a relevant
policy reference. Reconfirm its applicability to each system rather than
assuming the Sol distribution is universal.

### 4.4 Markets and NPCs

- Inventory existing markets, sites, roles, ordinary capabilities, stock,
  restock, ship listings, and mutable gameplay state before proposing changes.
- Propose market count, roles, exact supported destinations/orbits, and
  placement/clearance evidence for this system. A role label is not a new
  feature.
- Record NPC coverage against every proposed market. If a market has no
  associated NPC, record the reason and obtain an explicit owner decision.
  Define NPC count/roles per market in that system's review, including stable
  identity, market linkage, authored identity/appearance, and seed ownership;
  do not infer a universal count from the two blueprints.
- Review NPC records, persistence, knowledge boundaries, and market-owner
  behavior using the existing NPC buildout procedure. Do not create NPCs for
  every market by default without a reviewed system plan.
- Quantify proposed inventory/ship supply changes and preserve existing
  ledgers, stock, ownership, listings, and other mutable economy state.

The reusable market-density process and its limits are in the
[market-density record](./seed-market-density-2026-11-07.md).

### 4.5 Threat level (design prerequisite)

The owner-defined goal is a **minimum character level needed to survive the
threats in a system**. Threat level is desired per-system authored content, but
the repository has no implemented system-level threat rating model. Track its
status as **not designed** until a separate design is approved.

Before assigning ratings or adding a field/mechanic, define and approve at
least:

- What counts as a threat (for example, hazards, hostile encounters, or other
  dangers); do not assume categories.
- What “survive” measures and which character-level system it uses.
- How threat severity is converted into a minimum level, with evidence,
  calibration, and handling for uncertainty.
- Whether a rating is descriptive metadata or affects gameplay and admission.
- The runtime/schema/seed contract, preservation rules, display behavior, and
  testable acceptance criteria if implementation is authorized.

Until then, per-system packets may record threat evidence and open questions,
but must not invent a numeric rating or describe one as operational. A system
can have its other content reviewed while its threat status remains blocked;
it is not threat-complete.

### 4.6 Preservation and verification

- Pin inputs, expected output IDs/counts, revisions, and hashes for each approved
  proposal.
- Define which fields are seed-owned and which gameplay/ownership fields must
  remain mutable and preserved.
- Validate the candidate offline first; use isolated integration validation
  before any separately authorized persistent apply.
- Require exact durable readback of approved bodies, markets, NPCs, and seed
  state. Confirm unrelated systems and player/gameplay records are unchanged.
- A successful preview, test, UI display, or nonzero record count is not by
  itself a verified persistent application.

Use existing seed-package/version and non-Sol preservation workflows as
references, but keep this plan's authored-content ledger separate from the
existing bulk-seed progress command. The latter reports a different lifecycle.

## 5. One-system workflow and gates

Only one system may be in active review at a time. A daily session may complete
one system or stop at a decision/evidence blocker. Do not start the next system
until the current one is either closed for this review pass or explicitly
paused with its blocker recorded.

Program-level prerequisites/open items:

- Reconcile the Sol/Copper Vale NPC blueprint evidence against the current
   complete seed package and persisted state.
- Design and obtain approval for the threat-level model before assigning
   authoritative per-system ratings. Other content review may proceed while
   this is unresolved, but threat completion remains blocked.
- Select the first system and record its canonical ID before starting its
   packet. No first target or ordering has been approved in this plan.

1. **Select:** record the target ID, reason for selection, and current owner of
   the review. Do not change the frozen cohort.
2. **Reconcile:** gather current repository/package/persisted-state evidence;
   identify prior approved work and mutable state. Record unknowns.
3. **Review:** fill all applicable sections of the system packet and list
   unresolved decisions, including NPC coverage and threat-model status.
4. **Propose:** pin exact names, body/resource data, market/NPC records,
   expected counts, source revisions, and preservation rules. Keep this
   proposal offline.
5. **Owner decision:** record approved, rejected, or deferred decisions with
   date and scope. No approval is implied by silence or a successful dry-run.
6. **Apply authorization:** obtain separate, explicit authorization for the
   exact system, source/plan digest, target environment, and write operation.
   This document grants no such authorization.
7. **Apply and verify:** run the authorized procedure; record exact commands,
   results, and independent durable readback. Stop on any unexpected change or
   mismatch.
8. **Close:** update the ledger and roll-up counts; preserve the evidence links
   and leave remaining work visible.

Do not reset, drop, migrate, or reseed a database as a shortcut. Keep writes
fail-closed on mismatched source, unexpected records, interrupted state, or
changed protected gameplay data.

## 6. Progress measurement

The per-system ledger is the source of progress for this initiative. Add one
row per system when work begins; update that row instead of creating duplicates.
Count unique canonical system IDs, not generated bodies, markets, NPCs, or
individual tasks.

Use these status values:

- **Not started:** no packet work recorded.
- **In progress:** one or more review sections are being reconciled.
- **Blocked:** a named evidence, policy, NPC-coverage, or threat-model decision
  prevents the next gate.
- **Review ready:** evidence-backed proposal is complete and awaiting owner
  decision.
- **Reviewed:** owner decisions are recorded for the content dimensions in
  scope; any threat-model exception is explicit. This does not mean approved
  for seed writes.
- **Approved:** the owner approved the exact proposal, not just the general
  direction.
- **Applied:** the exact authorized seed update completed.
- **Verified:** independent durable readback matched the approved plan and
  preservation checks passed.
- **Deferred:** owner or evidence review explicitly postponed this system; keep
  it in the cohort denominator and record why.

Track threat-model readiness separately from the system review status:
`not designed`, `design in progress`, `ready for ratings`, or `approved`.
Do not mark a system threat-complete until an approved model and a reviewed
system-specific rating are both recorded.

### Roll-up

Refresh this table whenever a system's status changes. Percentages use 4,843 as
the denominator; deferred and blocked systems remain in the denominator.

| Metric | Count | Percent |
| --- | ---: | ---: |
| Unique systems reconciled | 0 / 4,843 | 0% |
| Content reviews marked Reviewed | 0 / 4,843 | 0% |
| Exact proposals approved | 0 / 4,843 | 0% |
| Systems with an explicitly authorized apply | 0 / 4,843 | 0% |
| Systems applied and readback-verified | 0 / 4,843 | 0% |
| Systems threat-complete | 0 / 4,843 | 0% |
| Blocked | 0 / 4,843 | 0% |
| Deferred | 0 / 4,843 | 0% |

Counts are unique IDs and must not exceed the cohort size. If earlier evidence
is adopted, record its source and owner decision before changing a count.
The initial zero system-level `Blocked` count means no system has been entered
and blocked in this ledger; it does not mean the program-level prerequisites
above are resolved.

### Per-system ledger template

Append a row when a system is selected. Use links to focused evidence rather
than copying large reports into this document.

| ID | System | Selected | Sources/bodies | Names | Resources | Markets | NPCs | Threat | Preservation/readback | Review status | Owner decision | Apply status | Blockers / evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| — | — | — | Not started | Not started | Not started | Not started | Not started | Not designed | Not started | Not started | — | Not authorized | No system selected |

For each row, use `Not started`, `In progress`, `Ready`, `Approved`, `Blocked`,
or `Deferred` in dimension cells, with a short reason or evidence link for
non-default states. Do not add all 4,843 backlog rows here; the frozen manifest
defines the cohort, and this ledger records only systems whose status has
changed. This keeps the denominator stable and progress auditable without
duplicating the registry.

## 7. Completion criteria

This initiative is complete only when:

1. All 4,843 systems have a disposition in the ledger, with no silent omissions.
2. Each system's source/body, naming, resource, market, NPC, and preservation
   decisions are recorded as reviewed, explicitly deferred, or blocked with a
   reason.
3. The threat model is owner-approved and every system has either an
   owner-approved rating or an explicit, tracked exception.
4. Every system marked applied has a separate exact-scope authorization and
   successful independent persistent readback; reviewed/approved proposals are
   not counted as deployed.
5. Remaining blocked/deferred items and known gameplay-validation gaps are
   reported without presenting them as complete.

## 8. Related references

- [Non-Sol celestial seeding and naming plan](./seed-non-Sol-systems-2026-11-07.md)
- [Five-system scientific review](./seed-non-Sol-systems-2026-11-07-five-system-review.md)
- [Market-density process and deployment record](./seed-market-density-2026-11-07.md)
- [Sol catalog data and package notes](./sol-catalog-data.md)
- [NPC buildout mechanism](./planning/npc/npc-buildout-mechanism.md)
- [Asteroid-seeding review](./asteroid-seeding-2026-12-18.md)
- [Celestial-body contract](./celestial-body-contract.md)
