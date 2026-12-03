# Recipe: dashboard layout and chart choice

**Evidence:** chart types from the chart-design page; grid sizes from imported dashboards.
Checked by `dashboards check` (`SDP-DASH-LAYOUT`).

**Grid:** 12 columns; items wrap. Heights in pixels.
- KPI strip: `cells: 3` x 4 (or 2 x 6), `height: 180`; add a TEXT item to explain.
- Story row: main chart `8` + ranking or explanation `4`, height 320 to 380.
- Two-up `6 + 6`; detail table `12`, height 500 to 800; slicers `2` beside their charts.
- About ten items per tab at most. Tab labels and chart titles: short noun phrases, the
  question in a TEXT item or the chart `documentation` (GUIDELINES.md › GL-DASH-*).

**Chart choice:**
| To show | Chart |
|---|---|
| one figure | NUMBER (CNT on the id, SUM on a measure) |
| share of a whole, few categories | DONUT (dimension in `columns`) |
| ranking | BAR, sorted by measure DESC |
| change over time | COLUMN or LINE, text year or month, sorted ASC |
| two measures, two scales | COMBINED |
| hierarchy | TREEMAP or SUNBURST |
| against a target | GAUGE |
| records | PIVOT_TABLE (rows only) |

**Dashboard file:**
```yaml
label: Generation mix
parameters:
- name: Technology               # identifier: a tile or form passes it by name
  appliesTo: [{dashboardChartName: Plants, queryAttribute: Technology}]
tabs:
- name: Overview
  label: Overview
  displayAs: LABEL
  content:
  - {type: CHART, name: Plants, chart: KpiPlants, label: null, cells: 3, height: 180}
  - {type: SLICER, name: TechnologySlicer, label: Technology, cells: 2,
     appliesTo: [{dashboardChartName: Mix, queryAttribute: Technology}]}
```
**Traps:** `appliesTo` names an *item*, not a chart; its attribute must be a dimension of
that chart or in its `additionalParameters`. A PIVOT_TABLE with a `columns` dimension showed
only its row headers in a field report (not validated): for a matrix, use a BAR with the
second dimension in `columns` (`BarIssuesByRule`).

**Docs:** …/dashboards/chart-design, …/dashboards/design-dashboards
