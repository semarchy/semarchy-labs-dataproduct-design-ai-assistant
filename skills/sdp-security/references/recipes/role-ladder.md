# Recipe: role ladder

**Evidence:** common in reviewed models (all declare an integration role and a data
administrator role; most grant READ_WRITE widely, pure reader roles are about one in
five). Build-validated in `examples/apps` (six grants). The loader trap is
runtime-validated on a SaaS sandbox, October 2026.

**When:** the personas in `DESIGN.md` need different rights.

**Ladder:** many readers, few writers; the person who loads data holds the API flag.

| Role | Grant |
|---|---|
| PortfolioViewer | `READ`, no create or checkout, masks |
| RegionalAnalyst | `READ` with a row filter |
| PortfolioEditor | `READ_WRITE` on what it owns, `READ` elsewhere |
| PortfolioSteward | `READ_WRITE` and create everywhere, loads the demo data |
| PortfolioIntegration | REST API role of the pipelines, not held by people |
| PortfolioAdmin | `dataAdminRole: true` |

```yaml
_name: PortfolioSteward
_type: DataProductPrivGrant
roleName: PortfolioSteward
integrationWsRole: true
entityPrivGrants:
- _type: EntityPrivGrant
  _name: GridZone                  # reference data: create it too
  entity: EnergyPortfolio.entities.GridZone.GridZone
  defaultAccessType: READ_WRITE
  createAllowed: true
  checkoutAllowed: true
```

**Traps:**
- A platform administrator cannot load either unless one of their roles carries
  `integrationWsRole` (SDP-DESIGN-LOADER).
- Rights are checked per record: `READ` on a reference entity refuses the first record
  the loader creates there (403).
- `dataAdminRole` covers the applications only, not the REST API.
- `checkoutAllowed` lets a user edit in a stepper: keep it false for readers.
- One grant per role: the build refuses two grants with the same `roleName`.

**Docs:** …/objects/DataProductPrivGrant, …/admin/data-management/configuration/dm-roles
