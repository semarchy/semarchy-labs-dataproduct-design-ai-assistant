---
name: sdp-steppers
description: Design Semarchy steppers — authoring journeys with collection and form steps, child creation, pickers, enricher and validation triggers, duplicate checks. Use when users create or edit records and their children. Not for approval flows (sdp-workflows).
metadata:
  domain: experience
  group: screens
---

# Steppers

## Docs (on demand)
Open a page only for a question this skill and its recipes leave open (sdp-design › Docs).
- https://docs.semarchy.com/saas/guides/design/app-design/build/app-components/display-components/stepper
- https://docs.semarchy.com/saas/reference/design/objects/Stepper (one page per step type:
  `…/Stepper/root-collection-step`, `…/child-collection-step`, `…/form-step`)

## Ask the product
- Write every SemQL expression with sdp-semql.
- Build and lint after each change (sdp-design).
- Never invent a property: take it from a recipe, a build error, or its section of the
  reference page (`docs get reference/design/objects/<Type> --section <property>`).
- The build checks form step paths (`formTab`, `fdnFormField`), reference filters, that enrichers
  belong to the step's entity, trigger events per step kind, and that `DETECT_DUPS` has a matcher.

## Decide
- Create children in the same journey when they are owned (cascade); lookups are pickers.
- One form step per form tab when a record is long (sdp-forms › form-tabs). Scaffold (sdp-design ›
  scaffold) writes one step per form section when the form has two columns and every section
  holds three fields or more (`formSection` and a short `description`), else one step on the
  tab, with a sorted picker per reference.
- Trigger enrichers on change or on a button; validate on change and on finish.
- Check duplicates with `WARN`, not `BLOCK`, on fuzzy-matched entities.

## Recipes
| Recipe | Use when |
|---|---|
| [nested-authoring](references/recipes/nested-authoring.md) | a record and its owned children are created together (full child step: [child-step-block](references/child-step-block.md)) |
| [dependent-pickers](references/recipes/dependent-pickers.md) | a reference's choices depend on another value or on state |
| [live-enrichment-validation](references/recipes/live-enrichment-validation.md) | derived values and errors must show while typing |
| [duplicate-check](references/recipes/duplicate-check.md) | users may create a duplicate of a matched record |

## Until the product checks it
- A stepper rejected at runtime is dropped and its action disappears; never rely on a forced build.
- A child step over a `RESTRICT` reference builds green: ownership is your decision.
- A validator or a `MANDATORY` attribute of another entity builds green in step validations.
- An enricher set to run on change only runs after the first edit; add `executedOnFormOpen` when
  its value is shown on arrival.
- An `executedOnFormOpen` enricher that writes the field a workflow task requires resets the
  assignee's decision each time the task opens (`SDP-STEPPER-OPEN-ENRICHER-OVERWRITE`): keep
  authoring enrichers out of review steppers.
- Nothing checks that the matcher's inputs (normalized keys) are enriched in the same form step.
- A step enricher runs only on the step it is attached to: with one step per section, attach it
  to every step that shows its inputs or its result.
- Not verified at runtime: whether a form step's `description` is displayed.

## Done when
The build is green, lint is clean, and `DESIGN.md` records the decisions.
