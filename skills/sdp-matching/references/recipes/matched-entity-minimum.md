# Recipe: what a matched entity needs to build

**Evidence:** sem-design 2.0.0 builds of `examples/showcase` (`Asset`, fuzzy-matched)
with one piece removed at a time; messages as printed.

**When:** writing a fuzzy- or ID-matched entity, even for a first build of the model alone.
It does not build without these pieces (nor without a display card): write them together.

| Piece | Needed by | Without it |
|---|---|---|
| `sourceIdGeneration`; `goldenIdGeneration` (fuzzy) | build | `must define a sourceIdGeneration`, `…goldenIdGeneration` |
| `matcher` (fuzzy) | build | `Fuzzy matched entity <E> must define a matcher` |
| one `IDSurvivorshipRule`: `CUSTOM_RANKING` or `PREFERRED_PUBLISHER` | build | `must define one id survivorship rule` |
| a `DataRetentionPolicy` in the data product | build | `must define at least one retention policy` |
| a default `StandardSurvivorshipRule` | deployment | `No value present` (`SDP-SURV-NO-DEFAULT`) |
| a `Publisher` per feed | loads, rules ranking publishers | `Unknown reference` on `<DP>.publishers.<CODE>` |

With no rule naming one, the build needs no publisher; a load does
(sdp-demo-data › load-request).

```yaml
# entities/Asset/Asset.Entity.seml
entityType: FUZZY_MATCHED
primaryKey: AssetRegistry.entities.Asset.Asset.AssetID  # LongInteger: SEQUENCE golden ids
sourceIdGeneration: {mode: MANUAL}
goldenIdGeneration: {mode: SEQUENCE, startWith: 1}
matcher: {_type: SemQLMatcher, ...}   # tiered-matcher
# survivorship_rules/IdRule.IDSurvivorshipRule.seml
consolidationStrategy: PREFERRED_PUBLISHER
consolidationSkipNulls: false
publisherRankings: [{_type: ConsoPublisherRanking, publisher: AssetRegistry.publishers.LEDGER}]
# DefaultRule.StandardSurvivorshipRule.seml: defaultRule: true, the same ranking
```

**Traps:** an ID-matched entity needs no matcher and refuses `goldenIdGeneration`. A
`DETECT_DUPS` transition validation needs the matcher.

**Docs:** guides/design/certification/match-merge/survivorship-rules,
guides/design/certification/declare-publishers
