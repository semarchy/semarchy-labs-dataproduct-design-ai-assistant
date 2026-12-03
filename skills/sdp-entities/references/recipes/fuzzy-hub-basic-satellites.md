# Recipe: fuzzy hub with basic satellites

**Evidence:** occasional in reviewed models (4 of 13). Build-validated in `examples/modeling`
(`Vehicle`, `ServiceRecord`, `MileageReading`).

**When:** one business object arrives from several feeds and must be merged, but its repeating
details (history, readings, notes) have a single source or are authored in the hub.

**Shape:** the hub is fuzzy-matched; each satellite is basic, with a generated id, and is owned by
the hub through a mandatory `CASCADE` reference (see sdp-references › ownership-vs-lookup).

```yaml
# entities/Vehicle/Vehicle.Entity.seml
entityType: FUZZY_MATCHED
sourceIdGeneration: {mode: MANUAL}          # the feed's own id
goldenIdGeneration: {mode: SEQUENCE, startWith: 1}
matcher: {_type: SemQLMatcher, ...}         # see sdp-matching
# entities/ServiceRecord/ServiceRecord.Entity.seml
entityType: BASIC
sourceIdGeneration: {mode: SEQUENCE, startWith: 1}
# references/ServiceRecordHasVehicle.Reference.seml
deletePropagation: CASCADE
oneToMany: true                             # mandatory parent
```

**Build-checked:** a fuzzy-matched hub needs one `IDSurvivorshipRule`, and every entity, satellites
included, needs a display card ("must define at least one display card").

**Traps:**
- Do not make a satellite fuzzy-matched because its hub is: that adds a matcher, survivorship and
  duplicate screens for data that has one source.
- In the certification job, put the hub before its satellites.
- An attribute every feed sends about the object belongs on the hub, where survivorship can
  arbitrate it; a satellite holds rows the hub has many of.
- A satellite of source cross-references (`SourceSystem`, `SourceId`, `SourceEmail`…)
  re-implements the hub's master records, which keep each source's `SourceID`, `PublisherID`
  and values: load each source into the hub instead (`SDP-ENTITY-SOURCE-XREF`).

**Docs:** guides/design/modeling/entities-attributes, reference/design/objects/Entity
