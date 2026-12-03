# Recipe: survivorship mix

**Evidence:** common in reviewed models. Build-validated in `examples/showcase`.

**When:** sources are trusted differently depending on the attribute.

**Shape:**
| Rule | Strategy | Attributes | Skip nulls |
|---|---|---|---|
| `DefaultRule` (default) | PREFERRED_PUBLISHER, ledger first | all others | no (not allowed) |
| `LedgerFirst` | PREFERRED_PUBLISHER | name, model, value | no (not allowed: several attributes) |
| `SerialNumberFirstKnown` | PREFERRED_PUBLISHER | one optional attribute | **yes** |
| `StatusMostFrequent` | MOST_FREQUENT_VALUE | status | no (not supported) |
| `LatestInspection` | CUSTOM_RANKING | date, notes | no — see null-safe-ranking |
| `IdRule` (ID survivorship) | PREFERRED_PUBLISHER | golden id | no |

```yaml
_type: StandardSurvivorshipRule
_name: SerialNumberFirstKnown
label: Serial number, first known
entity: AssetRegistry.entities.Asset.Asset
defaultRule: false
consolidationStrategy: PREFERRED_PUBLISHER
consolidationSkipNulls: true
overrideStrategy: UNTIL_CONSOLIDATED_VAL_CHANGE
attributes: [{attributeName: SerialNumber}]
publisherRankings:
- {_type: ConsoPublisherRanking, publisher: AssetRegistry.publishers.LEDGER}
- {_type: ConsoPublisherRanking, publisher: AssetRegistry.publishers.SURVEY}
```

**Traps:** the build rejects skip-nulls on a multi-attribute or default rule
("Not allowed for default rule with multiple attributes"). Without a split, a NULL from the
top publisher erases a value another source knows. `MOST_FREQUENT_VALUE` cannot skip nulls.
A matched entity without a default standard rule builds green before sem-design 2.2 and the
deployment is refused (`SDP-SURV-NO-DEFAULT`). A complex attribute in a rule whose override
strategy is not `NO_OVERRIDE` builds green and is refused too (`SDP-SURV-COMPLEX-OVERRIDE`).

**Docs:** guides/design/certification/match-merge/survivorship-rules
