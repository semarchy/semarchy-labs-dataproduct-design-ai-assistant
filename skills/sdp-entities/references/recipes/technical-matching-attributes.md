# Recipe: technical matching attributes

**Evidence:** rare in reviewed models (2 of 13 mark them as technical), yet a fuzzy matcher on
names needs them. Build-validated in `examples/modeling` (`Owner`, `Vehicle`).

**When:** a matcher compares a cleaned form of a value: normalized name, phonetic key, plate
without separators.

**Shape:** one attribute per key, filled by a PRE_CONSO enricher, never typed, never shown.
```yaml
- _type: EntityAttribute
  _name: OwnerNamePhonetic
  label: Phonetic name
  physicalName: OWNERNAMEPHON
  dataType: String
  length: 20
  searchable: false
  description: 'Phonetic key of the normalized name, computed before matching. AI agent instructions: technical attribute, do not display.'
```
```yaml
# entities/Owner/enrichers/PrepareOwnerMatching.SemQLEnricher.seml
enricherExecutionScope: PRE_CONSO
semQlEnricherExpressions:
- attributeName: OwnerNameNorm
  expression: UPPER(RTRIM(LTRIM(SEM_NORMALIZE(OwnerName))))
- attributeName: OwnerNamePhonetic
  expression: METAPHONE(UPPER(RTRIM(LTRIM(SEM_NORMALIZE(OwnerName)))), 8)
```

**Build-checked:** `TRIM` is not a SemQL function ("function TRIM does not exist"); use
`RTRIM(LTRIM(x))`.

**Traps:**
- Keep them out of forms, collections and search, and repeat it in the entity description so
  agents and designers see it.
- `goldenAttribute: false` builds, but the reference page lists it as unused: do not rely on it.
- A POST_CONSO enricher is too late: matching reads the source data enriched before consolidation.
- Write the expressions with sdp-semql; the matcher itself is in sdp-matching.

**Docs:** guides/design/modeling/entities-attributes, guides/design/certification/match-merge/match-rules
