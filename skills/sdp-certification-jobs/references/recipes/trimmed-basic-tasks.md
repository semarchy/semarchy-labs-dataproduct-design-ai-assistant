# Recipe: trimmed tasks for a basic entity

**Evidence:** occasional in reviewed models, and only on basic entities. Build-validated in
`examples/certification` (`LOAD_SLOTS`).

**When:** a basic entity (no matcher, no consolidation from several sources) has its own job.

**Shape:** keep source enrichment and validation; turn off the phases a basic entity does
not use. Basic entities support only pre-consolidation enrichment and validation.

```yaml
- _type: ModelJobTask
  _name: AppointmentSlot
  entity: ClinicNetwork.entities.AppointmentSlot.AppointmentSlot
  sourceDataEnrichmentEnabled: true
  sourceValidationEnabled: true
  matchEnabled: false
  consolidationEnabled: false
  consolidatedDataEnrichmentEnabled: false
  postConsoValidationEnabled: false
```

**Traps:**
- Never trim a matched entity: `matchEnabled: false` on a fuzzy-matched entity builds green
  (verified), and that job then skips the match phase.
- `sourceValidationEnabled: false` lets invalid records through without a message.
- Not runtime-validated: what the `false` flags change for a basic entity beyond stating
  intent. The all-`true` default also builds.

**Docs:** reference/design/objects/CertificationJob,
guides/design/certification/certif-execution/certification-jobs,
guides/design/certification/enrichment/enrichment-rules (basic entities)
