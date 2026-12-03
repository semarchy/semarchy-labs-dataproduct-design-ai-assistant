# Recipe: ordered full job

**Evidence:** custom certification jobs are common in reviewed models. Build-validated in
`examples/certification` (`INGEST_ALL`).

**When:** one load brings several entities that reference each other.

**Shape:** one `ModelJobTask` per entity, in dependency order: reference data, then the
entities that reference it, then associations. Write the six phase flags out, as the docs
snippet does: an omitted flag is also omitted from the compiled data product.

```yaml
_type: CertificationJob
_name: INGEST_ALL
jobType: INTEGRATION
queueName: Network
modelTasks:
- _type: ModelJobTask
  _name: Region
  entity: ClinicNetwork.entities.Region.Region
  sourceDataEnrichmentEnabled: true
  sourceValidationEnabled: true
  matchEnabled: true
  consolidationEnabled: true
  consolidatedDataEnrichmentEnabled: true
  postConsoValidationEnabled: true
# then Specialty, Clinic, Practitioner, PractitionerClinic, same flags
```

**Traps (each builds green, verified):**
- Tasks compile in the order written; children before parents is not reported.
- A job may leave out an entity that its entities reference.
- A merge changes golden ids: a job that certifies a matched entity should also certify
  the entities that reference it.
- The same job serves workflows (`SubmitAutomation.integrationJob`) and loads; a stepper
  without a job gets a generated one, `DAJ_<Stepper>`, which certifies the stepper's
  entities only: never a load's job (`SDP-LOAD-JOB`).
- An entity in no job builds green and has no job for its loads (`SDP-JOB-INTEGRATION`).

**Docs:** guides/design/certification/certif-execution/certification-jobs,
reference/design/objects/CertificationJob
