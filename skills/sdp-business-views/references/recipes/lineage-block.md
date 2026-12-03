# Recipe: lineage block

**Evidence:** common for matched entities in reviewed models. Build-validated in
`examples/showcase` (`AssetBusinessView`).

**When:** the root entity is fuzzy-matched **or ID-matched**. Users need to see which
sources contributed and how the record changed.

**Shape (reserved transition paths):**
```
MasterRecords            "Contributing sources"
├── SourceRecords        "Source data"
└── MasterHistoryRecords "Source history"      (needs historizeMaster: true)
GoldenHistoryRecords     "Change history"      (needs historizeGolden: true)
```
```yaml
- _type: BusinessViewTransition
  _name: MasterRecordsTab
  transitionType: FULLY_QUALIFIED
  transitionPath: MasterRecords
  useCustomLabel: true
  label: Contributing sources
  pluralLabel: Contributing sources
  displayFormTabAs: ICON_LABEL
  displayTransitionNodeAs: ICON_LABEL
  iconUrl: images://mdi/puzzle.svg
  filter: '1 = 1'
```
Each transition holds its own `BusinessViewEntity` on the same entity. Enable history
browsing in the application (`historyBrowsingEnabled: true`).

**Trap:** omit the history tabs when historization is off; restricting lineage to
fuzzy-matched entities silently hides it for ID-matched ones.

**Docs:** guides/design/data-lifecycle-mgmt/data-historization
