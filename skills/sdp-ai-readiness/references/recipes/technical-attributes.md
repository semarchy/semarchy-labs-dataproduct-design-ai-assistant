# Recipe: technical attributes marked "do not display"

**Evidence:** not seen in reviewed models. Build-validated in `examples/apps`
(`PlantNameNorm`) and `examples/showcase` (`AssetNameNorm`, `AssetNamePhonetic`).

**When:** an attribute exists for the machine, not for people: normalized or phonetic
names, matching keys, hashes, load flags.

**Shape:**
```yaml
- _type: EntityAttribute
  _name: PlantNameNorm
  label: Normalized name
  physicalName: PLANTNAMENORM
  dataType: String
  length: 150
  searchable: false
  description: 'Computed by the PrepareMatching enricher: plant name in upper case,
    trimmed. Matching key. AI agent instructions: technical attribute, do not display.'
```
Then keep it out of forms, collections, display cards and global search. The description
says how it is computed, like any computed attribute.

**Why:** the MCP model tool lists every attribute the user may read. Without the
instruction, an agent shows the normalized name next to the real one, or filters on it.

**Traps:**
- On one line the description contains `: `: quote it, or the build stops on a YAML
  parse error.
- Do not hide a technical attribute with a `DENIED` grant to keep agents away: the
  steward roles that review matches need it.
- Keep the wording identical across attributes (`technical attribute, do not display`)
  so agents and reviewers can search for it.

**Docs:** …/guides/use/mcp/architecture (model introspection), …/objects/Entity
