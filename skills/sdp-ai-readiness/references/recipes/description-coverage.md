# Recipe: description coverage pass

**Evidence:** reviewed models describe about two thirds of their entities, a quarter of
their references and a fifth of their attributes. Full coverage is
build-validated in `examples/apps`; the build carries every description into the
deployed artifact.

**When:** before the data product is connected to an AI client, then on every change.

**Pass:** write a `description` on every entity, attribute, reference and foreign
attribute. The MCP model tool returns names, types and descriptions; a missing one is
guessed.
- Meaning, unit, allowed codes: `Installed electrical capacity in megawatts.`,
  `Operating status (PLANNED, IN_SERVICE, DECOMMISSIONED).`
- Computed attributes: which object computes them, and how.
  ```yaml
  - _type: EntityAttribute
    _name: CapacityClass
    description: 'Computed by the PrepareMatching enricher from CapacityMW: SMALL below
      10 MW, MEDIUM from 10 to 100 MW, LARGE above 100 MW, empty when the capacity is
      unknown.'
  ```
- References: what the link means and its cardinality (`A plant has at most one
  operator; an operator runs any number of plants.`).
- `documentation` is Markdown for the application's documentation panel; it does not
  replace `description`.

**Traps:**
- A description that contains `: ` must be quoted or written as a folded block (`>-`).
  Unquoted, the build stops on a YAML parse error.
- `outline` does not report descriptions yet: read the SEML files to check coverage.
- Nothing keeps a description in step with its enricher. Update both together.
- Write descriptions in the design language of `DESIGN.md`.

**Docs:** …/guides/use/mcp/prompt-examples (model discovery), …/objects/Entity
