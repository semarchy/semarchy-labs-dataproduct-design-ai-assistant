---
name: sdp-entities
description: Design Semarchy entities and their attributes — entity kind (basic, ID-matched, fuzzy-matched), keys and ID generation, datatypes, complex types, user-defined types, lists of values, unique keys, historization. Use when adding or changing an entity or an attribute. Not for references (sdp-references) or matching (sdp-matching).
metadata:
  domain: modeling
  group: model
---

# Entities

## Docs (on demand)
Open a page only for a question this skill and its recipes leave open (sdp-design › Docs).
- https://docs.semarchy.com/saas/guides/design/modeling/entities-attributes
- https://docs.semarchy.com/saas/guides/design/modeling/data-types
- https://docs.semarchy.com/saas/guides/design/modeling/uniqueness
- https://docs.semarchy.com/saas/guides/design/modeling/data-constraints
- https://docs.semarchy.com/saas/reference/design/objects/Entity
- https://docs.semarchy.com/saas/reference/design/objects/LOVType

## Ask the product
- Write every SemQL expression with sdp-semql.
- Build and lint after each change (sdp-design).
- Never invent a property: take it from a recipe, a build error, or its section of the
  reference page (`docs get reference/design/objects/<Type> --section <property>`).

## Decide
- Basic when no source merging is needed; ID-matched when sources share an identifier; fuzzy-matched otherwise.
- Technical names are ASCII; labels follow the design language. Physical names stay short and avoid database reserved words.
- `Integer`, `LongInteger` and `Timestamp` need a `precision`; `Decimal` needs `precision` and `scale`. Prefer `Date` unless time of day matters.
- A format used twice becomes a user-defined type, a structure a complex type, a code list a list of values.
- Keep technical matching attributes (normalized, phonetic keys) non-searchable and say so in their description.

## Recipes
| Recipe | Use when |
|---|---|
| [fuzzy-hub-basic-satellites](references/recipes/fuzzy-hub-basic-satellites.md) | a merged object has single-source details |
| [id-matched-registry](references/recipes/id-matched-registry.md) | every feed carries the same identifier |
| [typing-kit](references/recipes/typing-kit.md) | complex type, user-defined type, list of values, multi-valued codes |
| [keys-and-ids](references/recipes/keys-and-ids.md) | choosing the key type and the id generation |
| [semql-source-id](references/recipes/semql-source-id.md) | the key is computed from the record's values |
| [multi-attribute-unique-key](references/recipes/multi-attribute-unique-key.md) | a combination of values must be unique |
| [technical-matching-attributes](references/recipes/technical-matching-attributes.md) | a matcher needs cleaned keys |
| [vector-attribute](references/recipes/vector-attribute.md) | matching on meaning (SaaS, CLI 2.1+) |

## The build refuses
- An entity without a display card; a fuzzy- or ID-matched entity without one `IDSurvivorshipRule`.
- A key type that does not fit its id generation, source or golden: a fuzzy-matched key holds
  the golden id. `goldenIdGeneration` on an ID-matched entity (keys-and-ids).
- A list-of-values attribute without `lovValidationScope`; a multi-valued one without
  `valueSeparator` and `length`; an LOV code longer than the LOV `length`.
- A complex attribute `physicalName` over 3 characters: it is a column prefix.
- Reserved attribute names (`CreationDate`) and database keywords as physical names (`ORDER`, `USER`).
- A unique key naming a foreign key by its entity path; use `<Pkg>.references.<Reference>.<toRoleName>`.

## Until the product checks it
- `sourceIdGeneration: SEMQL` without `idExpression` builds green.
- A multi-valued attribute's `length` must hold every code plus the separators.
- A unique key part that can be empty lets duplicates through (NULL is always unique).
- A basic satellite storing a matched entity's source ids re-implements its master records
  (`SDP-ENTITY-SOURCE-XREF`, fuzzy-hub-basic-satellites).

## Done when
The build is green, lint is clean, and `DESIGN.md` records the decisions.
