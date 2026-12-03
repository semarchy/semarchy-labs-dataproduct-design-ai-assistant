# Hypothesis gate: how to ask

Read it before the first question of the gate (sdp-discover › 3). It is a process rule of this
plugin. Asking one suggestion per round trip cost a field run 21 round trips for one design;
one theme per question brings that to a handful.

## Order the themes

Group the pending suggestions by theme, in dependency order (an answer can change the
themes after it):

structuring, sources, roles, one theme per entity, references, reference data, data quality,
processes, views and screens, dashboards, brand, demo components.

## Ask

- One theme per question. Up to four questions in one ask call: four is the limit of Claude
  Code's question tool; keep that size on other hosts. Without a question tool, write the
  same questions in one message.
- Inside a question, each item stands on its own: what, why, recommended default, impact if
  wrong, alternatives. The user decides each item: accept, change or reject. A multi-select
  where each option is one item works; a theme with more items than one question holds
  continues in the next question.
- Ask the next call only after the answers: a changed answer can add or drop suggestions in
  the themes that follow.

## Record

- After each answer, set each item's status in DESIGN.md › Hypotheses and add one line per
  decision to the decision log.
- Refuse a global "accept everything". Accepting a whole theme is fine: log it as accepted
  without item-level review.
- Unattended run (nobody can answer): take each recommended default, mark it `accepted by
  default`, and set `Status: Accepted by default (pending user review)`.
