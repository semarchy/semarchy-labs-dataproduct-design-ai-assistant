---
name: sdp-forms
description: Design Semarchy forms — tabs, sections, containers, field types, conditional visibility, embedded collections, charts and dashboards. Use when a record screen must show or edit attributes. Not for related-record tabs (sdp-business-views).
metadata:
  domain: experience
  group: screens
---

# Forms

## Docs (on demand)
Open a page only for a question this skill and its recipes leave open (sdp-design › Docs).
- https://docs.semarchy.com/saas/guides/design/app-design/build/app-components/display-components/form
- https://docs.semarchy.com/saas/reference/design/objects/Form

## Ask the product
- Write every SemQL expression with sdp-semql.
- Build and lint after each change (sdp-design).
- Never invent a property: take it from a recipe, a build error, or its section of the
  reference page (`docs get reference/design/objects/<Type> --section <property>`).
- The build checks the SemQL of `visibleValue`, `authoringMode`, computed field values, form
  collection filters and field `componentProperties`, and that field and container names are unique.

## Decide
- A group of attributes belongs to the form; related records belong to business view transitions.
- List every attribute you want; hide working attributes (matching keys, caches) from forms and tables.
- Avoid long scrolling: split into tabs or two columns.
- Display-only values (a map, a summary of children) are computed fields, not stored attributes.
- A chart or dashboard tab in a form (`FormChart`, `FormDashboard`): sdp-dashboards ›
  embed-in-app (build-validated); lint resolves their names (`SDP-DASH-REF`).
- Scaffold's form (sdp-design › scaffold) is a starting point: sections by what fields hold,
  two columns above six fields, help texts from descriptions, enricher outputs `force-browsing`,
  matching keys left off. Regroup by business meaning with patches.
- Not in the Form schema: a collapsible section, a record header card. Use tabs (form-tabs) and
  put the key fields in the first section.

## Recipes
| Recipe | Use when |
|---|---|
| [label-icons-and-images](references/recipes/label-icons-and-images.md) | email or phone rows with icons; image and document fields |
| [two-column-layout](references/recipes/two-column-layout.md) | a tab has many fields, or an image or map belongs beside them |
| [dynamic-read-only](references/recipes/dynamic-read-only.md) | fields lock by status or apply to one kind of record |
| [embedded-form-collection](references/recipes/embedded-form-collection.md) | a short filtered list of related records sits in the form |
| [computed-fields](references/recipes/computed-fields.md) | an embedded page or a summary of children, computed for display |
| [markdown-summary](references/recipes/markdown-summary.md) | children read at a glance, not edited: one SemQL expression, its traps |
| [runtime-check-expressions](references/recipes/runtime-check-expressions.md) | a field expression to test on the tenant, or an app 500 to explain |
| [form-tabs](references/recipes/form-tabs.md) | one record has distinct groups, or a stepper walks it in stages |

## Until the product checks it
- A form element named like a business view transition makes the application refuse to load
  (lint `SDP-BV-TRANSITION-NAME`).
- `authoringMode` accepts any string: only `auto`, `force-read-only` and `force-browsing` work.
- A field hidden with `visibleValue: '0'` leaves its section heading on screen.
- The same children shown as a form collection and as a transition appear twice.
- Embedded web pages do not render in a markdown field; use an `ObjectField` with `sourceType: url`.
- Keep computed fields `force-browsing` so a stepper never offers them for editing.
- A Markdown field is one expression, with a content height, short enough for a URL
  (`SDP-SEMQL-MARKDOWN-CONCAT`, `SDP-FORM-MARKDOWN-HEIGHT`, `SDP-SEMQL-MARKDOWN-SIZE`);
  embedded collections per tab follow the guidelines (`SDP-FORM-EMBEDDED-MAX`).

## Done when
The build is green, lint is clean, and `DESIGN.md` records the decisions.
