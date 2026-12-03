# Recipe: AI agent instructions for counting and lineage

**Evidence:** not seen in reviewed models; a convention of this plugin. Build-validated
in `examples/apps` (`PowerPlant`, `Operator`, the data product profile).

**When:** a plausible question would be answered wrong from the model alone: counts on a
matched entity, "where does this value come from", personal data.

**Shape:** a last paragraph of the description, starting with `AI agent instructions:`.
```yaml
description: >-
  Generation site connected to the grid, consolidated from the grid registry and the
  operators' declarations. One golden record per physical plant.

  AI agent instructions: To count plants, count golden records only; one plant can have
  several master records, one per source that declared it. To explain where a value
  comes from, read the plant's master records: each carries its publisher (GRIDREG,
  OPERDECL or MANUAL).
```
**Why:** the MCP server offers count and list tools on golden data and on master data;
master data exists only for matched entities. On a matched entity, counting master
records counts source declarations, not plants.

**Personal data:** `AI agent instructions: The contact attributes hold personal data. Do
not quote them unless the user asks for a contact, and never export them.`

**Traps:**
- Use a folded block (`>-`): an instruction always contains `: `. Wrapped lines join
  with spaces; a blank line keeps the paragraph break.
- Name the real codes and publishers; an agent cannot guess them.
- One rule per sentence, imperative, in the design language.
- Instructions guide; they do not protect. Hide data with grants (sdp-security): the
  MCP server applies the signed-in user's privileges.

**Docs:** …/guides/use/mcp, …/guides/use/mcp/architecture (data product tools)
