# Recipe: chart filters

**Evidence:** exported applications write filters as `{attribute, operator, value}`. The
import accepts a filter without an operator, then the Issues report lists "Missing mandatory
value". Checked by `dashboards check` (`SDP-DASH-FILTER-OPERATOR`) on
`examples/apps/dashboards/EnergyPortfolioAnalytics`.

**Filters** (a chart's `filters`, or a CHART item's `filters` in a dashboard):
```yaml
filters:
- {attribute: Commissioning year, operator: NOT_EQUALS, value: (unknown)}
```
`operator` is mandatory. EQUALS and NOT_EQUALS are seen in exports; `dashboards check`
warns on any operator outside its list. Filters combine with AND, and dashboard filters
apply on top of chart filters. A NUMBER attribute takes an unquoted number.

**Docs:** …/mdm-app/dashboards/connect-to-data, …/mdm-app/dashboards/chart-configuration
