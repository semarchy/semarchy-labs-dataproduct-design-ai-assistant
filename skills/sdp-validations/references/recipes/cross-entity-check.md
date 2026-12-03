# Recipe: cross-entity check through a reference

**Evidence:** reference navigation in conditions is occasional in reviewed models.
Build-validated in `examples/certification` (`AppointmentSlot.NoFreeSlotInClosedClinic`).

**When:** a record is valid only if a related record is in a given state.

**Shape:** navigate to the parent by its role name (`Clinic.Status`), and say explicitly
what an unknown value means with `COALESCE`.

```yaml
_type: SemQLValidation
_name: NoFreeSlotInClosedClinic
label: No free slot in a closed clinic
entity: ClinicNetwork.entities.AppointmentSlot.AppointmentSlot
validationScope: PRE_CONSO
validationLabel: A free slot needs an open clinic and an active practitioner.
condition: COALESCE(SlotStatus, 'FREE') <> 'FREE' OR (COALESCE(Clinic.Status, 'OPEN') <> 'CLOSED' AND COALESCE(Practitioner.Status, 'ACTIVE') = 'ACTIVE')
```

For a rule over children, use `any <childRole> have (…)` or
`lookup count from <childRole> where … end`; from a child, `<parentRole>.<childRole>`
reaches its siblings (association-integrity).

**Traps:**
- The parent is read as certified data: when parent and child come in the same load,
  certify the parent's entity first (sdp-certification-jobs › ordered-full-job).
- A missing reference is not this rule's job: the `Reference` has its own validation scope.
- The build checks every name in the path ("can't access …"), not the codes you compare.

**Docs:** guides/design/certification/validation/validation-rules,
reference/design/semql/semql-operators (`ANY … HAVE`), guides/design/start/learn-semql
