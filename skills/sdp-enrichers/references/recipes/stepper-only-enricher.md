# Recipe: stepper-only enricher

**Evidence:** scope `NONE` enrichers are occasional in reviewed models. Build-validated in
`examples/certification` (`SuggestRegion`, stepper `AuthorClinic`).

**When:** a value helps the person entering data (a suggestion, a lookup) and must not be
recomputed by every load.

**Shape:** `enricherExecutionScope: NONE` (never runs in certification jobs), triggered
from the form step of a stepper.

```yaml
# enricher
enricherExecutionScope: NONE
condition: FID_Region IS NULL AND PostalCode IS NOT NULL
semQlEnricherExpressions:
- attributeName: FID_Region
  expression: CASE SUBSTR(PostalCode, 1, 1) WHEN '1' THEN 'NORTH' … ELSE NULL END
# FormStep of the stepper
formStepEnrichers:
- enricher: ClinicNetwork.entities.Clinic.enrichers.SuggestRegion
  executedOnDataChange: true          # also: executedOnFormOpen
- enricher: ClinicNetwork.entities.Clinic.enrichers.RegistryLookup
  executedOnButtonClick: true         # the user clicks to run it
stepTriggers:
- _type: StepEnricherTrigger
  _name: SuggestRegionOnExit
  event: ON_STEP_EXIT_PRE_VALID
  enricher: ClinicNetwork.entities.Clinic.enrichers.SuggestRegion
```

**Traps:**
- `V_BATCHID` is not available in enrichers triggered from steppers.
- Loaded records never get the value: pre-fill it in the load, or give the enricher a scope.
- Use the `condition` so the enricher does not overwrite what the user already chose.

**Docs:** reference/design/objects/Stepper/form-step,
guides/design/app-design/build/app-components/display-components/stepper,
reference/design/semql/semql-built-in-variables
