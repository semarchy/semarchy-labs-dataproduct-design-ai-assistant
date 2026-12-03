# Recipe: query attributes and measure formats

**Evidence:** exported applications carry five flags on every attribute. The import accepts a file without them, then the Issues
report lists "Missing mandatory value". Checked by `dashboards check` (`SDP-DASH-ATTR-FLAGS`) on `examples/apps/dashboards/EnergyPortfolioAnalytics`.

**Attributes:** one per quoted alias, same spelling and case, all five flags:
```yaml
attributes:
  PlantId: {dataType: NUMBER, usableAsMeasure: true, usableAsDimension: true,
    usableAsTimeDimension: false, showInDrilldown: true, sortable: true,
    format: {decimalPlaces: 0, showThousandsSeparator: false}}
  Technology: {dataType: TEXT, usableAsMeasure: false, usableAsDimension: true,
    usableAsTimeDimension: false, showInDrilldown: true, sortable: true}
  Commissioning date: {dataType: DATE, usableAsMeasure: false, usableAsDimension: true,
    usableAsTimeDimension: true, showInDrilldown: true, sortable: true}
```
- `usableAsTimeDimension`: `true` for DATE and DATETIME, else `false`. The docs say the
  checkbox is "for future use"; the Issues report still requires a value.
- A chart cannot use an attribute as a dimension or a measure its flags exclude: an id
  you count needs `usableAsMeasure: true`.
- `format` only on NUMBER.

**Measures:** a chart formats each measure in its own display properties (create-chart,
step Measures); an attribute's `format` does not reach a count. Give each count an integer format:
```yaml
measures:
- {name: Plants, attribute: PlantId, aggregationType: CNT, format: {decimalPlaces: 0}}
```
Not validated: no docs page shows `format` under a measure; the key comes from the chart
editor's YAML (field report). `SDP-DASH-COUNT-FORMAT` (info) flags a count without it. An
import without issues does not prove the look: open the tile at the persona's screen size.

**Docs:** …/mdm-app/dashboards/connect-to-data, …/mdm-app/dashboards/create-chart
