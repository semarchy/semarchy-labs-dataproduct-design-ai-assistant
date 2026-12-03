# Recipe: conditional multi-attribute derivation

**Evidence:** enricher `condition`s are common in reviewed models, `FID_<role>` targets
occasional. Build-validated in
`examples/certification` (`Practitioner.MapSpecialty`).

**When:** some records arrive without a reference key that a rule can derive from another
value, and you want to know which records were derived.

**Shape:** one enricher; a `condition` selects only the records to fix; one expression per
target. The reference key is written through `FID_<toRoleName>`; a status attribute
records the outcome.

```yaml
_type: SemQLEnricher
_name: MapSpecialty
label: Map specialty
entity: ClinicNetwork.entities.Practitioner.Practitioner
enricherExecutionScope: PRE_CONSO
condition: FID_Specialty IS NULL AND SpecialtyHint IS NOT NULL
semQlEnricherExpressions:
- attributeName: FID_Specialty
  expression: CASE WHEN UPPER(SpecialtyHint) LIKE '%CARDIO%' THEN 'CARD' WHEN … ELSE NULL END
- attributeName: SpecialtyMapping
  expression: CASE WHEN UPPER(SpecialtyHint) LIKE '%CARDIO%' OR … THEN 'DERIVED' ELSE 'UNMAPPED' END
```

**Traps:**
- Records outside the `condition` are not enriched, so a key sent by the source is kept.
- Keep the tests of both `CASE` expressions identical, or key and status disagree.
- `FID_`, `FDN_` and navigation use the reference's `toRoleName`, not the entity name
  (verified: renaming the role breaks `FID_Region` with "can't access").
- A derived code missing from the referenced entity fails the reference check. Certify the
  referenced entity first (sdp-certification-jobs › ordered-full-job).

**Docs:** guides/design/certification/enrichment/enrichment-rules,
reference/design/objects/SemQLEnricher (`condition`)
