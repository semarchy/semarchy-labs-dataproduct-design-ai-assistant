# Recipe: dashboards in the data app

**Evidence:** `FormChart` and `FormDashboard` build on sem-design 2.0.0 in
`examples/apps`; names resolved by lint (`SDP-DASH-REF`). Not run on a tenant here.

**Tile** (a folder entry): `OpenDashboardAction` with `dashboardApplication`,
`dashboard`, `parameters` (`ActionDashboardParameter`); see sdp-applications.

**Chart in a form**, filtered on the record:
```yaml
- _type: FormChart
  _name: ZoneCapacityChart
  label: Capacity in this grid zone
  dashboardApplication: EnergyPortfolioAnalytics
  chart: ZoneCapacityByTechnology
  embeddedMode: CARD                 # or CONTENT
  documentationInterpreter: LITERAL
  showDivider: true
  titlePlacement: TOP
  useCustomLabel: true
  height: 320
  queryAttributes:
  - _type: FormChartParameter
    _name: ZoneCode                  # in the chart's additionalParameters
    value: GridZone.ZoneCode
    valueInterpreter: SEMQL
```
**Dashboard tab in a form** (one tab of a dashboard, as a record scorecard):
```yaml
- _type: FormDashboard
  _name: PlantScorecardDashboard
  dashboardApplication: EnergyPortfolioAnalytics
  dashboard: PlantScorecard
  tab: Overview
  height: 360
  parameters:
  - {_type: FormDashboardParameter, _name: PlantId, value: PlantID, valueInterpreter: SEMQL}
```
**Traps:**
- A `FormChart` parameter that is not a dimension or `additionalParameters` entry of the
  chart renders nothing.
- An embedded tab must stand alone: no slicer that targets another tab.
- Import the dashboard application before deploying the data product that links to it.

**Docs:** …/objects/Form/form-chart, …/objects/Form/form-dashboard
