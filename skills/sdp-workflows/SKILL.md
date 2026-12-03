---
name: sdp-workflows
description: Design Semarchy workflows — approval and review processes with user tasks, transitions, routers, parallel branches, automations (submit, email, metadata, delete) and their start points. Use when a change needs approval, several reviewers, notifications, or a controlled deletion. Not for match review (sdp-matching) or the authoring screens themselves (sdp-steppers).
metadata:
  domain: experience
  group: apps
---

# Workflows

## Docs (on demand)
Open a page only for a question this skill and its recipes leave open (sdp-design › Docs).
- https://docs.semarchy.com/saas/guides/design/app-design/workflows
- https://docs.semarchy.com/saas/guides/design/app-design/workflows/steps-and-transitions
- https://docs.semarchy.com/saas/reference/design/objects/Workflow and its `steps/` pages

## Ask the product
- Conditions are SemQL (sdp-semql). `WorkflowInstance.InitiatorName` and
  `WorkflowInstance.Priority` are available in workflow expressions.
- Build after each change (sdp-design).

## Decide
- Use a workflow only for authoring with approval. Browsing, editing and match review
  have their own screens.
- Every role named in a step (`initiatorRequiredRole`, `assigneeRequiredRole`,
  `workflowAdminRole`) comes from `DESIGN.md` › Personas, spelled exactly.
- Approve and reject are **two transitions of the approval task**: approve keeps the data,
  reject reverts it. A router is for routing on data, not for reading a decision.
- End every approved path with a submit automation, or nothing is certified.

## Recipes
| Recipe | Use when |
|---|---|
| [four-eyes-approval](references/recipes/four-eyes-approval.md) | one person proposes, another approves |
| [routed-approval](references/recipes/routed-approval.md) | the path depends on priority or data |
| [parallel-review](references/recipes/parallel-review.md) | several teams review at the same time |
| [entry-points](references/recipes/entry-points.md) | start from a record, a tile or My tasks; what cannot start a workflow; mail to an address on the record |

## Until the product checks it
- A router whose conditions are constants (`1=1`, `1=0`) always takes the same route.
- A router cannot read the records' attributes (`any <Entity> have (…)` and a bare
  attribute both fail to build). To route on data, give the user task two transitions,
  each guarded by a validation (for example discount at most 20 % / above 20 %).
- CLI 2.0.0 refuses `description` on a Workflow, although the reference page lists it.
- A rejection email must go to the initiator (`SEMQL_USERNAMES` with
  `WorkflowInstance.InitiatorName`), not to the workflow administrators.
- A send-email step needs at least one `EmailCustomParameter`: an empty list builds green
  and the deployment refuses it; no list at all stops CLI 2.0.0 with a TypeError
  (`SDP-WF-EMAIL-PARAMS`). Use `SEMQL` with an `expression`, or `CURRENT_DATASET_AS_CHIPS`
  with `rootEntity: <DP>.workflows.<Workflow>.<Root>`.
- A recipient read from the record needs `SEMQL_EMAILS` on `CurrentDataSet.<Entity>.<Attribute>`;
  a bare attribute is refused, and the path is not runtime-validated: send a test mail first
  (entry-points).
- A transition that requires a field (`MANDATORY`, `LOV`, a `CHECK` on it) builds green when
  the task's stepper shows that field only in a `FORCE_BROWSING` or `FORCE_READ_ONLY` form
  step: the assignee can never finish (`SDP-WF-REQUIRED-READONLY`). A review stepper cloned
  from an authoring one keeps its modes: set `AUTO` on the step with the decision fields.
- A workflow rooted on one entity does not start from the creation of a record of another
  entity: start it from the root record.

## Done when
Every path ends at an end event, every approved path submits, roles match the personas,
the build is green.
