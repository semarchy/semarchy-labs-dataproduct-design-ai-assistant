# Recipe: column types beyond text

**Evidence:** occasional in reviewed models (image and hyperlink rare, chips not seen).
Build-validated in `examples/ui` (`BookCollectionView`).

**When:** a table shows codes, several values, dates, pictures or links.

| Attribute | Column | Key `componentProperties` |
|---|---|---|
| list of values | `MenuColumn` | `textColor`, `cellBackgroundColor` (SemQL allowed) |
| multi-valued list of values | `ChipsColumn` | `chipMaxWidth` |
| Date | `DateColumn` | `displayFormat: dd/MM/yyyy` |
| image URL | `ImageColumn` | `imageSourceType: url`, `imageMode: fit`, `imageAlign` |
| web address | `HyperlinkColumn` | `linkSourceType: url`, `linkTarget: new-window` |
| reference | `ReferenceColumn` (`FDN_<role>`) | `displayType: hyperlink` |

```yaml
- _type: MenuColumn
  _name: Status
  value: Status
  useCustomLabel: false
  dataType: STRING
  columnAlign: LEFT
  visibleByDefault: true
  componentProperties:
    textColor: "CASE WHEN Status = 'WITHDRAWN' THEN 'css: #b71c1c' ELSE 'css: #1b5e20' END"
    textColorValueInterpreter: SEMQL
- _type: HyperlinkColumn
  _name: InfoUrl
  value: InfoUrl
  useCustomLabel: false
  dataType: STRING
  columnAlign: LEFT
  visibleByDefault: true
  componentProperties:
    linkSourceType: url               # default is content
    linkSourceTypeValueInterpreter: LITERAL
    linkTarget: new-window
    linkTargetValueInterpreter: LITERAL
    linkDisplayText: "'Open ' || BookCode"
    linkDisplayTextValueInterpreter: SEMQL
```

**Traps:**
- In a column the build checks `componentProperties` names, not values: a SemQL typo in a colour
  or link text, or `imageAlign: centre`, builds green.
- Docs disagree on `imageAlign`: `middle_center` (image column page), `middle-center` (image
  field page, CLI schema). Both build; rendering not validated here.
- The column type is not matched to the attribute: a menu on free text or a date column on a
  string builds green.

**Docs:** …/display-components/collection-view, reference/design/objects/CollectionView
