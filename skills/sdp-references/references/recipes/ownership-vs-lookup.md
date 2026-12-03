# Recipe: ownership versus lookup

**Evidence:** common in reviewed models (RESTRICT in 8 of 13, CASCADE in 5, mandatory references
in 8). Build-validated in `examples/modeling`.

**When:** deciding what happens to children when their parent is deleted.

| Link | `deletePropagation` | `oneToMany` | Fixture example |
|---|---|---|---|
| Owned child, dies with its parent | `CASCADE` | `true` | ServiceRecord → Vehicle |
| Lookup to shared data | `RESTRICT` | as the business says | Vehicle → VehicleModel |
| Optional link to clear | `NULLIFY` | `false` only | none |

```yaml
_name: ServiceRecordHasVehicle
deletePropagation: CASCADE
validationScope: PRE_CONSO
oneToMany: true                  # true = mandatory parent; false (default) = optional
mandatoryValidationLabel: A service record needs a vehicle.
fromEntity: FleetCatalog.entities.ServiceRecord.ServiceRecord
fromRoleName: ServiceRecords     # plural: navigation from the parent
toEntity: FleetCatalog.entities.Vehicle.Vehicle
toRoleName: Vehicle              # singular: navigation from the child
toRolePhysicalName: VEHICLE_ID
foreignAttribute: {_type: ForeignAttribute, _name: Vehicle, physicalName: VEHICLE_ID, ...}
```

**Build-checked:** the foreign attribute `_name` must equal `toRoleName`; `NULLIFY` on a mandatory
reference fails ("Reference is mandatory"); `CASCADE` needs `enableDelete: true` on the child;
two references from one child cannot share a `toRoleName`.

**Traps:**
- Two references into one parent may share a `fromRoleName`: the build accepts it, and the
  navigation then resolves to the other reference (a SemQL path through it fails or reads the
  wrong entity). Keep role names unique per entity.
- `oneToMany` reads like a cardinality but means "mandatory".
- Physical names are checked against database keywords (`ORDER`, `USER` fail).

**Docs:** guides/design/modeling/relationships, reference/design/objects/Reference
