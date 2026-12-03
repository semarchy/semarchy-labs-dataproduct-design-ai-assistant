# Recipe: tiered matcher

**Evidence:** common in reviewed models. Build-validated in `examples/showcase` (entity `Asset`).

**When:** several ways to recognise the same thing, from certain to plausible.

**Shape:** exact identifier first, then strong combinations above the merge threshold,
then weak signals scored low. Each rule bins on an equality key so it compares few pairs.

```yaml
matcher:
  _type: SemQLMatcher
  _name: AssetMatcher
  matchRules:
  - {_type: SemQLMatchRule, _name: ExactSerial, matchScore: 100,
     condition: Record1.SerialNumber IS NOT NULL AND Record1.SerialNumber = Record2.SerialNumber,
     binningExpressions: [{expression: SerialNumber}]}
  - {_type: SemQLMatchRule, _name: SameModelVerySimilarName, matchScore: 90,
     condition: Record1.ModelCode = Record2.ModelCode AND SEM_EDIT_DISTANCE_SIMILARITY(Record1.AssetNameNorm, Record2.AssetNameNorm) >= 92,
     binningExpressions: [{expression: ModelCode}]}
  - {_type: SemQLMatchRule, _name: PhoneticName, matchScore: 40,   # merges from a cluster of 8 on
     condition: Record1.AssetNamePhonetic = Record2.AssetNamePhonetic,
     binningExpressions: [{expression: AssetNamePhonetic}]}
  useTransitiveMatchScore: true
  useMultiIterationGrouping: true
  mergeThresholdNewGroup: 85      # same value on the five other mergeThreshold* properties
  mergeThresholdRemergingPreviouslySplit: 100
  autoConfirmGoldenThreshold: 95
```

**Prepare the keys** with a PRE_CONSO enricher (normalized name, phonetic key) and mark
those attributes non-searchable.

**Weak rules merge too:** a group merges on the average of its pair scores, so a rule scored
below the threshold merges a record it links to a large enough cluster
(`SDP-MATCH-GROUP-AVERAGE`). Score such rules with [suggest-only-scores](suggest-only-scores.md).

**Traps:** a score equal to the threshold never merges a pair on its own (exclusive). A rule
without binning compares every pair. A "suspect only" label changes nothing.

**Docs:** guides/design/certification/match-merge/match-rules
