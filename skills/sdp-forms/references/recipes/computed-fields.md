# Recipe: computed fields (embedded page, summary)

**Evidence:** rare in reviewed models. Build-validated in `examples/ui` (`BranchForm`).

**When:** the screen needs something derived for display only: a map or page from a URL, a
one-line summary of child records. Nothing is stored, so no enricher has to maintain it.

**Shape:** the field `value` is a SemQL expression instead of an attribute name.
```yaml
- _type: ObjectField
  _name: LocationMap
  value: "'https://www.openstreetmap.org/export/embed.html?bbox=' || (Longitude - 0.01) || '%2C' || (Latitude - 0.01) || '%2C' || (Longitude + 0.01) || '%2C' || (Latitude + 0.01)"
  useCustomLabel: true
  label: Map
  dataType: STRING
  authoringMode: force-browsing
  componentProperties:
    sourceType: url
    sourceTypeValueInterpreter: LITERAL
    objectHeight: '260'
```
A summary of child records is a `MarkdownField`: read
[markdown-summary](markdown-summary.md) first, it has the runtime traps.

**Traps:**
- `lookup … end` needs its `end`, takes `where` before `order by`, and resolves attributes on the
  child entity (sdp-semql).
- Keep `authoringMode: force-browsing`: in a stepper an editable `MarkdownField` is a rich-text
  editor, not rendered content.
- Inline HTML: set `color` whenever you set a `background` (else white on white); only `style=`
  works (`border="1"`, `bgcolor` are dropped); images need `<img style="max-width:100%">`.
- Hide the map's section while coordinates are empty (`visibleValue` with `SEMQL`).
- Point an `ObjectField` at an embeddable URL; many sites refuse to be framed.

**Docs:** …/display-components/form, guides/design/start/learn-semql
