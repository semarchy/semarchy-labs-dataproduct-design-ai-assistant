# Recipe: post-consolidation derivation

**Evidence:** POST_CONSO enrichers are rare in reviewed models. Build-validated in
`examples/certification` (`Clinic.GoldenClinicSummary`).

**When:** a value is computed from the surviving golden values (display name, completeness
score), not from each source record.

**Shape:** `enricherExecutionScope: POST_CONSO` on a fuzzy-matched or ID-matched entity,
reading the entity's own golden attributes.

```yaml
_type: SemQLEnricher
_name: GoldenClinicSummary
label: Golden clinic summary
entity: ClinicNetwork.entities.Clinic.Clinic
enricherExecutionScope: POST_CONSO
semQlEnricherExpressions:
- attributeName: DisplayName
  expression: ClinicName || COALESCE(' (' || City || ')', '')
- attributeName: CompletenessScore
  expression: (CASE WHEN ClinicName IS NULL THEN 0 ELSE 25 END) + (CASE WHEN City IS NULL THEN 0 ELSE 25 END) + …
```

**Traps:**
- Basic entities support only pre-consolidation enrichment. The build accepts POST_CONSO on
  a basic entity and the enricher never runs; lint `SDP-ENR-POSTCONSO-BASIC` reports it.
- On PostgreSQL, concatenating NULL gives NULL: wrap optional parts in `COALESCE`.
- Matching runs before this scope: never use the result in a match rule.
- Avoid lookups over child roles: a job certifies entities one task after another, so
  children of the same load are not certified yet (sdp-certification-jobs › ordered-full-job).

**Docs:** guides/design/certification/enrichment/enrichment-rules (execution scope),
reference/design/objects/SemQLEnricher
