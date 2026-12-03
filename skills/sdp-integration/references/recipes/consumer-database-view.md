# Recipe: consumer database view

**Evidence:** rare in reviewed models. Build-validated in `examples/certification`
(`ClinicDirectory`) on the 2.0.0 CLI.

**When:** a reporting tool reads the data location's database directly. A consumer that
cannot connect to that database uses a named query instead.

```yaml
_type: DatabaseView
_name: ClinicDirectory
entity: ClinicNetwork.entities.Clinic.Clinic
physicalName: V_CLINIC_DIRECTORY      # ^[A-Z][A-Z_0-9]*$
viewType: GD                          # golden, certified records
filter: COALESCE(Status, 'OPEN') <> 'CLOSED'
databaseViewColumns:
- {alias: CLINIC_ID, semQlExpression: ClinicID}
- {alias: CLINIC_NAME, semQlExpression: ClinicName}
- {alias: REGION_CODE, semQlExpression: Region.RegionCode}
```

**Decide:** always expose the id column, so consumers can join and deduplicate. `GD` for
consumers; `GH` for golden history; `SE` and `GE` for error reports.

**Traps:**
- Variables in the filter or columns are ignored at deployment, yet the build accepts them
  (verified): a view cannot filter by user.
- Columns are SemQL: navigate to parents (`Region.RegionCode`) instead of joining later.
- Aliases are a contract with the consumer: renaming one breaks its queries.

**Docs:** reference/design/objects/DatabaseView,
guides/design/certification/certif-execution/database-views
