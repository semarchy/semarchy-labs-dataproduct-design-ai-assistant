# Recipe: row filters with a dynamic variable

**Evidence:** rare in reviewed models (no row filter, one dynamic variable).
**Verify first: not runtime-validated.** Only the shape is build-validated, in
`examples/apps` (`RegionalAnalyst`, `USER_REGION`).

**When:** a role may read part of an entity only: a region, a business unit.

**Variable** (`dynamic_variables/USER_REGION.DynamicVariable.seml`):
```yaml
_type: DynamicVariable
_name: USER_REGION
dataType: STRING
providerName: UserDirectory     # a variable value provider declared on the platform
queryString: SELECT REGION FROM USER_REGION_MAP WHERE USER_NAME = :V_USERNAME
onErrorValue: NO_REGION         # fail closed: no record has this value
```
**Filter** on the role's entity grant, in SemQL (sdp-semql):
```yaml
- _type: EntityPrivGrant
  _name: PowerPlant
  entity: EnergyPortfolio.entities.PowerPlant.PowerPlant
  defaultAccessType: READ
  filter: GridZone.Region = :USER_REGION
```
Filter the related entities the same way (here `GridZone`: `Region = :USER_REGION`).

**Traps:**
- The build checks the SemQL and the variable name, case included. It does not check the
  provider: an unknown `providerName` builds green. The query is an example; agree it
  with the platform administrator, who creates the provider.
- The filter limits this grant only. Check on a sandbox what a user who also holds an
  unfiltered role sees; give analysts the filtered role alone.
- Test with users of two regions and one without a region before going live.

**Docs:** …/objects/DynamicVariable, …/objects/DataProductPrivGrant (`filter`),
…/start/learn-semql (row-level security)
