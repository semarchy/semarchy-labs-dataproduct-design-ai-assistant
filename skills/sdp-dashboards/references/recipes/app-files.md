# Recipe: dashboard application files

**Evidence:** layout from the YAML-dashboards page and from exports; packed and checked in
`examples/apps/dashboards/EnergyPortfolioAnalytics`. Import not run here.

**Folder** `dashboards/<App>/` next to `src/` (App: letters, digits, underscores):
```
.metadata.yaml         version, applicationName (rewritten on import; pack adds it)
app-info.yaml          title, avatar, palette, navigationDrawer, requiredRole, visible
data-sources/<DS>.yaml platformDataSourceName (the data location's datasource), databaseType
queries/<Q>.yaml       dataSource, sql, attributes, queryActions, exportEnabled
charts/<C>.yaml        label, chartType, pivotQuery (query, rows, columns, measures), filters
dashboards/<D>.yaml    label, parameters, tabs
```
File name = object name used in references. Flags: query-attributes; filters: chart-filters.

**app-info.yaml:**
```yaml
title: Energy Portfolio - Analytics
avatar: images://EnergyPortfolio/avatar.svg
palette: {type: MD_COLORFUL, shade: '500'}
navigationDrawer:
  groups:
  - label: Portfolio
    items: [{dashboard: GenerationMix, label: Generation mix, dashboardArguments: []}]
visible: true
```

**Steps:** `dashboards check` → `dashboards pack` → (sdp-prove, with consent, before deploying a data product that links to it)
`sem dm dashboards applications import <App> -i <App>.zip` → open the Issues report in the
Dashboard Builder → fix → repeat. To start from an existing application, `sem dm dashboards
applications export <App> -o <App>.zip` (read-only) and unzip it into the folder.

**Traps:** a wrapping folder in the ZIP fails the import; `pack` puts files at the root.
Attribute flags and filter operators, which the import accepts missing: query-attributes,
chart-filters (`SDP-DASH-ATTR-FLAGS`, `SDP-DASH-FILTER-OPERATOR`). The Issues page: SKILL.md.
Raw `{` `}` in a query action URL must be `%7B` `%7D`.

**Docs:** …/mdm-app/dashboards/YAML-dashboards, …/platform-cli/dm/dashboards
