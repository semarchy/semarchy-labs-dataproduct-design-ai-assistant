---
name: sdp-matching
description: Design match and merge for a fuzzy-matched or ID-matched Semarchy entity — matchers and match rules, binning, merge and auto-confirm thresholds, survivorship rules, publishers, duplicate management screens. Use when records from several sources must become one golden record, or when merges happen too much or not at all. Not for SemQL syntax alone (sdp-semql).
metadata:
  domain: modeling
  group: quality
---

# Matching and survivorship

## Docs (on demand)
Open a page only for a question this skill and its recipes leave open (sdp-design › Docs).
- https://docs.semarchy.com/saas/guides/design/certification/match-merge/match-rules
- https://docs.semarchy.com/saas/guides/design/certification/match-merge/survivorship-rules
- https://docs.semarchy.com/saas/guides/design/certification/match-merge/automate-merging
- https://docs.semarchy.com/saas/guides/design/certification/declare-publishers
- Reference pages: `Entity` (matcher), `StandardSurvivorshipRule`, `IDSurvivorshipRule`,
  `DupsManager`, `Publisher` under https://docs.semarchy.com/saas/reference/design/objects/

## Ask the product
- Write matcher conditions with sdp-semql; aliases are `Record1` and `Record2`.
- Build after each change (sdp-design). Lint rule `SDP-MATCH-THRESHOLD-EQUAL` flags a rule
  scoring exactly a merge threshold; `SDP-SURV-DESC-NULLS` flags a ranking that lets NULL win.

## Decide
- Fuzzy-matched only when no shared identifier exists; ID-matched when one does.
- One publisher per source feed, even for two feeds of the same kind.
- Scores and thresholds go together: list every rule with its score next to the merge
  threshold and the auto-confirm threshold, and say which rules merge and which only
  suggest, with the cluster size that would merge each suggest-only rule.
- Matching review is done in its own screens (duplicate manager, review views), never in a workflow.

## Recipes
| Recipe | Use when |
|---|---|
| [matched-entity-minimum](references/recipes/matched-entity-minimum.md) | a new matched entity: what it needs to build |
| [tiered-matcher](references/recipes/tiered-matcher.md) | several rules of decreasing confidence |
| [suggest-only-scores](references/recipes/suggest-only-scores.md) | a rule should propose pairs, not merge them |
| [survivorship-mix](references/recipes/survivorship-mix.md) | different attributes trust different sources |
| [null-safe-ranking](references/recipes/null-safe-ranking.md) | "latest" or "largest" value must win |
| [one-publisher-per-feed](references/recipes/one-publisher-per-feed.md) | declaring sources |
| [duplicate-stewardship](references/recipes/duplicate-stewardship.md) | stewards confirm, merge or split |
| [test-keys-with-variants](references/recipes/test-keys-with-variants.md) | before loading: each key meets its variants |
| [semantic-matching](references/recipes/semantic-matching.md) | a vector similarity rule, and calibrating it |

## Until the product checks it
- The merge threshold is **exclusive**: a pair scored exactly the threshold never merges (`SDP-MATCH-THRESHOLD-EQUAL`).
- A rule scored below the threshold still merges: a group merges on the average of its pair
  scores, so a record it links to a cluster matched at the top score joins it
  (`SDP-MATCH-GROUP-AVERAGE`, suggest-only-scores).
- A child's match rule through a reference to a fuzzy-matched parent merges only on a
  second load of the same records (sdp-demo-data › load-lifecycle).
- Multi-attribute and default rules cannot skip nulls: give an optional attribute its own
  rule (survivorship-mix).
- Survivorship the deployment refuses after a green build: survivorship-mix › Traps
  (`SDP-SURV-NO-DEFAULT`, `SDP-SURV-COMPLEX-OVERRIDE`).
- A duplicate manager that no action of a used action set opens builds green, and stewards
  have no review screen (`SDP-MATCH-NO-REVIEW-ENTRY`, duplicate-stewardship).

## Done when
Every rule has a stated purpose (merge or suggest), the build is green, lint is clean, and
`DESIGN.md` › Data quality lists the rules and thresholds.
