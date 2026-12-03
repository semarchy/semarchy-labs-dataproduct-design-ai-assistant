# Recipe: routed approval

**Evidence:** occasional in reviewed models. Build-validated in `examples/showcase`
(`AssetChangeApproval` › `Route`).

**When:** some requests need an extra approval.

```yaml
- _type: Router
  _name: Route
  label: High priority?
  position: {x: -200, y: 0}
  routes:
  - _type: Route
    _name: HighPriority
    label: High priority
    index: 0
    condition: WorkflowInstance.Priority = 'HIGH'
    toStep: AssetRegistry.workflows.AssetChangeApproval.ManagerApproval
    bendPoints: []
  - _type: Route
    _name: Standard
    label: Standard
    index: 1                     # last route, no condition: the default
    toStep: AssetRegistry.workflows.AssetChangeApproval.Approval
    bendPoints: []
```
Let the initiator set the priority: `startupParameters.priorityParamSupported: true`.
Routes are evaluated by ascending `index`; only the last one may omit its condition.

**Traps:** constant conditions make the router useless. Each extra approval task has its
own approve and reject transitions.

**Docs:** …/Workflow/steps/router
