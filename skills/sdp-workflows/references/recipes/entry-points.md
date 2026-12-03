# Recipe: entry points

**Evidence:** build-validated in `examples/showcase`; the mail recipient on a copy of it
(CLI 2.0.0); the start events from their reference pages.

**Start from a selected record:** `StartFromSelectionEvent` with `authoredEntity`,
`selectionSourceType: GOLDEN_DATA` and `initiatorRequiredRole`; then a
`StartWorkflowEntityAction` in the entity's action set:
```yaml
- _type: StartWorkflowEntityAction
  _name: RequestChange
  label: Request a change
  useCustomLabel: true
  startEvent: AssetRegistry.workflows.AssetChangeApproval.Start
  waitDialogEnabled: false
```

**Tasks:** each `UserTask` names the `application`, the `stepper` used to edit, and a
`myTasksConfiguration.collection`. Add a `MyTasksAction` with a badge to the application.

**Data scope:** `dataScope` declares the root entity (`cardinality: SINGLE_RECORD` for a
one-record request) and, if needed, child entities through their reference.

**What starts a workflow:** only records of its root entity: a selected record, an empty
selection (a new one), a selected parent (new ones under it), or a finished batch of a job
(`StartFromCompleteBatchEvent`). Creating a record of another entity starts nothing: root
the workflow on the entity whose records start it.

**Mail to an address on the record:** `sourceType: SEMQL_EMAILS` with `semqlValue:
CurrentDataSet.<Entity>.<Attribute>` (the entity's name, not the `RootEntity` `_name`)
builds on CLI 2.0.0 with a `SINGLE_RECORD` scope; a bare attribute fails ("can't access").
Not runtime-validated: send a test mail first.

**Docs:** …/Workflow/steps/start-from-selection-event, …/Workflow/steps/send-email-automation,
reference/design/semql/semql-built-in-attributes (`DataSet`), …/Application/application-actions/open-my-tasks
