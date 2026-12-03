# Recipe: parallel review

**Evidence:** occasional in reviewed models. Build-validated in `examples/showcase`
(`AssetJointReview`).

**When:** two teams review the same request at the same time; the workflow continues when
both are done.

```yaml
- _type: ParallelBlock
  _name: Reviews
  transition:
    _type: ParallelBlockTransition
    _name: outgoing
    toStep: AssetRegistry.workflows.AssetJointReview.Apply
  branches:
  - _type: Branch
    _name: FinanceBranch
    index: 0
    steps:
    - {_type: BranchStartEvent, _name: FinanceStart, ...}   # → FinanceReview
    - {_type: UserTask, _name: FinanceReview, ...}          # → FinanceEnd
    - {_type: BranchEndEvent, _name: FinanceEnd, ...}
  - _type: Branch
    _name: FieldBranch
    index: 1
    steps: [...]
```
Steps inside a branch are addressed as
`<workflow>.<block>.<branch>.<step>`. A branch needs a start event, an end event and at
least one step between them.

**Docs:** …/Workflow/steps/parallel-block
