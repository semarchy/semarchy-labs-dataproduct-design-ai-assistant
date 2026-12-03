# Recipe: preflight, first slice, checkpoints

**Evidence:** field reports. A run that generated the whole application before its first
deploy found tool, sign-in and journey problems late, one at a time; a green build did not
prove a review could be finished (`SDP-WF-REQUIRED-READONLY` and its neighbours).

**When:** a new data product, or any change that ends in a deploy.

**Preflight** (once, before generating; one message to the user with what is missing):
- `… capabilities --json` and `… doctor`: use only the tools listed; no or too old
  `sem-design`: stop and show the install page.
- With a target: `… prove check --data-location <DL> --data-product-folder src/<DP>`
  (sign-in, data location, roles; read-only), and whether the host's browser tool opens it.

**First vertical slice:** one root entity end to end before the rest: model and matching,
scaffolded screens, one workflow, deploy (sdp-prove, with consent), a few records
(sdp-demo-data), then open its screens and finish its journey once in the browser. Only
then add entities, data and polish, group by group.

**Checkpoint** after each deploy, load and UI test, appended to a file next to `DESIGN.md`:
```text
Step: deploy 3 · Artifacts: commit, ZIPs · State: data location, load ids
Evidence: command results, screens opened · Open defects · Next action
```

**Traps:**
- A build, a deploy or an import without issues is not a UI test: open the screens.
- Ask the user once per batch of decisions; a yes covers what it named, not more.
