# Recipe: form tabs for long forms

**Evidence:** common in reviewed models. Build-validated in `examples/ui` (`BookForm`,
`BookStepper`).

**When:** one record has distinct groups of attributes (identity, editorial content, an exceptional
state) and a single tab scrolls.

**Shape:** one `FormTab` per group; a tab that applies in one state only gets a SemQL
`visibleValue`; the stepper walks the always-visible tabs as successive form steps.
```yaml
formTabs:
- _type: FormTab
  _name: Book
  label: Book
  visibleValue: '1'
  visibleValueInterpreter: LITERAL
  displayFormTabAs: ICON_LABEL
  iconUrl: images://mdi/book-open-variant.svg
  content: []          # two-column layout
- _type: FormTab
  _name: Editorial
  label: Editorial
  visibleValue: '1'
  visibleValueInterpreter: LITERAL
  displayFormTabAs: ICON_LABEL
  iconUrl: images://mdi/text-box-outline.svg
  content: []
- _type: FormTab
  _name: Withdrawal
  label: Withdrawal
  visibleValue: Status = 'WITHDRAWN'
  visibleValueInterpreter: SEMQL
  displayFormTabAs: ICON_LABEL
  iconUrl: images://mdi/archive-arrow-down.svg
  content: []
```
In the stepper: a `FormStep` with `formTab: LibraryHub.entities.Book.forms.BookForm.Book`, then a
second one with `….BookForm.Editorial`.

**Traps:**
- Related records are business view transitions, not tabs (sdp-business-views).
- A tab or field named like a business view transition makes the application refuse to load
  (lint `SDP-BV-TRANSITION-NAME`).
- Do not walk a conditional tab in a creation stepper: a new record has no status, so the
  condition is false.

**Docs:** …/display-components/form, …/display-components/stepper
