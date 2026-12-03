---
name: sdp-enrichers
description: Design Semarchy enrichers — SemQL enrichers, REST client and Java plugin enrichers, caches, execution scopes and order. Use when an attribute is computed, normalized, or fetched from a service. Not for validations (sdp-validations).
metadata:
  domain: modeling
  group: quality
---

# Enrichers

## Docs (on demand)
Open a page only for a question this skill and its recipes leave open (sdp-design › Docs).
- https://docs.semarchy.com/saas/guides/design/certification/enrichment/enrichment-rules
- https://docs.semarchy.com/saas/reference/design/plugin-list (the only plugin ids to use)
- Reference pages `SemQLEnricher`, `RestClientEnricher`, `JavaPluginEnricher`,
  `EnricherCache` and `Stepper/form-step` under https://docs.semarchy.com/saas/reference/design/objects/

## Ask the product
- Write every SemQL expression with sdp-semql.
- Build and lint after each change (sdp-design). The build checks attribute names in
  expressions, `afterEnrichers` names, cycles, and that a dependency is on the same entity.
- Never invent a property: take it from a recipe, a build error, or its section of the
  reference page (`docs get reference/design/objects/<Type> --section <property>`).

## Decide
- Enrich into a new attribute (for example a normalized name); never overwrite the source value.
- PRE_CONSO for preparing matching keys; POST_CONSO only on matched entities; NONE for
  enrichers that only run from a stepper.
- When one enricher reads another's output, declare `afterEnrichers`; keep a chain in one scope.
- REST enrichers on external services: scope NONE, a stepper button, a cache, one thread.

## Recipes
| Recipe | Use when |
|---|---|
| [matching-prep-chain](references/recipes/matching-prep-chain.md) | match keys are built in steps |
| [transliterate-before-folding](references/recipes/transliterate-before-folding.md) | names may hold Æ, Ø, Å or ß |
| [conditional-derivation](references/recipes/conditional-derivation.md) | some records need several derived values, a reference key among them |
| [stepper-only-enricher](references/recipes/stepper-only-enricher.md) | a value only helps data entry |
| [rest-enricher-with-cache](references/recipes/rest-enricher-with-cache.md) | a value comes from an external service |
| [post-consolidation-derivation](references/recipes/post-consolidation-derivation.md) | a value depends on the golden record |
| [embedding-enricher](references/recipes/embedding-enricher.md) | a Vector must be filled (GenAI embedding plugin) |

## Until the product checks it
- A POST_CONSO enricher on a basic entity builds green and never runs (lint
  `SDP-ENR-POSTCONSO-BASIC`).
- A parent value computed from its children (a count, a score) lags one load: the children
  of the same load are not certified yet ([post-consolidation-derivation](references/recipes/post-consolidation-derivation.md)).
- Without `afterEnrichers` the build picks the order: the compiled data product lists SemQL
  enrichers before REST client enrichers, each group by name.
- An `afterEnrichers` dependency on a NONE or POST_CONSO enricher builds green; it cannot
  make that enricher run before a PRE_CONSO one.
- `FID_`, `FDN_` and navigation use the reference's `toRoleName`, not the entity name.
- `EnricherCache.pluginIdOrRestClientName` is never checked: write the REST client name with
  a `C` prefix (`P` for a Java plugin), while `pluginId` keeps the bare name.
- A cache on a Java plugin enricher drops its parameters; do not combine them.
- A REST client that accepts only 2xx turns a "no match" 404 into a failure; accept 404 where it means no match.
- An enricher that cannot evaluate suspends the integration queue.

## Done when
The build is green, lint is clean, and `DESIGN.md` records the decisions.
