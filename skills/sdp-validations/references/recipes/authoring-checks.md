# Recipe: authoring-time checks in steppers and workflows

**Evidence:** `validationType: CHECK` in steppers and workflow transitions is common in
reviewed models; validations with scope `NONE` are rare. Build-validated in
`examples/certification` (`OpenClinicHasRegistryCode`, stepper `AuthorClinic`,
workflow `ClinicOnboarding`).

**When:** a rule applies when people enter data, not to every load.

**Shape:** one `SemQLValidation` with `validationScope: NONE` (certification jobs skip it;
use PRE_CONSO to also check loads), referenced wherever people edit.

```yaml
# FormStep of the stepper
formStepValidations:                 # warns while typing
- validationType: CHECK
  validator: ClinicNetwork.entities.Clinic.validations.OpenClinicHasRegistryCode
  executedOnDataChange: true
stepTransitionValidations:           # checked when leaving the step
- validationType: CHECK
  validator: ClinicNetwork.entities.Clinic.validations.OpenClinicHasRegistryCode
  onStepExit: BLOCK
# UserTaskTransition of the workflow
transitionValidations:
- validationType: CHECK
  validator: ClinicNetwork.entities.Clinic.validations.OpenClinicHasRegistryCode
  onTransitionFinish: BLOCK
```

Also available: `stepperFinishValidations` (`onStepperFinish`) and the types `MANDATORY`,
`UNIQUE` and `DETECT_DUPS`. `LOV` and `FOREIGN` build green but are not deploy-validated yet.

**Traps:**
- One definition, many call sites: never copy the condition into a second validation.
- `BLOCK` stops the user, `WARN` only warns, `SKIP` does not check.
- Unique key checks run during authoring only for basic and ID-matched entities.

**Docs:** reference/design/objects/Stepper/form-step, reference/design/objects/Workflow,
guides/design/modeling/uniqueness
