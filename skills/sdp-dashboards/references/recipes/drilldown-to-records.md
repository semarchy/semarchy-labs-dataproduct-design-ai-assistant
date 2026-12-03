# Recipe: from a chart to the records behind it

**Evidence:** properties from the YAML-dashboards and connect-to-data pages; shape
build- and check-validated in `examples/apps` (`PlantProfile`, `BarIssuesByRule`).
The URLs are the documented examples, not yet clicked on a tenant: open one before a demo.
A field report found dashboards without either: users asked for it after the demo.

**When:** a chart counts or sums business records (GUIDELINES.md › GL-DASH-DRILLDOWN).

**Shape:** `enableDrilldown: true` on the chart opens a table of the rows behind a bar or
slice; `showInDrilldown: true` picks its columns. A query action adds a menu item on each
row that opens a URL with the row's values in `${<query attribute>}`:
```yaml
# charts/<Chart>.yaml
enableDrilldown: true
# queries/<Query>.yaml: expose the record key as an attribute (TEXT) with showInDrilldown
queryActions:
- label: Open plant
  name: OpenPlant
  iconUrl: images://mdi/open-in-new.svg
  requiredRole: ''
  target: NEW_TAB
  url: mdm-app/<DataLocation>/<Application>/browsing/<BusinessView>/${PlantId}
```
A filtered list instead of one record (documented example):
`mdm-app/<DL>/<App>/browsing/<Entity>?fromAction=<BrowseAction>&newFilter=<URL-encoded
{"filterType":"semql","semqlCondition":"<condition with ${Attr}>"}>`.

**Traps:**
- The values are URL-encoded for you; a null becomes an empty string.
- `<DataLocation>` is in the URL: a dashboard for another data location needs its own.
- The fixture writes `/dm/mdm-app/…`; the docs write `mdm-app/…`, relative to the
  platform. Keep the form you clicked on the tenant.

**Docs:** …/dashboards/YAML-dashboards, …/dashboards/connect-to-data
