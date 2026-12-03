---
name: sdp-references
description: Design references between Semarchy entities — roles, cascade or restrict, association entities, self-references for hierarchies, the model diagram. Use when linking entities. Not for the tree screens (sdp-business-views).
metadata:
  domain: modeling
  group: model
---

# References

## Docs (on demand)
Open a page only for a question this skill and its recipes leave open (sdp-design › Docs).
- https://docs.semarchy.com/saas/guides/design/modeling/relationships
- https://docs.semarchy.com/saas/guides/design/modeling/model-diagrams
- https://docs.semarchy.com/saas/reference/design/objects/Reference
- https://docs.semarchy.com/saas/reference/design/objects/ModelDiagram

## Ask the product
- Write every SemQL expression with sdp-semql.
- Build and lint after each change (sdp-design).
- Never invent a property: take it from a recipe, a build error, or its section of the
  reference page (`docs get reference/design/objects/<Type> --section <property>`).

## Decide
- Owned children: `deletePropagation: CASCADE`, and `enableDelete: true` on the child.
  Lookups and self-references: `RESTRICT`.
- `fromRoleName` is the plural navigation from the parent (used in transitions); `toRoleName` is
  the singular navigation from the child. Keep each unique on its entity.
- `oneToMany: true` makes the parent mandatory; it is not a cardinality. Leave it off a self-reference.
- An association entity (two references plus its own data) models many-to-many.
- Keep the model diagram complete: one link per reference.

## Recipes (read the one you need)
| Recipe | Use when |
|---|---|
| [ownership-vs-lookup](references/recipes/ownership-vs-lookup.md) | choosing delete propagation, mandatory flag and role names |
| [association-with-payload](references/recipes/association-with-payload.md) | a many-to-many link carries its own facts |
| [validated-self-hierarchy](references/recipes/validated-self-hierarchy.md) | records of one entity nest |
| [diagram-covers-every-reference](references/recipes/diagram-covers-every-reference.md) | any entity or reference changed |

## The build refuses
- A foreign attribute whose `_name` differs from `toRoleName`.
- `NULLIFY` on a mandatory reference.
- `CASCADE` onto a child without `enableDelete: true` ("Deletion is not supported by entity
  <Child>", printed with a misleading "Reference is mandatory"). The build counts a missing
  `enableDelete` as false, although the reference page gives `true` as its default.
- `RESET_MATCHING` as a `deletePropagation`: it is a `splitDuplicatePropagation` value.
- A SemQL condition on the role itself (`ParentDepot IS NULL`); compare `FID_ParentDepot` or
  `ParentDepot.DepotCode`.
- A diagram link whose entity has no shape, or two shapes for one entity.

## Until the product checks it
- A self-reference with no validation scope accepts dangling parents.
- A `fromRoleName` used twice on one parent builds; navigation then resolves to the other reference.
- A reference missing from the diagram builds green (`SDP-DIAGRAM-COVERAGE`).
- A reference without a `foreignAttribute` block builds green before sem-design 2.2, and the
  deployment is refused (`SDP-REF-FOREIGN-ATTRIBUTE`).
- `RESET_MATCHING` builds on any reference; the docs give it effect only between two
  fuzzy-matched entities.
- `CASCADE` fails ("Reference is mandatory", "Deletion is not supported by entity …") until
  the child entity has `enableDelete: true`; the message does not say so.

## Done when
The build is green, lint is clean, and `DESIGN.md` records the decisions.
