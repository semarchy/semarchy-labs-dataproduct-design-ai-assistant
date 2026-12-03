---
name: sdp-applications
description: Design the Semarchy application — navigation drawer and folders, browse entries, global search, My tasks, stewardship folders, dashboard and workflow tiles, action sets. Use when users need entry points. Not for a single view (sdp-business-views), the look (sdp-branding) or the dashboards themselves (sdp-dashboards).
metadata:
  domain: experience
  group: apps
---

# Applications

## Docs (on demand)
Open a page only for a question this skill and its recipes leave open (sdp-design › Docs).
- https://docs.semarchy.com/saas/guides/design/app-design/build/application
- https://docs.semarchy.com/saas/guides/design/app-design/build/app-components/nav-components/nav-drawer
- https://docs.semarchy.com/saas/guides/design/app-design/build/app-components/nav-components/app-actions-folders
- https://docs.semarchy.com/saas/guides/design/app-design/build/app-components/ops-components/action-set
- https://docs.semarchy.com/saas/reference/design/objects/Application

## Ask the product
- Write every SemQL expression with sdp-semql.
- Build and lint after each change (sdp-design).
- Never invent a property: take it from a recipe, a build error, or its section of the
  reference page (`docs get reference/design/objects/<Type> --section <property>`).
- The build resolves `businessView`, `appliedFilter`, `startEvent` and `defaultAction`,
  checks the SemQL of `SEMQL` dashboard parameters and the `dashboardApplication` pattern.

## Decide
- One navigation group per audience: quick access, the domain folders, data stewardship,
  administration. A separate application only for a persona with its own entry point.
- Errors: `SAWE` for basic entities, `SDWE` for matched ones (plus `SAWE` if users author).
- Worklists are built-in filters applied by a navigation entry, with a count badge.
- Images, colours and theme: sdp-branding. What a dashboard tile opens: sdp-dashboards.
- `scaffold <Entity>… --application` (sdp-design › scaffold) starts one: a shared data folder,
  a stewardship folder gated by the steward role with badges, global search, My tasks.

## Recipes
| Recipe | Use when |
|---|---|
| [persona-applications](references/recipes/persona-applications.md) | audiences need different applications |
| [navigation-tree](references/recipes/navigation-tree.md) | laying out the drawer, folders and badges |
| [short-drawer](references/recipes/short-drawer.md) | the drawer scrolls, or personas share an entry |
| [stewardship-folders](references/recipes/stewardship-folders.md) | errors, worklists, matching review |
| [dashboard-and-workflow-tiles](references/recipes/dashboard-and-workflow-tiles.md) | a tile opens a dashboard or starts a workflow |

## Until the product checks it
- `requiredRole` on a folder does not protect what it contains: set it on every
  subfolder and action. One role per entry: copies per role show twice
  (`SDP-NAV-DUPLICATE-LABEL`); a long drawer scrolls (`SDP-NAV-DRAWER-LENGTH`).
- Role names (`requiredRoleName`, `requiredRole`) are not checked against the platform;
  see sdp-security (`SDP-ROLE-UNDECLARED`).
- Dashboard application, dashboard and parameter names are plain strings for the build;
  lint resolves them against `dashboards/<App>/` (`SDP-DASH-REF`).
- With `valueInterpreter: SEMQL`, a bare word is an attribute: quote literals.
- An action at `useCustomLabel: false` shows the platform label in the viewer's browser
  language, not the design language (`SDP-LANG-PLATFORM-LABEL`).
- Global search entries need their own names (`SearchCustomers`): one named like a folder
  (`Customers`) breaks the references to that folder (build: Unknown reference).
- Colour names are not checked. An unquoted `md: indigo` is a YAML error; write
  `md:indigo`. Image URLs: lint (`SDP-IMG-EXT`, `SDP-IMG-MISSING`).
- The "Entities" administration entry refuses the application when any attribute is a
  vector.

## Done when
The build is green, lint is clean, every gated entry carries its own `requiredRole`, and
`DESIGN.md` records the decisions.
