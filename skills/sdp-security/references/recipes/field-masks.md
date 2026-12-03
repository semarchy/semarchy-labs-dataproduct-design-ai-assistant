# Recipe: field masks for personal data

**Evidence:** occasional in reviewed models (attribute grants in 4 of 13, `DENIED` masks
in 1). Build-validated in `examples/apps` (`PortfolioViewer`, `RegionalAnalyst`).

**When:** an entity holds personal or sensitive values that most roles need not see.

**Shape:** the entity stays readable; the sensitive attributes are denied.
```yaml
- _type: EntityPrivGrant
  _name: Operator
  entity: EnergyPortfolio.entities.Operator.Operator
  defaultAccessType: READ
  exportAllowed: false
  attributePrivGrants:
  - accessType: DENIED
    attribute: EnergyPortfolio.entities.Operator.Operator.ContactEmail
  - accessType: DENIED
    attribute: EnergyPortfolio.entities.Operator.Operator.ContactPhone
```
Say "Personal data" in each attribute's description, set `searchable: false`, and let
one steward role read them.

**Traps:**
- Verify on a sandbox: an enricher, a display card or a form expression that looks up a
  masked attribute can copy or show the value the mask hides. Keep personal attributes
  out of computed fields.
- The build accepts an attribute grant that names another entity's attribute: keep each
  mask under its own entity's grant.
- The build accepts `DENIED` on the primary key. Never mask the key.
- MCP answers apply the signed-in user's privileges, so masks protect agent answers too.

**Docs:** …/objects/DataProductPrivGrant (`attributePrivGrants`), …/guides/use/mcp
