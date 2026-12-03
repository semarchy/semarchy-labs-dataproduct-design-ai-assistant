# Recipe: optional-parameter filters

**Evidence:** optional parameters (`:P IS NULL OR …`) are rare in reviewed models.
Build-validated in `examples/certification` (`FindPractitioners`).

**When:** one endpoint serves several searches; each parameter narrows only when given.

```yaml
_type: NamedQuery
_name: FindPractitioners
active: true
defaultLimit: 100
sort: LastName, FirstName
filter: (:SPECIALTY IS NULL OR Specialty.SpecialtyCode = :SPECIALTY) AND (:NAME IS NULL OR UPPER(LastName) LIKE UPPER(:NAME) || '%') AND Status = :STATUS
queryParameters:
- {_type: QueryParameter, _name: Specialty, bindingName: SPECIALTY, dataType: STRING, mandatory: false}
- {_type: QueryParameter, _name: Name, bindingName: NAME, dataType: STRING, mandatory: false}
- {_type: QueryParameter, _name: Status, bindingName: STATUS, dataType: STRING, mandatory: false, defaultValue: ACTIVE}
```

**Traps:**
- Wrap each `(:P IS NULL OR …)` in parentheses: `AND` binds before `OR`.
- A parameter with a `defaultValue` always filters: here, other statuses must be asked for.
- Set `sort` and `defaultLimit`, so pages are stable and bounded.
- Give an optional parameter no `defaultValue`: an empty-string default makes `:P IS NULL`
  false and the query returns no row (runtime-validated on platform 2.0; call-named-query).
- Leaving out a numeric optional parameter is not runtime-validated. A field report saw
  HTTP 400 "Unable to deserialize value ''" for an omitted numeric one, even with a
  `defaultValue`; the cause is not established. Call each parameter omitted, empty and
  valid before handing the endpoint over; until omission passes, send numeric ones always.

**Docs:** guides/design/certification/certif-execution/named-queries (query parameters,
filtering and sorting), reference/design/objects/NamedQuery
