---
name: sdp-dashboards
description: Design dashboards for a Semarchy data product that answer each persona's questions — KPIs, charts, slicers, data quality views — as a Dashboard Builder application kept as YAML, then show them in the data app as tiles, charts in forms or dashboard tabs. Use for dashboards, KPIs, charts, analytics or reporting on golden data. Not for the navigation itself (sdp-applications) or the look (sdp-branding).
metadata:
  domain: experience
  group: look
---

# Dashboards

## Docs (on demand)
Open a page only for a question this skill and its recipes leave open (sdp-design › Docs).
- https://docs.semarchy.com/saas/guides/use/mdm-app/dashboards/design-dashboards
- https://docs.semarchy.com/saas/guides/use/mdm-app/dashboards/chart-design
- https://docs.semarchy.com/saas/guides/use/mdm-app/dashboards/YAML-dashboards
- https://docs.semarchy.com/saas/reference/design/objects/Form/form-chart and `form-dashboard`

## Ask the product
Helper: `node <plugin>/tools/sdp-bridge.mjs`, always with `--data-product-folder src/<DP>`.
- `dashboards catalog` lists the SQL names: each entity kind's tables and `b_` columns,
  columns, keys, list-of-values codes, each proven or documented. Write SQL from it, never from labels.
- `dashboards check dashboards/<App>` checks queries, charts, slicers, parameters, layout
  and every table and column against the model (`SDP-DASH-*`).
- `dashboards pack dashboards/<App>` builds the import ZIP; who imports it, when: app-files.
- Lint (sdp-design) resolves every dashboard name the data product uses (`SDP-DASH-REF`).

## Decide
1. **Start from the personas** in `DESIGN.md`: for each, the three questions they ask,
   the decision each answer drives, and where they look (persona-dashboards).
2. **One question per tab**, numbers first, then the chart that explains them, then the
   detail; labels and titles follow the guidelines (`SDP-DASH-TITLE-LENGTH`).
3. **Pick where it shows**: a navigation tile for a portfolio view, a chart in a form for
   one record's context, a dashboard tab in a form for a record scorecard (embed-in-app).
4. **Write the queries** from the catalog (query-patterns), their attributes and filters
   (query-attributes, chart-filters), then the files (app-files).

## Recipes
| Recipe | Use when |
|---|---|
| [persona-dashboards](references/recipes/persona-dashboards.md) | choosing dashboards and KPIs per persona |
| [dashboard-layout](references/recipes/dashboard-layout.md) | tabs, grid, chart types |
| [query-patterns](references/recipes/query-patterns.md) | writing the SQL over golden data |
| [query-attributes](references/recipes/query-attributes.md), [chart-filters](references/recipes/chart-filters.md) | attribute flags, count formats; filters |
| [embed-in-app](references/recipes/embed-in-app.md) | tiles, form charts, form dashboard tabs |
| [drilldown-to-records](references/recipes/drilldown-to-records.md) | from a chart to its rows and records |
| [app-files](references/recipes/app-files.md) | the YAML files, packing and importing |

## Until the product checks it
- The import accepts anything, and no API or CLI returns the Dashboard Builder's Issues
  report. After each import, open the Issues page and each dashboard with the host's
  browser tool; without one, ask the user once to paste the Issues page.
- Flags, operators, formats: query-attributes, chart-filters (`SDP-DASH-ATTR-FLAGS`,
  `SDP-DASH-FILTER-OPERATOR`, `SDP-DASH-COUNT-FORMAT`).
- Names (application, dashboard, tab, chart, parameter) are plain strings for the build: a
  form chart with a wrong parameter renders nothing, with no message (`SDP-DASH-REF`).
- A query runs only when a tile opens: a wrong table or column shows as an error in
  front of the user (`SDP-DASH-SQL-NAME`).

## Done when
`dashboards check` and lint are clean, the build is green, the Issues report is empty
(seen in the browser or pasted by the user), each persona's questions map to a tab, and
`DESIGN.md` › Dashboards gives each dashboard's persona, question and place.
