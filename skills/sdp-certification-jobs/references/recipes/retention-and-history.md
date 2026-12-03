# Recipe: retention defaults with per-entity overrides, and history

**Evidence:** retention policies are in every reviewed model, entity overrides in about
half. Build-validated in `examples/certification` (`NetworkRetention`, entities).

**When:** some entities are audited for years, others purged within weeks.

**Shape:** exactly one `DataRetentionPolicy` (the build requires one): defaults for history,
deletions, source data and source errors, then `entityRetentions`. `DEFAULT` inherits.

```yaml
historyType: PERIOD
historyDuration: 2
historyUnit: YEAR
# deletions*, sourceData*, sourceErrors* the same way
entityRetentions:
- entity: ClinicNetwork.entities.Clinic.Clinic
  historyType: PERIOD
  historyDuration: 10
  historyUnit: YEAR
  deletionsType: DEFAULT
  deletionsDuration: 1        # unused with DEFAULT, but 0 fails the build
  deletionsUnit: YEAR
  # sourceData*, sourceErrors*: DEFAULT the same way
- entity: ClinicNetwork.entities.AppointmentSlot.AppointmentSlot
  historyType: NEVER
  historyDuration: 0
  historyUnit: DAY
  # short PERIODs in DAY for the other categories
```

**History:** `historizeGolden` (any entity) and `historizeMaster` (matched entities only;
the build also requires `historizeGolden: true`). Users browse it when the application sets
`historyBrowsingEnabled`, restricted by `historyBrowsingRequiredRole`.

**Traps:**
- Two policies build green; the compiled data product keeps one (observed: the first by
  name) and drops the other.
- Retention applies only once the purge job is scheduled on the data location.
- History starts at the next deploy; existing golden data is not copied in.

**Docs:** guides/design/data-lifecycle-mgmt/retention-policy, …/data-historization,
reference/design/objects/DataRetentionPolicy
