# Recipe: few loads, and traps that do not take a record's children down

**Evidence:** field report on a SaaS sandbox, October 2026 (33 basic entities, about
20,000 records): each load took 37 to 41 seconds whatever its size, because its job runs
every entity task; 44 one-entity loads planned at about 30 minutes ran as 7 loads in
about 5. Not build-validated (no SEML).

**When:** planning the files of the generator (dataset-generator) and the scenarios.

**Group loads by dependency level:** one payload per level, every entity of the level in
it, under one job that certifies them all (`SDP-LOAD-JOB`):
1. reference data and lists;
2. parents with no parent of their own;
3. their children, then grandchildren;
4. a self-referencing entity: one load per hierarchy level, top first.
Storyline records still load first, alone (storyline-first).

**Plant validation scenarios on leaves:**
- A basic record that fails a validation goes to `AE` and is not certified: every child
  that references it then fails its own reference ("Cannot find value…"). Plant a bad
  value on a record without children, or show the validation live in a stepper.
- A pre-consolidation validation on a fuzzy-matched hub rejects the source record, and
  with it the satellites that point at it (`SourceID_<Role>`), the same way. Use a
  post-consolidation scope when the children must survive (sdp-validations).

**Docs:** reference/api/dm/data/create-load
