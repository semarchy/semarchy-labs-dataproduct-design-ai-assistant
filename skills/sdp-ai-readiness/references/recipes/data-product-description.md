# Recipe: the data product description as the MCP entry text

**Evidence:** the profile `description` is build-validated in `examples/apps` and
the build carries it into the deployed artifact. **Not verified yet:** whether MCP
clients receive it. Write it anyway; it also documents the data product for people.

**When:** the data product will be connected to an AI client.

**Shape:** scope in one sentence, the entities and how they are certified, then the
rules that apply to every entity.
```yaml
_type: DataProductProfile
_name: EnergyPortfolio
label: Energy Portfolio
description: >-
  Golden records of power plants, the companies that operate them and the grid zones
  they feed. Power plants are matched and merged from a grid registry and operator
  declarations; operators and grid zones are reference data entered by stewards.

  AI agent instructions: Answer from golden data unless the user asks where a value
  came from. Use master data only to explain lineage (which source said what).
```
Keep entity-specific rules on the entity (agent-instructions).

**Traps:**
- Name the matched entities: they are the ones with master data, and the ones where a
  count can go wrong.
- Use a folded block (`>-`): the text contains `: `, wrapped lines join with spaces
  and a blank line starts a new paragraph.
- Test with the documented prompt patterns: discover the model, count by attribute,
  follow a relationship, check freshness.

**Docs:** …/guides/use/mcp, …/guides/use/mcp/prompt-examples, …/objects/DataProductProfile
