---
name: sdp-security
description: Design roles and privileges for a Semarchy data product — privilege grants per role, entity and attribute access, row filters, the integration role, and checking that roles exist on the platform. Use when personas need different rights. Not for workflow roles alone (sdp-workflows).
metadata:
  domain: experience
  group: apps
---

# Security

## Docs (on demand)
Open a page only for a question this skill and its recipes leave open (sdp-design › Docs).
- https://docs.semarchy.com/saas/guides/design/app-design/security
- https://docs.semarchy.com/saas/reference/design/objects/DataProductPrivGrant
- https://docs.semarchy.com/saas/reference/design/objects/DynamicVariable
- https://docs.semarchy.com/saas/guides/design/start/learn-semql (row-level security)
- https://docs.semarchy.com/saas/guides/admin/data-management/configuration/dm-roles

## Ask the product
- Write every SemQL expression with sdp-semql.
- Build and lint after each change (sdp-design).
- Never invent a property: take it from a recipe, a build error, or its section of the
  reference page (`docs get reference/design/objects/<Type> --section <property>`).
- The build checks row-filter SemQL and bind-variable names (case included) and refuses
  two grants for one `roleName`.
- `sdp-bridge tenant-check` compares the roles the data product names with the
  platform (read-only `sem`); `prove check` (sdp-prove) adds the signed-in user's roles.

## Decide
- Role names come from DESIGN.md › Personas, spelled exactly.
- Most roles read; few roles write. `checkoutAllowed` stays false for readers.
- Ask which **person** loads the demo data (often the steward or the administrator). Their
  role gets `integrationWsRole: true`, `READ_WRITE` and `createAllowed` on every entity it
  loads, reference data included. A pipeline's technical role may carry the flag too.
- Personal attributes are `DENIED` to every role that does not need them.
- Row filters only after a sandbox test; fail closed with `onErrorValue`.

## Recipes
| Recipe | Use when |
|---|---|
| [role-ladder](references/recipes/role-ladder.md) | mapping personas to grants |
| [field-masks](references/recipes/field-masks.md) | hiding personal or sensitive attributes |
| [row-filters](references/recipes/row-filters.md) | a role sees part of an entity (verify first) |
| [platform-role-check](references/recipes/platform-role-check.md) | before every deploy |
| [role-assignment](references/recipes/role-assignment.md) | a user must hold a role (the loader) |

## Until the product checks it
- A role the platform does not declare, or spells differently, is silently inoperative
  (check with sem-cli or `tenant-check`) (`SDP-ROLE-UNDECLARED`).
- No grant with `integrationWsRole` means every load is refused, a platform administrator's
  included (`SDP-GRANT-INTEGRATION-ROLE`; `SDP-DESIGN-LOADER` when no persona holds it;
  `SDP-PROVE-CALLER-LOADER` when the signed-in user holds none).
- A persona grant is never widened to make a deploy or an import work: those need platform
  privileges from a tenant administrator (`SDP-PROVE-CALLER-RIGHTS`).
- Privileges are checked per record: a loader with `READ` on a reference entity is refused
  (403) on the first record it creates there (`SDP-GRANT-LOAD-CREATE`). `integrationWsRole`
  alone reads nothing.
- Documentation hides enricher and validation sheets unless a grant sets
  `allowEnrichmentDocumentation` / `allowDataQualityDocumentation` (default `false`): set them
  for readers and stewards (`SDP-DOC-RULES-HIDDEN`; sdp-ai-readiness › app-documentation).
- `dataAdminRole` applies to the applications only, not to the REST API.
- A lookup in a computed field can show a value a mask hides (verify on a sandbox).
- The build accepts an attribute grant on another entity's attribute, and `DENIED` on a
  primary key.
- The build does not check a dynamic variable's `providerName`: an unknown provider
  builds green.

## Done when
The build is green, lint is clean, `tenant-check` reports no missing role, and
`DESIGN.md` records the decisions.
