---
name: sdp-business-views
description: Design Semarchy business views — the root entity, transitions to related records, recursive hierarchies, record lineage and history tabs, filtered views and their navigation entries. Use when users must browse records and their related data, when a tab is missing or duplicated, or when a filtered list shows too few records. Not for the form itself (sdp-forms) or table columns (sdp-collections).
metadata:
  domain: experience
  group: screens
---

# Business views

## Docs (on demand)
Open a page only for a question this skill and its recipes leave open (sdp-design › Docs).
- https://docs.semarchy.com/saas/guides/design/app-design/build/app-components/display-components/business-view
- https://docs.semarchy.com/saas/reference/design/objects/BusinessView

## Ask the product
- Filters and conditions are SemQL (sdp-semql).
- Lint rule `SDP-BV-TRANSITION-NAME` flags a transition named like an element of the form.

## Decide
- **Related records belong to the business view**, as transitions. A group of attributes
  belongs to the form. Never show the same children twice (a form collection and a
  transition).
- Every transition tab is fully labelled: `useCustomLabel`, `label`, `pluralLabel`,
  `displayFormTabAs: ICON_LABEL`, an `iconUrl`, and a visibility condition.
- One business view per purpose: browsing, a filtered list, a review queue.
- Sort where the records are listed: `sortExpression` (`<attribute> desc`) with
  `overrideDefaultSort: true` on the root and on each transition. Scaffold (sdp-design ›
  scaffold) sorts by the main date, newest first, else by name, adds tab icons and, on a
  fuzzy-matched root, a `SuggestedMerges` filter.
- A child tab repeats its parent in every row unless its collection leaves that column out:
  `hideIfReferenceToParent` does not hide it in a business view tab (runtime, 2026-10-14).
  Scaffold gives each tab a `<Child>By<Role>CollectionView`, and a matched root its
  `MasterRecords` tab with `SourceRecords` nested.

## Recipes
| Recipe | Use when |
|---|---|
| [hierarchy-with-flat-companion](references/recipes/hierarchy-with-flat-companion.md) | an entity references itself (parent) |
| [filtered-sibling-views](references/recipes/filtered-sibling-views.md) | users need "only active", "only mine" lists |
| [lineage-block](references/recipes/lineage-block.md) | matched entities: show sources and history |
| [matching-review-view](references/recipes/matching-review-view.md) | stewards review suggestions and suspects |
| [labelled-drill-down](references/recipes/labelled-drill-down.md) | browse from a parent to its children |
| [drill-path](references/recipes/drill-path.md) | a chain of references users walk from the top (A › B › C) |

## Until the product checks it
- A filtered navigation entry on a **hierarchical** view lists only the roots. Point
  filtered entries at a flat companion view.
- Record lineage tabs apply to ID-matched entities too, not only fuzzy-matched ones.
- A transition with the same `_name` as a form element makes the application refuse to
  load, although build and deploy succeed (`SDP-BV-TRANSITION-NAME`).
- `ICON_LABEL` on a root, transition or form tab with no icon, its own or its entity's,
  builds green and shows a label only (`SDP-ICON-LABEL-NO-ICON`): one `iconUrl` per entity,
  reused by scaffold on every place.
- The build requires `sortExpression` when `overrideDefaultSort` is true; whether a
  `sortExpression` alone sorts is not verified at runtime.

## Done when
Every view has a purpose, every tab a label and an icon, the build is green and lint is clean.
