# Recipe: association integrity

**Evidence:** unique keys are occasional in reviewed models, and none lists a reference.
Build-validated in `examples/certification` (`PractitionerClinic`).

**When:** a basic entity links two others (practitioner and clinic) with dates and a
"primary" flag.

**1. Unique pair.** A `UniqueKey` cannot list reference attributes: the build answers
"Unknown reference" for `…PractitionerClinic.FID_Practitioner`. Copy the pair into a
technical attribute with a PRE_CONSO enricher, and key on it.

```yaml
# enricher BuildPairKey
- attributeName: PairKey
  expression: FID_Practitioner || '|' || SEM_CAST_STRING(FID_Clinic)
# UniqueKey OneAssignmentPerPair
validationScope: PRE_CONSO
keyAttributes:
- attribute: ClinicNetwork.entities.PractitionerClinic.PractitionerClinic.PairKey
```

**2. Dates in order:** `StartDate IS NULL OR EndDate IS NULL OR StartDate <= EndDate`.

**3. One primary:** reject a primary link when a sibling is primary too.

```
SEM_CAST_STRING(IsPrimary) <> 'true' OR (lookup count from Practitioner.ClinicAssignments
  where SEM_CAST_STRING(IsPrimary) = 'true' AND AssignmentID <> ParentRecord.AssignmentID end) = 0
```

**Traps:**
- NULL key values are always unique: a pair with a missing side is never reported.
- Basic entities accept only PRE_CONSO validations and unique keys (build error otherwise).
- Not runtime-validated: whether rule 3 sees other links of the same load (a `PrimaryClinic`
  reference on the practitioner makes "one primary" structural), and whether `PairKey` is
  filled during authoring; trigger `BuildPairKey` from the stepper (`formStepEnrichers`).

**Docs:** guides/design/modeling/uniqueness, reference/design/objects/UniqueKey,
guides/design/certification/validation/validation-rules
