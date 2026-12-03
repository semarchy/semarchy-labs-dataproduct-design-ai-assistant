# Recipe: null-tolerant format check

**Evidence:** `X IS NULL OR …` conditions are occasional in reviewed models, `REGEXP_LIKE`
rare. Build-validated in `examples/certification` (`Practitioner.LicenseNumberFormat`).

**When:** a value, when present, must follow a pattern. Whether it must be present is a
separate rule (`mandatory` on the attribute).

```yaml
_type: SemQLValidation
_name: LicenseNumberFormat
label: License number format
entity: ClinicNetwork.entities.Practitioner.Practitioner
validationScope: PRE_CONSO
validationLabel: The license number must be two letters followed by six digits (for example AB123456).
condition: LicenseNumber IS NULL OR REGEXP_LIKE(LicenseNumber, '^[A-Z]{2}[0-9]{6}$')
```

**Why PRE_CONSO:** the source record is checked before consolidation, so a malformed value
is caught with the source that sent it.

**Traps:**
- `REGEXP_LIKE` is a SemQL operator; on PostgreSQL it becomes `~` (POSIX), and the `i` flag
  makes it case-insensitive. Anchor the pattern (`^…$`) or a valid substring passes.
- Keep format and presence apart, so each message says one thing; give a valid example in
  `validationLabel`.
- On a matched entity, a PRE_CONSO condition must not read the entity's own primary key:
  the build accepts it (verified), and the check fails for every record.

**Docs:** guides/design/certification/validation/validation-rules,
reference/design/semql/semql-operators (`REGEXP_LIKE`), reference/design/objects/SemQLValidation
