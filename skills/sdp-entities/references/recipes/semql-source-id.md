# Recipe: SemQL-computed source ID

**Evidence:** occasional in reviewed models (6 of 13), mostly basic entities with a `String` key.
Build-validated in `examples/modeling` (`VehicleModel`).

**When:** a record has a natural key made of its own values and its parent's id, and nobody should
have to type it.

**Shape:**
```yaml
primaryKey: FleetCatalog.entities.VehicleModel.VehicleModel.ModelKey   # String, length 60
sourceIdGeneration:
  mode: SEMQL
  idExpression: SUBSTR(FID_Manufacturer || '-' || UPPER(SEM_NORMALIZE(ModelName)) || '-' || ModelYear, 1, 60)
```
`FID_<toRoleName>` is the parent id held by the reference; it is the form reviewed models use.
Make that reference mandatory (`oneToMany: true`) so the part is never empty.

**Traps:**
- `mode: SEMQL` without `idExpression` builds green. Always write the expression.
- Truncate to the key length with `SUBSTR(…, 1, n)`.
- On PostgreSQL `'A' || NULL` is NULL: wrap every optional part in `COALESCE`, or the id is empty.
- `startWith` only applies to `SEQUENCE`.
- Not runtime-validated here: which load paths evaluate the expression, and whether editing a part
  later changes the id. Treat the key as fixed once the record exists.

**Docs:** reference/design/objects/Entity (`sourceIdGeneration`), guides/design/modeling/uniqueness
