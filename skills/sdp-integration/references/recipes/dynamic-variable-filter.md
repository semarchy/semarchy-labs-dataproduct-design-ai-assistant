# Recipe: dynamic variable in a filter

**Evidence:** rare in reviewed models. Build-validated in `examples/certification`
(`HOME_REGION`, `MyRegionFreeSlots`).

**When:** a filter depends on who calls (the user's region), not on a value they choose.

**Shape:** a `DynamicVariable`, read from a variable value provider when the user's session
opens, used as `:NAME` in SemQL.

```yaml
_type: DynamicVariable
_name: HOME_REGION
dataType: STRING
providerName: StaffDirectory     # variable value provider declared on the platform
queryString: SELECT REGION_CODE FROM STAFF_REGION WHERE LOGIN = :V_USERNAME
onErrorValue: NONE               # matches no region
---
_type: NamedQuery
_name: MyRegionFreeSlots
filter: SlotStatus = 'FREE' AND Clinic.Region.RegionCode = :HOME_REGION
```

**Traps:**
- The build checks that `:HOME_REGION` exists, never the provider or its query: both live on
  the platform (`sem dm admin variable-providers`).
- Variables in database view filters and columns are ignored at deployment, yet the build
  accepts them (verified). Never secure a view with a variable.
- Pick an `onErrorValue` that matches nothing, so a failed lookup shows nothing.
- Not runtime-validated: the provider query, including `:V_USERNAME` in it.

**Docs:** reference/design/objects/DynamicVariable, reference/design/objects/DatabaseView,
reference/cli/platform-cli/dm/admin/variable-providers
