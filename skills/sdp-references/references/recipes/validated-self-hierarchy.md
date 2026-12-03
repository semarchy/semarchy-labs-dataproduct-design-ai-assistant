# Recipe: validated self-reference hierarchy

**Evidence:** rare in reviewed models (2 of 13; one validated before consolidation).
Build-validated in `examples/modeling` (`DepotHasParent`, `NotItsOwnParent`).

**When:** records of one entity nest (region > depot > yard).

**Shape:**
```yaml
# references/DepotHasParent.Reference.seml
deletePropagation: RESTRICT      # a parent with children cannot be deleted
validationScope: PRE_CONSO       # a parent code that does not exist is rejected
fromEntity: FleetCatalog.entities.Depot.Depot
fromRoleName: ChildDepots
toEntity: FleetCatalog.entities.Depot.Depot
toRoleName: ParentDepot
toRolePhysicalName: PARENT_DEPOT
# oneToMany omitted (optional): roots have no parent
```
```yaml
# entities/Depot/validations/NotItsOwnParent.SemQLValidation.seml
validationScope: PRE_CONSO
condition: FID_ParentDepot IS NULL OR (FID_ParentDepot <> DepotCode AND
  (ParentDepot.FID_ParentDepot IS NULL OR ParentDepot.FID_ParentDepot <> DepotCode))
```

**Build-checked:** comparing the role itself fails (`ParentDepot IS NULL`: "last attribute is a
reference"); compare `FID_ParentDepot` or `ParentDepot.DepotCode`. A POST_CONSO validation is
refused on a basic entity.

**Traps:**
- `validationScope: NONE` builds and accepts parents that do not exist.
- `oneToMany: true` builds, but makes the reference mandatory, so every root is invalid.
- The validation stops one- and two-level cycles only. It navigates to the parent, so it is
  build-validated, not load-tested: check a cycle sent in one batch.
- Tree screens are in sdp-business-views.

**Docs:** guides/design/modeling/relationships, reference/design/objects/SemQLValidation
