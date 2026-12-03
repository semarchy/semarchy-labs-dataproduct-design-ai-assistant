---
name: sdp-integration
description: Design how other systems consume a Semarchy data product — named queries, query parameters, database views, dynamic variables. Use when an API or a report reads the data. Not for loading data (sdp-prove).
metadata:
  domain: modeling
  group: extras
---

# Integration

## Docs (on demand)
Open a page only for a question this skill and its recipes leave open (sdp-design › Docs).
- https://docs.semarchy.com/saas/guides/design/certification/certif-execution/named-queries
- https://docs.semarchy.com/saas/guides/design/integration
- https://docs.semarchy.com/saas/reference/design/objects/NamedQuery
- https://docs.semarchy.com/saas/reference/design/objects/DynamicVariable
- https://docs.semarchy.com/saas/reference/design/objects/DatabaseView (`viewType` values)

## Ask the product
- Write every SemQL expression with sdp-semql.
- Build and lint after each change (sdp-design). The build checks that every `:BINDING`
  is a declared query parameter or dynamic variable.
- Never invent a property: take it from a recipe, a build error, or its section of the
  reference page (`docs get reference/design/objects/<Type> --section <property>`).

## Decide
- Expose golden data; name parameters clearly and give defaults.
- Use nested objects for parent and child data instead of several calls.
- Make search parameters optional (`:P IS NULL OR …`); always set `sort` and `defaultLimit`.
- Filter by who calls with a dynamic variable, never with a parameter the caller sets.
- A database view only serves consumers that connect to the data location's database;
  others use named queries.

## Recipes
| Recipe | Use when |
|---|---|
| [parent-child-named-query](references/recipes/parent-child-named-query.md) | one record and its children in one call |
| [optional-parameters](references/recipes/optional-parameters.md) | one endpoint serves several searches |
| [dynamic-variable-filter](references/recipes/dynamic-variable-filter.md) | results depend on the signed-in user |
| [consumer-database-view](references/recipes/consumer-database-view.md) | a reporting tool reads the database |
| [call-named-query](references/recipes/call-named-query.md) | a consumer, a check or an agent calls a deployed named query over REST |

## Until the product checks it
- A count property must use the same filter as the list it describes.
- `SINGLE_RECORD` on a reference role fails the 2.0.0 build ("last attribute is a
  reference"); bring parent values in as `VALUE` paths.
- Variables in database view filters and columns build green and are ignored at deployment.
- A named query is called with `GET <tenant-root>/dm/api/rest/named-query/<DL>/<NamedQuery>/GD`
  (also `/MD`, and a count variant): reference/api/dm/data/execute-gd-named-query.
- `ObjectProperty` and `QueryParameter` refuse `description`: document parameters in the
  named query's own description.
- The variable provider behind a dynamic variable is a platform object: the build cannot
  check its name or query.

## Done when
The build is green, lint is clean, and `DESIGN.md` records the decisions.
