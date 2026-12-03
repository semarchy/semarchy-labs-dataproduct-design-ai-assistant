---
name: sdp-ai-readiness
description: Make a Semarchy data product understandable by AI agents that query it — descriptions as the semantic layer, documentation coverage, the "AI agent instructions:" convention, and the data product MCP server. Use when the data product will be queried through MCP or by analysts with AI tools.
metadata:
  domain: modeling
  group: extras
---

# Ai readiness

## Docs (on demand)
Open a page only for a question this skill and its recipes leave open (sdp-design › Docs).
- https://docs.semarchy.com/saas/guides/use/mcp
- https://docs.semarchy.com/saas/guides/use/mcp/architecture
- https://docs.semarchy.com/saas/guides/use/mcp/prompt-examples

## Ask the product
- Write every SemQL expression with sdp-semql.
- Build and lint after each change (sdp-design).
- Never invent a property: take it from a recipe, a build error, or its section of the
  reference page (`docs get reference/design/objects/<Type> --section <property>`).
- The MCP model tool returns entity and attribute names, types and descriptions; the
  server applies the signed-in user's privileges (MCP docs).

## Decide
- Every entity, attribute, reference and foreign attribute has a description that says
  what it means and, when computed, how and by which object.
- When misuse is plausible, add a paragraph starting with `AI agent instructions:` (for
  example: count golden records only).
- Never create glossary or instruction entities for this; descriptions carry it.
- `description` serves agents; `documentation` is the Markdown panel for people.

## Recipes
| Recipe | Use when |
|---|---|
| [description-coverage](references/recipes/description-coverage.md) | auditing or writing descriptions |
| [agent-instructions](references/recipes/agent-instructions.md) | counts, lineage or personal data can mislead |
| [technical-attributes](references/recipes/technical-attributes.md) | matching keys and other machine-only attributes |
| [data-product-description](references/recipes/data-product-description.md) | the profile text an AI client starts from (not verified yet) |
| [app-documentation](references/recipes/app-documentation.md) | the documentation page users open from the app, and its links |

## Until the product checks it
- An undocumented computed attribute is guessed by agents.
- A one-line description containing `: ` is a YAML error: quote it or use `>-`.
- `sdp-bridge outline` does not report descriptions; read the SEML files for coverage.
- Nothing keeps a description in step with the enricher it documents.
- `doc://` and `diagram://` links are plain text for the build (`SDP-DOC-LINK`).
- Instructions do not protect data: masks and filters do (sdp-security).

## Done when
Every entity, attribute and reference is described, the build is green, lint is clean,
and `DESIGN.md` records the decisions.
