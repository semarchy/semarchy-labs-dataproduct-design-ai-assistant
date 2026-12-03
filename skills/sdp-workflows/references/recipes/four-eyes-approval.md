# Recipe: four-eyes approval

**Evidence:** common in reviewed models. Build-validated in `examples/showcase`
(`AssetChangeApproval`).

**Flow:** Start (requester role) → Propose (user task, requester) → … → Approval (user task,
**approver role**) → Approve: Submit → End | Reject: Notify requester → End.

```yaml
transitions:                       # on the Approval user task
- _type: UserTaskTransition
  _name: Approve
  toStep: AssetRegistry.workflows.AssetChangeApproval.Apply
  userTaskCompletionRequired: true
  behaviorOnTransition: KEEP_DATA
  transitionValidations:
  - {validationType: DETECT_DUPS, onTransitionFinish: BLOCK}
- _type: UserTaskTransition
  _name: Reject
  toStep: AssetRegistry.workflows.AssetChangeApproval.NotifyRejected
  userTaskCompletionRequired: true
  behaviorOnTransition: REVERT_DATA
```
On Propose's submit transition, add a `CHECK` validation
(`validator: <entity>.validations.<Name>`, `onTransitionFinish: BLOCK`) so incomplete
proposals cannot leave the requester.

**Four eyes:** the approval task requires a different role from the requester. If one
person can hold both roles, say so in `DESIGN.md`; role separation is the control.

**Apply:** `SubmitAutomation` with `integrationJob: <job>` and
`submitUserExpression: WorkflowInstance.InitiatorName`.

**Docs:** …/Workflow/steps/user-task (transitions, transitionValidations)
