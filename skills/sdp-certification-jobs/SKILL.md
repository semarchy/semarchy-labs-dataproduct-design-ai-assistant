---
name: sdp-certification-jobs
description: Design Semarchy certification jobs, task order, queues, retention policies and historization. Use when loads must certify entities in the right order or data must be kept or purged. Not for workflows (sdp-workflows).
metadata:
  domain: modeling
  group: quality
---

# Certification jobs

## Docs (on demand)
Open a page only for a question this skill and its recipes leave open (sdp-design › Docs).
- https://docs.semarchy.com/saas/guides/design/certification/certif-execution/certification-jobs
- https://docs.semarchy.com/saas/reference/design/certif-job-parameters (`jobParams` names)
- https://docs.semarchy.com/saas/guides/design/data-lifecycle-mgmt/retention-policy
- https://docs.semarchy.com/saas/guides/design/data-lifecycle-mgmt/data-historization
- https://docs.semarchy.com/saas/reference/design/objects/CertificationJob
- https://docs.semarchy.com/saas/reference/design/objects/DataRetentionPolicy

## Ask the product
- Write every SemQL expression with sdp-semql.
- Build and lint after each change (sdp-design).
- Never invent a property: take it from a recipe, a build error, or its section of the
  reference page (`docs get reference/design/objects/<Type> --section <property>`).

## Decide
- Order tasks: referenced data first, then hubs, then the entities that reference them, then associations.
- A job that certifies a matched entity also certifies the entities that reference it.
- Loads, demo data included: one integration job whose tasks cover every loaded entity, in
  dependency order (ordered-full-job). Never a stepper (`DAJ_<Stepper>`), duplicates
  (`DUJ_<Entity>`) or delete (`DDJ_<Entity>`) job the platform generates: each certifies its
  own entity (`SDP-LOAD-JOB`).
- One queue per set of entities: jobs that certify the same entity share a queue; only
  jobs on disjoint entities get their own.
- Exactly one retention policy; override per entity only what differs.
- Historize what users need to audit; enable history browsing in the application.

## Recipes
| Recipe | Use when |
|---|---|
| [ordered-full-job](references/recipes/ordered-full-job.md) | one load brings related entities |
| [jobs-and-queues](references/recipes/jobs-and-queues.md) | feeds arrive separately and must not wait for each other |
| [trimmed-basic-tasks](references/recipes/trimmed-basic-tasks.md) | a basic entity has its own job |
| [retention-and-history](references/recipes/retention-and-history.md) | data is kept, purged or audited per entity |

## Until the product checks it
- The default task order is wrong as soon as an entity looks up reference data.
- Tasks compile in the order written; the build does not check that parents come first or
  that referenced entities are in the job.
- Matched entities need a job that matches and consolidates them; the build accepts
  `matchEnabled: false` on a fuzzy-matched entity.
- The build does not check queues: one entity in jobs on two queues builds green.
- An entity in no certification job builds green, and its loads have no proper job
  (`SDP-JOB-INTEGRATION`); `load check` reports a payload whose job does not certify every
  entity it carries (`SDP-LOAD-JOB`).
- Two retention policies build green; the compiled data product keeps only one.
- Retention runs only once the purge job is scheduled; history starts at the next deploy.

## Done when
The build is green, lint is clean, and `DESIGN.md` records the decisions.
