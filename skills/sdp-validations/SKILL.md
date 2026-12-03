---
name: sdp-validations
description: Design Semarchy validations — SemQL and plugin validations, validation scopes, unique keys, checks used in steppers and workflow transitions. Use when data must be rejected or flagged. Not for computed values (sdp-enrichers).
metadata:
  domain: modeling
  group: quality
---

# Validations

## Docs (on demand)
Open a page only for a question this skill and its recipes leave open (sdp-design › Docs).
- https://docs.semarchy.com/saas/guides/design/certification/validation/validation-rules
- https://docs.semarchy.com/saas/guides/design/certification/certif-execution/validation-scope
- https://docs.semarchy.com/saas/guides/design/modeling/uniqueness
- https://docs.semarchy.com/saas/reference/design/validator-list (plugin validators)
- https://docs.semarchy.com/saas/reference/design/semql/semql-operators (`REGEXP_LIKE`, `ANY … HAVE`)
- Reference pages `SemQLValidation`, `PluginValidation`, `UniqueKey` and `Stepper/form-step`
  under https://docs.semarchy.com/saas/reference/design/objects/

## Ask the product
- Write every SemQL expression with sdp-semql.
- Build and lint after each change (sdp-design). The build checks every name in a
  condition, including paths through references and inside `lookup … end`.
- Never invent a property: take it from a recipe, a build error, or its section of the
  reference page (`docs get reference/design/objects/<Type> --section <property>`).

## Decide
- Reduce database constraints; express rules as validations with clear labels.
- Write null-tolerant conditions (`X IS NULL OR …`); presence is the `mandatory` rule's job.
- PRE_CONSO to catch a bad value with its source; POST_CONSO for rules on the golden record
  (matched entities only); NONE for rules that only apply while people edit.
- Reuse validations in steppers and workflow transitions instead of duplicating them.
- Default set to consider per entity, before anything specific: format of codes, emails and
  phone numbers; positive amounts and rates; ranges (percentages 0 to 100); date order
  (end after start); a parent present when the business needs one; one rule per sentence
  of the brief that says "must".

## Recipes
| Recipe | Use when |
|---|---|
| [null-tolerant-format-check](references/recipes/null-tolerant-format-check.md) | a value, when present, must follow a pattern |
| [cross-entity-check](references/recipes/cross-entity-check.md) | validity depends on a related record |
| [authoring-checks](references/recipes/authoring-checks.md) | a rule applies in a stepper or a workflow, not to loads |
| [association-integrity](references/recipes/association-integrity.md) | a link entity needs a unique pair, one primary, dates in order |

## Until the product checks it
- A PRE_CONSO validation on a matched entity cannot read its own key; validate other
  attributes. The build accepts it.
- Basic entities accept only PRE_CONSO validations and unique keys (the build rejects the rest).
- A rejected record takes its children down: their references fail too, and a PRE_CONSO
  validation on a fuzzy-matched hub rejects its satellites (field report; sdp-demo-data ›
  load-batching).
- A `UniqueKey` names a reference part as `<DP>.references.<Reference>.<toRoleName>`; the entity
  form fails with "Unknown reference" (sdp-entities › multi-attribute-unique-key).
- NULL key values are always unique: a nullable key attribute misses duplicates.
- A validation, enricher or survivorship rule without `label` passes plain `apply` and fails
  only the full build at the rendezvous (`SDP-LABEL-MISSING` flags it at apply).
- Unique key checks run during authoring only for basic and ID-matched entities.

## Done when
The build is green, lint is clean, and `DESIGN.md` records the decisions.
