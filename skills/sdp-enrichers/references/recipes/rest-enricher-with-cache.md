# Recipe: REST enrichment on demand, with a cache

**Evidence:** rare in reviewed models. Enricher and cache build-validated in
`examples/certification` (`RegistryLookup`, `RegistryCache`). The REST client itself
is a platform object, not SEML: not build-validated.

**When:** a value comes from an external service that is slow, rate-limited or paid.

**Shape:** `pluginId` is the REST client's bare name; the cache names the same client with a
`C` prefix (`P` for a Java plugin). Scope `NONE` plus a stepper button keeps loads from
calling the service (stepper-only-enricher).

```yaml
_type: RestClientEnricher
_name: RegistryLookup
label: Registry lookup
enricherExecutionScope: NONE
condition: RegistryCode IS NOT NULL
pluginId: HealthRegistry
enricherCache: ClinicNetwork.enricher_caches.RegistryCache
pluginInputs:
- {inputName: registryCode, expression: RegistryCode}
pluginOutputs:
- {outputName: officialName, attributeName: OfficialName}
onErrorBehavior: SKIP_RECORDS
numberOfRetry: 0
processingBatchSize: 100
threadPoolSize: 1
---
_type: EnricherCache
_name: RegistryCache
pluginIdOrRestClientName: CHealthRegistry
cacheTableName: CACHE_REGISTRY
cacheValidity: 168               # hours
outputList: officialName,registryStatus
```

**Traps:**
- The build never checks `pluginIdOrRestClientName`: bare or misspelled, it builds green.
  The deploy refuses a bare name; a misspelled one leaves the cache unused.
- If the service answers "no match" with HTTP 404, add 404 to the client's
  `successStatusCodes` (`"2xx"` in the CLI reference) and drop an `errorSelector` that
  fires on that body, or the stepper fails instead of returning nothing.
- A cache disables multithreading for the enricher.

**Docs:** reference/design/objects/RestClientEnricher, …/EnricherCache,
guides/design/certification/enrichment/enrichment-rules, reference/cli/platform-cli/dm/admin/rest-clients
