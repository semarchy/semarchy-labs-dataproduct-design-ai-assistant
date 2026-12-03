# DESIGN.md template

Write it at the root of the project, next to `src/`. `design check` reads the lines marked
**(read by design check)**: keep their wording.

```markdown
# <DataProduct> design
Status: Draft                                   (read by design check)
<!-- Draft | Validated | Accepted by default (pending user review) — the last one only
     when nobody could answer, e.g. an unattended run -->

## Structuring decisions
- Label language: <language>                    (read by design check)
- Name: <DataProduct>   - Platform: SaaS | Self-Hosted <version>   - CLI: sem-design <version>
- Guidelines: plugin default | project GUIDELINES.md (provided by <who>, <date>)

## Personas                                     (role names read by design check)
| Persona | Role name (exact) | Use cases | CRUD | Views | Tasks |

## Entities                                     (names read by design check)
| Entity | Kind | Key | Main attributes | Publishers |

## References
| From | To | Role names | Owned (cascade) or lookup |

## Label glossary
| Concept | Label | Plural | Short form (tabs, columns) |
<!-- One term per concept, reused in every label; one register (formal or informal). -->

## Data quality
Validations, matching rules and survivorship, per entity. Each value a parent computes from
its children, and the option chosen (sdp-discover › parent-from-children).

## Processes
Workflows and who approves.

## Navigation                                    (read by scaffold --application)
| Folder | Entities |
| <domain folder label> | <Entity>, <Entity> |
Then sub-folders, filtered entries and roles in a few lines, if any.

## Dashboards
| Dashboard | Persona (role) | Question | Shows as |

## Brand
Source, library, palette, slots.

## Demo components                              (read by design check)
| Component | In or Out | Reason |
| Application (navigation, business views) | <In or Out> | <reason> |
| Forms and steppers | <In or Out> | <reason> |
| Workflows | <In or Out> | <reason> |
| Dashboards | <In or Out> | <reason> |
| Branding | <In or Out> | <reason> |
| AI readiness and named queries | <In or Out> | <reason> |
| Demo data | <In or Out> | <reason> |
| Certification job for loads | <In or Out> | <reason> |
<!-- Decided at discovery, one row each, with the user. Keep the component names. -->

## Hypotheses                                   (read by design check)
| Id | Suggestion | Status | Decided by |
<!-- Status: pending | accepted | rejected | accepted by default -->

## Decision log                                 (read by design check)
- <date>: <decision> (<hypothesis id>), because <reason>.
```

**Entities.** Never turn metadata into entities (glossaries, instructions, tags) unless the
user asks for it as managed data. Documentation belongs in descriptions (see sdp-ai-readiness).

The role names in Personas must be the exact names the grants, workflows and applications use;
the entity names must be the `_name` of each entity. `design check --data-product-folder
src/<DataProduct>` reports any difference.

**Demo components** (`SDP-DESIGN-COMPONENT`): a row neither In nor Out is an error; an In
component the project does not have yet is a warning (a job, a named query with agent
instructions, a workflow, a stepper, an application, a `dashboards/` or `branding/` folder).

**Demo-ready floor.** Below it the `sdp-reviewer` agent answers NOT READY, even on a green
build:
- a certification job covers every entity, so loads have a job to run;
- closed lists (statuses, types, categories) are lists of values or reference entities;
- when AI readiness is In: named queries, and a data product description with an
  `AI agent instructions:` paragraph (sdp-ai-readiness);
- every In component exists.
