---
name: sdp-discover
description: Turn a business need into a validated design brief (DESIGN.md) for a Semarchy Data Platform data product, before any SEML is written. Use when a user describes a new data product, a new domain, a master data use case, or asks "what should we model". Not for editing an existing data product (sdp-design) or deploying (sdp-prove).
metadata:
  domain: core
  group: process
---

# Discover a data product

Goal: a `DESIGN.md` at the root of the project that the user has confirmed line by line.
Suggest; never decide alone. Use the Semarchy vocabulary: entity, attribute, reference,
fuzzy-matched / ID-matched / basic entity, matcher, survivorship, enricher, validation,
business view, stepper, workflow, role.

## 0. Version the project

If `git rev-parse --is-inside-work-tree` fails, propose `git init` and a first commit of what
the folder holds (`git commit --allow-empty` when it is empty) before writing `DESIGN.md`.
It stays local, but ask first: every later step can then be diffed.

## 1. Settle the structuring decisions first

Ask, in one message, and record the answers in `DESIGN.md` › Structuring decisions:

- Data product name (ASCII, no spaces) and the language of every user-facing label.
- Target platform: SaaS, or Self-Hosted with its version.
- Tooling: run `node <plugin>/tools/sdp-bridge.mjs capabilities --json`; tell the user its
  `notice` once, if any. Without sem-design, point to
  https://docs.semarchy.com/saas/guides/design/start/install-design-cli and stop.
- House style: ask for their `GUIDELINES.md` ([screens-and-style](references/screens-and-style.md)).

## 2. Walk the phases, in order, looping back when needed

1. Sources: which systems feed the data, and one publisher code per feed.
2. Personas: who uses the data product. Give each one an **exact role name**; role names
   are case-sensitive and must exist on the platform.
3. Use cases per persona: create, read, update, delete, approve.
4. Data model: entities, their kind (basic, ID-matched, fuzzy-matched) and their key,
   references between them. Explain the kinds from sdp-entities; give the user
   https://docs.semarchy.com/saas/guides/design/modeling/entities-attributes to read.
   Then fill the template's label glossary (one term per concept); every label reuses it.
   Metadata is not an entity ([the template](references/design-template.md) › Entities).
5. Data quality: validations, matching rules for fuzzy-matched entities, survivorship.
   Flag every parent value computed from its children: it lags one load
   ([parent-from-children](references/recipes/parent-from-children.md)).
6. Reference data and lists of values.
7. Processes: which changes need an approval workflow. Matching review is not a workflow;
   it has its own screens.
8. Views and navigation per persona (first read screens-and-style).
9. Screens and actions.
10. Dashboards: per persona, the questions to answer and where (sdp-dashboards).
11. Brand: ask for logo, colours, images; with none, propose three directions
    (sdp-branding). Never draw before the user chooses.
12. Demo components: each one In or Out, with a reason (the template's table). The review
    checks every In component.

## 3. Hypothesis gate

Every guess you make is an **AI suggestion — pending validation**. Close them in few round
trips; read [the gate](references/question-gate.md) before the first question:

- Each item is decided on its own, with a recommended default.
- Refuse a global "accept everything". Accepting a whole theme is fine; log it.

`DESIGN.md` is `Validated` only when no suggestion is pending; `node <plugin>/tools/sdp-bridge.mjs design check` confirms it
(a plugin helper, not a `sem-design` command).

## 4. Write DESIGN.md

Before writing it, read [the template](references/design-template.md): `design check` reads
its status line, label language, personas, entities, demo components, hypotheses and
decision log.

Commit `DESIGN.md` once validated, then hand over to `sdp-design`.
