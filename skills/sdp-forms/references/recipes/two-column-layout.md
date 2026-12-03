# Recipe: two-column layout with nested containers

**Evidence:** common in reviewed models. Build-validated in `examples/ui` (`BookForm`).

**When:** a tab holds more than a handful of fields, or a picture, link or map belongs beside them.

**Shape:** tab → one `ROW` container → two `COLUMN` containers sized by `relativeWidth` →
sections → `ROW` containers for the fields that sit side by side.
```yaml
content:
- _type: FormContainer
  _name: Columns
  layoutDirection: ROW
  content:
  - _type: FormContainer
    _name: MainColumn
    layoutDirection: COLUMN
    relativeWidth: 66
    content:
    - _type: FormSection
      _name: Authorship
      label: Authorship
      layoutDirection: COLUMN
      content:
      - _type: ReferenceField
        _name: FDN_Author
        # value, useCustomLabel, dataType, referencedEntity
      - _type: FormContainer
        _name: OriginRow
        layoutDirection: ROW
        content: []        # two or three fields side by side
  - _type: FormContainer
    _name: SideColumn
    layoutDirection: COLUMN
    relativeWidth: 33
    content: []            # cover image and link sections
```

**Traps:**
- `relativeWidth` is a percentage in steps of 5, plus 33 and 66; `34` fails the build.
- Containers are part of a field's qualified name. A stepper's `fdnFormField` spells the whole
  path (`…BookForm.Book.Columns.MainColumn.Authorship.FDN_Author`); rename a container and the
  build reports "Unknown reference".
- Field names are unique in the whole form file, container names too, and siblings never share a
  name, whatever their type.
- A `FormContainer` has no `visibleValue` (schema error): hide its section or its fields instead.

**Docs:** …/display-components/form, reference/design/objects/Form
