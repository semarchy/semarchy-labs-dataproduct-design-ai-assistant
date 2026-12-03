# Recipe: parent and child named query

**Evidence:** named queries are common in reviewed models, `MULTI_RECORDS` occasional.
Build-validated in `examples/certification` (`ClinicRoster`).

**When:** a consumer needs one record and its children in one call.

**Shape:** the root object is the parent; a `MULTI_RECORDS` property walks a child role to
a second query object; a mandatory id parameter; `defaultLimit` caps root records.

```yaml
_type: NamedQuery
_name: ClinicRoster
active: true                       # required
defaultLimit: 1
rootQueryObject: ClinicNetwork.named_queries.ClinicRoster.Clinic
filter: ClinicID = :CLINIC_ID
queryParameters:
- {_type: QueryParameter, _name: ClinicId, bindingName: CLINIC_ID, dataType: NUMBER, mandatory: true}
queryObjects:
- _type: QueryObject
  _name: Clinic
  entity: ClinicNetwork.entities.Clinic.Clinic
  objectProperties:
  - {_type: ObjectProperty, _name: Name, type: VALUE, semQlExpression: ClinicName}
  - _type: ObjectProperty
    _name: Current
    type: MULTI_RECORDS
    semQlExpression: PractitionerAssignments        # child role
    targetObject: ClinicNetwork.named_queries.ClinicRoster.Assignment
    filter: EndDate IS NULL OR EndDate >= CURRENT_DATE()
    sort: StartDate
# second QueryObject "Assignment" on PractitionerClinic, with parent values as paths:
#   {_type: ObjectProperty, _name: Specialty, type: VALUE, semQlExpression: Practitioner.Specialty.SpecialtyLabel}
```

**Traps:**
- A count property uses the same filter as the list it counts:
  `lookup count from PractitionerAssignments where EndDate IS NULL OR EndDate >= CURRENT_DATE() end`.
- `SINGLE_RECORD` on a reference role fails the 2.0.0 build ("last attribute is a
  reference"): Not build-validated yet. Bring parent values in as `VALUE` paths.
- The build checks that every `:BINDING` is a declared parameter or variable.

**Docs:** guides/design/certification/certif-execution/named-queries,
reference/design/objects/NamedQuery
