# Recipe: a job per feed plus a full job, across queues

**Evidence:** several queues appear in about a third of reviewed models. Build-validated in
`examples/certification` (`INGEST_ALL`, `LOAD_PRACTITIONERS`, `LOAD_SLOTS`).

**When:** feeds arrive at different times or volumes, and one must not wait behind another.

**Rule:** a queue runs one job at a time, first in, first out; different queues run in
parallel. Jobs that certify the same entity share a queue.

| Job | Tasks | Queue |
|---|---|---|
| `INGEST_ALL` | Region … PractitionerClinic | `Network` |
| `LOAD_PRACTITIONERS` | Practitioner, PractitionerClinic | `Network`: shares entities |
| `LOAD_SLOTS` | AppointmentSlot | `Slots`: no other job has it |

```yaml
_type: CertificationJob
_name: LOAD_SLOTS
jobType: INTEGRATION
queueName: Slots
modelTasks:
- _type: ModelJobTask
  _name: AppointmentSlot
  entity: ClinicNetwork.entities.AppointmentSlot.AppointmentSlot
  # flags: see trimmed-basic-tasks
```

**Traps:**
- The build does not check queues: one entity in jobs on two queues builds green
  (verified), and the docs warn of conflicting updates and deadlocks.
- Parallel processing is not supported for fuzzy-matched entities: keep every job that
  certifies one on the same queue.
- A queue set to suspend on error blocks the jobs behind the failing one. Queues are
  configured on the platform (Platform CLI), not in SEML.

**Docs:** guides/design/certification/certif-execution/certification-jobs (queues, parallelism)
