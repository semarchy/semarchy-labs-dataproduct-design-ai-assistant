# Recipe: matching-prep chain

**Evidence:** `afterEnrichers` chains are common in reviewed models. Build-validated in
`examples/certification` (`Clinic`: `NormalizeClinicName`, then `PhoneticClinicName`).

**When:** a match key is built in steps and a later step reads what an earlier one wrote.

**Shape:** step 1 writes normalized technical attributes; step 2 declares `afterEnrichers`
and reads them. Same entity, same scope (PRE_CONSO). Match rules and binning use only the
prepared attributes.

```yaml
# step 1, NormalizeClinicName
- attributeName: ClinicNameNorm
  expression: BTRIM(REGEXP_REPLACE(UPPER(ClinicName), '[[:punct:][:space:]]+', ' ', 'g'))
# step 2
_type: SemQLEnricher
_name: PhoneticClinicName
label: Phonetic clinic name
entity: ClinicNetwork.entities.Clinic.Clinic
enricherExecutionScope: PRE_CONSO
afterEnrichers: ClinicNetwork.entities.Clinic.enrichers.NormalizeClinicName
semQlEnricherExpressions:
- attributeName: ClinicNamePhonetic
  expression: METAPHONE(ClinicNameNorm, 8)
```

**Traps:**
- Without `afterEnrichers` the order is the build's: the compiled data product lists SemQL
  enrichers before REST client enrichers, each group by name. Declare every dependency.
- The build rejects an unknown name, a cycle, and an enricher of another entity, but accepts
  a dependency on a `NONE` or `POST_CONSO` enricher, which cannot run before a PRE_CONSO one.
- Write prepared values to their own attributes (`searchable: false`), never over the source.
- `[^A-Z0-9 ]` after `UPPER` deletes accented letters; remove punctuation instead, and
  transliterate first ([transliterate-before-folding](transliterate-before-folding.md)).
- Test each key with variant values before loading (sdp-matching › test-keys-with-variants).

**Docs:** guides/design/certification/enrichment/enrichment-rules,
reference/design/objects/SemQLEnricher (`afterEnrichers`)
