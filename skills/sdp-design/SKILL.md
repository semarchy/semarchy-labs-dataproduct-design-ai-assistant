---
name: sdp-design
description: Create or change a Semarchy Data Platform data product (SEML files under src/<DataProduct>) and drive it to a clean build. Use for any modeling, certification or application change, and whenever a build fails. Routes each concern to its own skill. Not for discovery from scratch (sdp-discover) or deploying (sdp-prove).
metadata:
  domain: core
  group: process
---

# Design loop

SEML files are the only source of truth. The product checks; you decide and route.

## 0. Probe the tools (every session)

Helper, two folders above this skill: `node <plugin>/tools/sdp-bridge.mjs`; `… capabilities
--json` names the tools to use and a `notice` to tell the user once. Before generating:
[preflight, first slice](references/recipes/preflight.md).

## 1. Read the design

- `… design check --json`: an error (no `DESIGN.md`, not validated, pending suggestions, an
  undecided demo component) means run `sdp-discover` first.
- Read the model: `… outline --data-product-folder src/<DataProduct> --json`.
- Propose the change as an outline diff; ask the user to confirm it.

## 2. One group at a time

Before writing a group, load its skills in **one** call: `… guide --group <group>` (or name
skills: `… guide sdp-forms sdp-steppers`). A long answer comes compact:
fetch the recipes the change needs in one call, `… guide sdp-forms/dynamic-read-only …`.

| Group | Skills | For |
|---|---|---|
| `model` | sdp-entities, sdp-references | entities, attributes, types, lists of values, keys; references, hierarchies, diagram |
| `quality` | sdp-matching, sdp-enrichers, sdp-validations, sdp-certification-jobs | matching, survivorship, publishers; enrichers, caches; validations; jobs, retention |
| `screens` | sdp-forms, sdp-collections, sdp-business-views, sdp-steppers | forms; collections, cards, search forms; business views; steppers |
| `apps` | sdp-applications, sdp-workflows, sdp-security | navigation, action sets; workflows; roles and privileges |
| `look` | sdp-branding, sdp-dashboards | logo, images, theme; dashboards, charts in forms |
| `extras` | sdp-integration, sdp-ai-readiness, sdp-semql | named queries, views, variables; descriptions for AI; any SemQL |
| `cli` | sem-design-cli, sem-cli | a CLI's flags or error; tenant state |

New data product: `model`, `quality`, `screens`, `apps`, `look`. **Screens:** never by hand:
`… scaffold <Entity>… --apply` writes refined screens in the design language, then adapt with
`apply --merge` ([scaffold](references/recipes/scaffold.md), [patches](references/recipes/patches.md)).

## 3. Write and check in one call

Put a group's objects in one bundle outside `src/`, then `… apply <bundle.yaml>
--data-product-folder src/<DataProduct>`: all or nothing; apply checks your files, each finding
with its `fix` ([bundles](references/recipes/bundles.md)). The full build happens at rendezvous:
`--check` once per group alone; parallel agents: [orchestration](references/recipes/orchestration.md),
[briefs](references/recipes/agent-brief.md).
Fix, apply again, until build green and lint clean, then commit the group. Never pass `--force`
without the user's separate yes.

## 4. Rules that always apply

- Docs: look up with `… docs get|search`, never pre-read; first read [docs-lookup](references/docs-lookup.md).
- One folder `src/<DataProduct>/` with exactly one `*.DataProductProfile.seml`.
- Qualified names start at the data product folder: `<DataProduct>.entities.<E>.<E>`.
- Shell: one command per call, no `cd … &&` chains; edit files with your editor, not `sed`.

Build messages and their fix: [model and SemQL](references/recipes/build-errors.md) ·
[UI and application](references/recipes/build-errors-ui.md).

Done when build, lint and `design check --data-product-folder src/<DataProduct>` are clean
(`DESIGN.md` against the model; log each decision), and the `sdp-reviewer` agent, when your
host has it, answers READY.
Deploying is `sdp-prove`; loading demo data is `sdp-demo-data`.
