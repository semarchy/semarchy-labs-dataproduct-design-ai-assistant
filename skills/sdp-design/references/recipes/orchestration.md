# Recipe: parallel waves, builds at rendezvous

**Evidence:** in a field run every `apply --check` built the whole product, so agents writing
`src/` at once broke each other's build and the waves ran one by one (about 40 min). Locks and
own-file checks are covered by the plugin's evals.

**When:** several agents (subagents) build one data product.

**Shape:** agents check their own files; the orchestrator builds the whole product at three
rendezvous.

| Step | Who | Owns |
|---|---|---|
| R1 | one agent: model, then `guide sdp-matching/matched-entity-minimum`; `build` | entities, references, LOVs |
| Wave 2 | in parallel: quality · screens (`scaffold`) · security and grants · named queries and AI readiness · outside `src/`: brand, demo data, dashboards | its own folders |
| R2 | orchestrator: `build`; each error goes to the agent owning its file | |
| Wave 3 | applications and workflows (they need business views) · dashboard integration | its own folders |
| R3 | orchestrator: `build`, then the review | |

- In a wave, write with plain `apply` (it lints the files it wrote); never a full build. After
  R2, an agent confirms its share: `… build --data-product-folder src/<DataProduct> --files
  <its folders>`, or `apply --check --scope mine`: errors elsewhere are only counted.
- Brief each agent with [agent-brief](agent-brief.md): allowed sources, folders never to
  read, a provenance line in its report, and its model tier.
- Commit after each green rendezvous.

**Traps:**
- Quality patches `Entity.seml` (matchers) only after R1. Two agents changing one file
  (matcher, descriptions) both use `apply --merge`: writes take turns, each keeps the other's.
- `apply` waits up to 5 s for another apply (`.sdp/apply.lock`), then writes nothing: apply
  again. A second `build` answers "build in progress" (exit 3): retry, never delete the lock.
- No copy of `src/` inside the workspace to work apart: VS Code indexes both (field report).
