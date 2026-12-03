# Recipe: dynamic read-only and conditional visibility

**Evidence:** occasional in reviewed models. Build-validated in `examples/ui` (`EditionForm`).

**When:** fields lock once a record reaches a status, and some fields apply to one kind of record only.

**Shape:** an enricher computes one helper flag; each lockable field reads it in a SemQL
`authoringMode`; sections and fields carry a SemQL `visibleValue`.
```yaml
- _type: TextField
  _name: Isbn
  value: Isbn
  useCustomLabel: false
  dataType: STRING
  authoringMode: CASE WHEN IsLocked = '1' THEN 'force-read-only' ELSE 'auto' END
  authoringModeValueInterpreter: SEMQL
- _type: TextField                  # helper: on the form, never shown
  _name: IsLocked
  value: IsLocked
  useCustomLabel: false
  dataType: STRING
  visibleValue: '0'
  visibleValueInterpreter: LITERAL
  authoringMode: force-browsing
  authoringModeValueInterpreter: LITERAL
- _type: FormSection                # sibling section, shown for digital formats only
  _name: DigitalAccess
  label: Digital access
  layoutDirection: COLUMN
  visibleValue: Format IN ('EBOOK', 'AUDIO')
  visibleValueInterpreter: SEMQL
  content: []                       # EbookUrl with its own visibleValue: Format = 'EBOOK'
```
In the stepper, run the enricher on form open and on change (sdp-steppers › live-enrichment-validation).

**Traps:**
- The build checks the SemQL, not the mode strings: only `auto`, `force-read-only` and
  `force-browsing` are valid, yet `read-only` builds green. Every CASE branch returns one of the three.
- A hidden field does not hide its section heading: put helpers in a section with visible fields.
- Compare a list-of-values attribute with its code, not its label.

**Docs:** …/display-components/form, guides/design/start/learn-semql
