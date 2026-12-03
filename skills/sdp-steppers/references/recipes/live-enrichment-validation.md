# Recipe: live enrichment and validation

**Evidence:** common in reviewed models (step triggers rare). Build-validated in
`examples/ui` (`LoanStepper`, `BookStepper`). `MANDATORY` step validations
deploy-validated on a SaaS sandbox, October 2026.

**When:** derived values (a due date, a status, a lock flag) must appear while the user types, and
errors must show before the record is saved.

**Shape:** on the `FormStep`:
```yaml
formStepEnrichers:
- enricher: LibraryHub.entities.Loan.enrichers.ComputeDueDate
  executedOnDataChange: true
- enricher: LibraryHub.entities.Loan.enrichers.ComputeLoanStatus
  executedOnFormOpen: true
  executedOnDataChange: true
formStepValidations:
- validationType: CHECK
  validator: LibraryHub.entities.Loan.validations.DueAfterLoan
  executedOnFormOpen: true
  executedOnDataChange: true
- validationType: MANDATORY
  attribute: LibraryHub.entities.Loan.Loan.BorrowerName
  executedOnDataChange: true
stepTriggers:
- _type: StepEnricherTrigger
  _name: StatusOnExit
  enricher: LibraryHub.entities.Loan.enrichers.ComputeLoanStatus
  event: ON_STEP_EXIT_PRE_VALID
stepTransitionValidations:
- onStepExit: BLOCK
  validationType: CHECK
  validator: LibraryHub.entities.Loan.validations.DueAfterLoan
```
On the stepper, `stepperFinishValidations` (`onStepperFinish: BLOCK | WARN | SKIP`) runs a last check.

**Decide:** SemQL enrichers on open and change; a call to an external service on a button
(`executedOnButtonClick: true`); validations on open and change.

**Traps:**
- The build rejects an enricher bound to another entity, but accepts a validator or a
  `MANDATORY` attribute of another entity: check every FQN by hand.
- Events depend on the step kind: `ON_COLL_STEP_*` on a form step fails the build.
- A value enriched on change only stays empty until the first edit: add `executedOnFormOpen`.

**Docs:** …/display-components/stepper (form step triggers), reference/design/objects/Stepper
