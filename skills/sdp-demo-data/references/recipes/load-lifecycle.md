# Recipe: follow a load to its end

**Evidence:** runtime-validated on a SaaS sandbox, October 2026 (two replays).

**When:** after each `CREATE_LOAD_AND_SUBMIT`.

**Shape:** the call answers `status: PERSISTED` with `load.loadId`, `load.batchId` and a
`persistSummary` per entity. Then poll `GET <tenant-root>/dm/api/rest/loads/<DL>/<loadId>`
every few seconds and read `loadStatus`:

| `loadStatus` | Meaning |
|---|---|
| `PENDING`, `PROCESSING` | the certification job runs: keep polling |
| `SCHEDULED` | queued behind another batch (field report): keep polling |
| `DONE` | certified |
| `WARNING` | certified, and some records failed a validation (source or golden): **final** |
| any other value | stop, then read `sem logs --message <DL> --level ERROR --format LONG` |

**Order:** reference data, then matched parents, then children, each load finished before the
next. Run the loads a second time, with the same ids, when:
- a parent computes a value from its children (a count, a flag, a latest date);
- a child's match rule goes through a reference to a fuzzy-matched parent
  (`Record1.Vehicle.VehicleID`): on the first pass that reference is not resolved yet and
  the rule merges nothing.

**Storyline first:** [storyline-first](storyline-first.md).

**Traps:**
- A loop waiting for `DONE` never ends on `WARNING`; one stopping on an unlisted value
  stops on `SCHEDULED`.
- `persistSummary` counts what was persisted, before certification: 0 failed validations and
  0 potential matches there say nothing about the result.
- The status call can answer a transient 500 (an HTML page): retry it a few times.
- `sem dm data-locations loads get` names the same end `FINISHED`: two vocabularies.
- Never submit a load while another batch runs on the data location
  (`sem dm data-locations integration-batches --data-location-name <DL> --read-only --json`).

**Docs:** reference/api/dm/data/manage-load, reference/api/dm/data/create-load
