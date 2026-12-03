# Recipe: ID-matched registry entity

**Evidence:** occasional in reviewed models (ID-matched entities in 3 of 13; with MANUAL ids in 1).
Build-validated in `examples/modeling` (`Manufacturer`).

**When:** every feed already carries the same identifier (a standard code, a registry number).
Records with the same id become one golden record; there is no matcher.

**Shape:**
```yaml
entityType: ID_MATCHED
attributes:
- _type: EntityAttribute
  _name: ManufacturerCode
  label: Manufacturer code (WMI)
  physicalName: MFRCODE
  dataType: String
  length: 3
  mandatory: true
  mandatoryValidationScope: PRE_CONSO
primaryKey: FleetCatalog.entities.Manufacturer.Manufacturer.ManufacturerCode
sourceIdGeneration:
  mode: MANUAL          # users type the shared code; no goldenIdGeneration
```
Add one `IDSurvivorshipRule` ranking the publishers.

**Build-checked:**
- `goldenIdGeneration` is refused ("The id matched entity … cannot define a goldenIdGeneration"):
  the golden id is the shared id.
- The `IDSurvivorshipRule` is still required.

**Traps:**
- ID matching is an exact comparison. If feeds format the code differently (case, padding), clean
  it before loading, or one thing becomes two golden records.
- Keep the code a `String` when it can hold letters or leading zeros.
- Choose fuzzy matching as soon as one feed lacks the identifier.

**Docs:** guides/design/modeling/entities-attributes, guides/design/modeling/uniqueness
