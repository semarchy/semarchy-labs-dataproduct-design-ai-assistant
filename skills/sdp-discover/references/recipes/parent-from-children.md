# Recipe: a parent value computed from its children

**Evidence:** a field run, October 2026 (a score on a parent, computed from its child
records, lagged one load); the job order is in sdp-certification-jobs › ordered-full-job.

**When:** discovery finds a parent attribute derived from child records: a count, a total, a
score, a latest date, a flag.

**Why flag it:** a job certifies entities one task after another, in dependency order, so
parents before children. An enricher on the parent runs before the children of the same
load are certified: the value reflects the previous load (sdp-enrichers ›
post-consolidation-derivation).

**Shape:** one hypothesis, with these options and a recommended default:

| Option | Gives | Costs |
|---|---|---|
| Stored attribute set by an enricher, and a second load pass | a value stored and historised like any attribute | a demo load runs twice (sdp-demo-data › load-lifecycle); later loads still lag one load |
| Computed field, read at display (sdp-forms › computed-fields) | always current on screen | nothing stored, so no history; it shows the raw value (a list-of-values code, not its label): write the labels into the expression, in the design language |

Record the choice in DESIGN.md › Data quality and in the decision log.

**Traps:**
- Do not reorder the job to fix it: children reference their parents, so parents come first
  (sdp-certification-jobs › ordered-full-job).
- A computed field repeats its labels by hand: keep them in step with the label glossary.

**Docs:** guides/design/certification/enrichment/enrichment-rules (execution scope)
