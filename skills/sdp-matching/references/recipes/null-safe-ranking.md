# Recipe: NULL-safe custom ranking

**Evidence:** the unsafe form was found in reviewed models and in a reference model.
Safe form build-validated in `examples/showcase` (`LatestInspection`).

**When:** "the latest", "the largest" or "the most complete" value must win.

**Problem:** `X DESC` ranks NULL first on the target database, so a record without a
value beats every record with one. The build stays green.

**Safe forms:**
```yaml
consolidationStrategy: CUSTOM_RANKING
consolidationOrderByExpression: LastInspectionDate DESC NULLS LAST
```
or, when you need an explicit floor:
```yaml
consolidationOrderByExpression: COALESCE(PurchaseValue, 0) DESC
```
To rank by publisher first, then by value (not yet in the fixture, build it before relying on it):
```yaml
consolidationOrderByExpression: CASE PublisherID WHEN 'LEDGER' THEN 1 WHEN 'SURVEY' THEN 2 ELSE 3 END, LastInspectionDate DESC NULLS LAST
```

**Smallest or largest value, skipping nulls:** SMALLEST_VALUE and LARGEST_VALUE cannot skip
nulls (the build refuses it); write CUSTOM_RANKING with `X ASC NULLS LAST` or `X DESC NULLS LAST`.

**Also check:** the attribute you rank on matches the label of the rule.

**Lint:** `SDP-SURV-DESC-NULLS`.

**Docs:** guides/design/certification/match-merge/survivorship-rules, guides/design/start/learn-semql
