# Recipe: dashboard and workflow tiles

**Evidence:** occasional in reviewed models (dashboard tiles in 5 of 13, workflow tiles
in 4; every workflow tile starts from an empty selection; tile parameters not seen).
Build-validated in `examples/apps`.

**When:** a quick-access entry opens a dashboard or starts a process.

**Dashboard tile:**
```yaml
- _type: OpenDashboardAction
  _name: SolarFleet
  label: Solar fleet dashboard
  icon: images://mdi/solar-power.svg
  dashboardApplication: EnergyPortfolioAnalytics   # letters, digits, underscores
  dashboard: GenerationMix
  parameters:
  - _type: ActionDashboardParameter
    _name: Technology              # exactly the parameter name in Dashboard Builder
    value: SOLAR
    valueInterpreter: LITERAL
```
**Workflow tile:**
```yaml
- _type: StartWorkflowAction
  _name: RegisterZone
  label: Register a grid zone
  startEvent: EnergyPortfolio.workflows.RegisterGridZone.Start  # StartFromEmptySelectionEvent
  requiredRole: PortfolioSteward
```

**Traps:**
- Dashboard application, dashboard and parameter names are plain strings: neither the
  build nor the deploy resolves them. Copy them from Dashboard Builder.
- With `valueInterpreter: SEMQL`, a bare word is read as an attribute and the build
  fails; quote literals (`'SOLAR'`).
- A tile has no selected record. Start record-based workflows from the entity's action
  set (sdp-workflows › entry-points).
- `workflow` is deprecated; set `startEvent` only. The build checks it is a start event.
- Give the tile the start event's `initiatorRequiredRole` as `requiredRole`.

**Docs:** …/application-actions/open-dashboard, …/application-actions/start-workflow
