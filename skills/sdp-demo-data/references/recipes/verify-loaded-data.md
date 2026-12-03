# Recipe: verify the loaded data

**Evidence:** runtime-validated on a SaaS sandbox, October 2026 (two replays); the
named-query route on platform 2.0.

**When:** the last load ended `DONE` or `WARNING`.

**Shape:** read the views with the same session (`GET`, Bearer token):
- `…/dm/api/rest/query/<DL>/<Entity>/GD`: golden records; `/MD`: master records.
  Filter with `$f=<SemQL condition>` and page with `$limit`.
- Masters behind one golden: on `MD`, `$f=Gold_<KeyAttribute> = '<golden id>'`.
- Records in error: `/AE` on a basic entity (with the constraint name and message), `/SE`
  and `/GE` on a matched one. A view the entity type lacks answers 400 "unknown view".
- A rule a named query serves: call it on its own route (sdp-integration ›
  call-named-query) and check a planned record is in or out: a person without consent is
  not in the marketable audience.
- Or ask the data product's MCP server for counts and records ([mcp-server](mcp-server.md)).

Then compare with the planned scenarios:
- golden count per fuzzy-matched entity = masters minus the planned merges;
- each planned pair shares one golden; each near miss has its own;
- survivorship picked the planned value on each merged golden;
- computed attributes are filled (empty ones: sdp-enrichers, or the second pass of
  load-lifecycle).

**Traps:**
- The query API returns no matching indicators (`ConfidenceScore`, `MastersCount`, suggested
  merges): count masters per golden yourself. Suggested merges show in the application only.
- A merge that did not happen: compare the two records' match keys first
  (sdp-matching › test-keys-with-variants), then think of the second pass.
- With `consolidationSkipNulls: false`, the preferred publisher's empty value wins.

**Docs:** reference/design/data-table-structures/data-tables, guides/use/mcp/prompt-examples,
reference/api/dm/data/execute-gd-named-query
