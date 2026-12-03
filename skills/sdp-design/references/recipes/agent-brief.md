# Recipe: brief an agent of a wave

**Evidence:** field reports. A model agent briefed with the specification, `DESIGN.md` and
the plugin's guides started from the bundles of an earlier run's workspace; its wave was
discarded and run again. Nothing in `apply`, lint or the review can tell where a bundle came
from: only the brief prevents it.

**When:** each agent of [orchestration](orchestration.md), and any subagent that writes SEML.

**Shape:** every brief carries the same block.

```text
Sources: <the specification>, DESIGN.md, this plugin's skills (… guide). Nothing else.
Never read: another workspace or data product folder, git history, snapshots,
  bundles or outputs of an earlier run.
Write: only <its folders>; bundles outside src/.
Report: files written, apply result, open questions, and one line
  "Sources read: …" naming every file outside the plugin that you opened.
```

- Model tiers: the strongest for model, quality, applications, deploy and review; a mid one
  for skill-guided generation (screens, grants, brand, demo data); a fast one for read-only
  checks.

**Traps:**
- A "Sources read" line that names anything outside the list: discard that agent's output
  (its files, not the others') and run it again with the same brief.
- An agent given a path to an earlier run "for reference" copies it: give the decisions
  (DESIGN.md), never the files.
