# Recipe: association entity with payload

**Evidence:** entities with two references and their own attributes are common in reviewed models;
`RESET_MATCHING` appears in 3 of 13. Build-validated in `examples/modeling` (`Ownership`).

**When:** a many-to-many link carries its own facts (period, share, role).

**Shape:** an entity with its own id and attributes (`StartDate` mandatory, `EndDate`,
`SharePercent`) and two owned references, one per side.
```yaml
# references/OwnershipHasVehicle.Reference.seml (OwnershipHasOwner is the same)
deletePropagation: CASCADE
splitDuplicatePropagation: RESET_MATCHING   # child and parent are both fuzzy-matched
oneToMany: true
fromEntity: FleetCatalog.entities.Ownership.Ownership
fromRoleName: Ownerships
toEntity: FleetCatalog.entities.Vehicle.Vehicle
toRoleName: Vehicle
```
When several feeds report the link and both parents are fuzzy-matched, make the association
fuzzy-matched too, matching on both parents and the start date:
```
Record1.Vehicle.VehicleID = Record2.Vehicle.VehicleID AND Record1.Owner.OwnerID = Record2.Owner.OwnerID
AND Record1.StartDate = Record2.StartDate
```

**Build-checked:** `RESET_MATCHING` is a value of `splitDuplicatePropagation`, not of
`deletePropagation` ("Value must be CASCADE | NULLIFY | RESTRICT").

**Traps:**
- `RESET_MATCHING` re-matches the children of a parent golden record split in a duplicate manager.
  The docs scope it to references where both entities are fuzzy-matched; the build accepts it on
  any reference.
- Re-matched children get new golden ids and lose their value overrides.
- If one feed alone supplies the link, keep the association basic and omit the property.

**Docs:** reference/design/objects/Reference (`splitDuplicatePropagation`),
guides/design/modeling/relationships
