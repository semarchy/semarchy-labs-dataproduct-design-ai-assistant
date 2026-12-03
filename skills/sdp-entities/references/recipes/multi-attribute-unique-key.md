# Recipe: multi-attribute unique key

**Evidence:** occasional in reviewed models (in 3 of 13; 24 of 85 keys have 2 or 3 parts, and
foreign keys are key parts 39 times). Build-validated in `examples/modeling`
(`ModelPerManufacturerYear`).

**When:** a combination must be unique, for example one model name per manufacturer and year.

**Shape:**
```yaml
_package: FleetCatalog.entities.VehicleModel.unique_keys
_type: UniqueKey
_name: ModelPerManufacturerYear
entity: FleetCatalog.entities.VehicleModel.VehicleModel
label: One model name per manufacturer and model year
validationLabel: This manufacturer already has a model with this name for this model year.
validationScope: PRE_CONSO
keyAttributes:
- attribute: FleetCatalog.references.VehicleModelHasManufacturer.Manufacturer
- attribute: FleetCatalog.entities.VehicleModel.VehicleModel.ModelName
- attribute: FleetCatalog.entities.VehicleModel.VehicleModel.ModelYear
```

**Build-checked:** a foreign key part is named through its reference,
`<Pkg>.references.<Reference>.<toRoleName>`. The entity form
`…VehicleModel.VehicleModel.Manufacturer` fails with "Unknown reference".

**Traps:**
- Every part must be mandatory: NULL is always unique, so a key with an empty part never fires.
  The build accepts optional parts.
- Unique keys are checked on consolidated records, and during data authoring only for basic and
  ID-matched entities. On a fuzzy-matched entity, a match rule usually serves better.
- `validationScope: NONE` builds and disables the key.

**Docs:** guides/design/modeling/uniqueness, reference/design/objects/UniqueKey
