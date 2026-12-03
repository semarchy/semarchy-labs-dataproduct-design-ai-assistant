---
name: sdp-collections
description: Design Semarchy collection views, table columns, display cards and search forms. Use when records are listed, searched or shown as cards. Not for the record screen (sdp-forms).
metadata:
  domain: experience
  group: screens
---

# Collections

## Docs (on demand)
Open a page only for a question this skill and its recipes leave open (sdp-design › Docs).
- https://docs.semarchy.com/saas/guides/design/app-design/build/app-components/display-components/collection-view
- https://docs.semarchy.com/saas/guides/design/app-design/build/app-components/display-components/display-card
- https://docs.semarchy.com/saas/guides/design/app-design/build/app-components/display-components/search-form
- https://docs.semarchy.com/saas/reference/design/objects/CollectionView (column properties:
  `…/CollectionView/table-columns` and one page per column type, `…/table-columns/menu`)
- https://docs.semarchy.com/saas/reference/design/objects/DisplayCard
- https://docs.semarchy.com/saas/reference/design/objects/SearchForm

## Ask the product
- Write every SemQL expression with sdp-semql.
- Build and lint after each change (sdp-design).
- Never invent a property: take it from a recipe, a build error, or its section of the
  reference page (`docs get reference/design/objects/<Type> --section <property>`).
- The build checks display card expressions, search form conditions and bind variables, and the
  names of column `componentProperties`.

## Decide
- One collection per purpose: browsing, stewardship (match columns), pickers, embedded lists.
- Grid mode only when records have images; the card then needs a primary image.
- Pick the column type from the attribute: menu for a list of values, chips for a multi-valued
  one, then date, image, hyperlink or reference.
- Every search criterion is optional unless the business says otherwise.
- Scaffold (sdp-design › scaffold) shows the card and five columns (a status, a date, business
  fields), hides the rest (`visibleByDefault: false`), and writes one search form per entity.
- A collection view has no sort: sort in the business view (sdp-business-views).
- Not available: an initials avatar, a colour per list-of-values value (colour the column with
  a SemQL `CASE`, column-types), a list-of-values label in card text (no SemQL function).

## Recipes
| Recipe | Use when |
|---|---|
| [purpose-specific-views](references/recipes/purpose-specific-views.md) | one entity is browsed, reviewed, picked and embedded |
| [display-card-avatar](references/recipes/display-card-avatar.md) | a computed name and a picture or status icon |
| [column-types](references/recipes/column-types.md) | codes, several values, dates, images or links in a table |
| [search-form](references/recipes/search-form.md) | search by several optional criteria, pickers and drop-downs |

## Until the product checks it
- Display card primary text must be text (lint `SDP-CARD-TEXT`); a `CASE` mixing a number and
  text is not linted and builds green.
- `SEM_CONCAT` in a display card deploys green, then every query of the entity fails with a
  500 (`SDP-SEMQL-SEM-CONCAT`): concatenate with `||` and `COALESCE`.
- Never show vector or binary attributes as columns: they build green.
- In a column, SemQL inside `componentProperties` (colours, link text) and literal values there
  are not checked.
- The column type is not matched to the attribute: a menu on free text builds green.
- A `CONTENT` avatar needs `avatarImageValueInterpreter: SEMQL`; `LITERAL` builds green.
- A search parameter the condition never uses, or a picker value of the wrong type, builds green.
- Chips in a table share the cell's width (150 px for two chips: "Pe…"); `chipMaxWidth` only
  lowers it and no property widens a column (runtime, 2026-10-14). Keep multi-value columns hidden.

## Done when
The build is green, lint is clean, and `DESIGN.md` records the decisions.
