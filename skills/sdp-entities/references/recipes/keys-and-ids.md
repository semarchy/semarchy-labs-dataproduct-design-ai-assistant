# Recipe: keys and id generation

**Evidence:** sem-design 2.0.0 builds of `examples/showcase` (`Asset`) with the key type
or the golden mode changed; messages as printed. Type pairs read in the Design CLI source.

**When:** choosing an entity's key and how its ids are generated.

| Entity | The key holds | Generation | Key `dataType` |
|---|---|---|---|
| Basic | the record id | `sourceIdGeneration` | `SEQUENCE`: `LongInteger`; `UUID`: `UUID`; `MANUAL`, `SEMQL`: `String`, `Integer` or `LongInteger` |
| ID-matched | the id the sources share | `sourceIdGeneration` only; `goldenIdGeneration` is refused | as for basic |
| Fuzzy-matched | the golden id | both; `goldenIdGeneration` is `SEQUENCE` or `UUID` | fits both modes |

On a fuzzy-matched entity the sources keep their own ids in `SourceID`
(sdp-demo-data › load-request), so `SEQUENCE` golden ids need a `LongInteger` key even when
every source sends text ids.

```yaml
# entities/Asset/Asset.Entity.seml: text ids from the feeds, generated golden ids
primaryKey: AssetRegistry.entities.Asset.Asset.AssetID   # dataType: LongInteger
sourceIdGeneration: {mode: MANUAL}
goldenIdGeneration: {mode: SEQUENCE, startWith: 1}
```

**Build-checked:** a mismatch prints `The primaryKey <Key> is backed by a String column which
is not compatible with mode SEQUENCE`, for the source mode and the golden mode alike: look at
both. Without `goldenIdGeneration` a fuzzy-matched entity fails with `must define a
goldenIdGeneration`.

**Traps:** `startWith` applies to `SEQUENCE` only. `SEMQL` without `idExpression` builds
green (semql-source-id).

**Docs:** reference/design/objects/Entity (`sourceIdGeneration`, `goldenIdGeneration`)
