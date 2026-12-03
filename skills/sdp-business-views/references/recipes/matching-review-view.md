# Recipe: matching-review view

**Evidence:** build-validated in `examples/showcase` (`AssetMatchingReviewBusinessView`).

**When:** stewards need queues of suggested merges and suspect duplicates.

**Shape:** a business view on the matched entity using the stewardship collection view
(see sdp-matching › duplicate-stewardship), with two built-in filters:

```yaml
businessEntityBuiltInFilters:
- _type: BusinessEntityBuiltInFilter
  _name: SuggestedMerges
  label: Suggestions to validate
  semQlCondition: SuggestedMergeID IS NOT NULL
  visible: true
- _type: BusinessEntityBuiltInFilter
  _name: SuspectDuplicates
  label: Suspect duplicates
  semQlCondition: MastersCount > 1 and ConfirmationStatus = 'PARTIALLY_CONFIRMED'
  visible: true
```
And two navigation entries with `viewType: GD` and
`appliedFilter: <view>.<rootEntityName>.SuggestedMerges` (or `.SuspectDuplicates`).

**Trap:** filter through these companion attributes rather than comparing the boolean
match flags directly.

**Docs:** …/display-components/business-view, …/application-actions/browse-business-view
