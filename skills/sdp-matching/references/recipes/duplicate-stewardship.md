# Recipe: duplicate stewardship

**Evidence:** common in reviewed models. Build-validated in `examples/showcase`.

**When:** stewards must confirm suggested merges, merge, or split.

**Objects:**
1. A `DupsManager` on the entity, with `enableMasterValuePicking: true`.
2. In the entity's action set: `DirectConfirmDupsAction`, `ReviewAndConfirm`,
   `MergeOrSplit`, `ReviewSuggestions` (each pointing at the duplicate manager), and
   `ExplainRecordAction`.
3. A stewardship collection view showing `ConfidenceScore`, `MastersCount`,
   `ConfirmationStatus`, `SuggestedMergeID`.
4. A matching-review business view with built-in filters (see sdp-business-views ›
   matching-review-view) and two navigation entries using `appliedFilter`.

```yaml
- _type: ReviewSuggestions
  _name: ReviewSuggestions
  label: Review suggestions
  useCustomLabel: true
  dupsManager: AssetRegistry.entities.Asset.dups_managers.ManageAssetDups
  enableEdit: true
  waitDialogEnabled: false
  onAcceptPromptGoldenId: false
  mandateResolveAllSuggestions: false
```

**Traps:** do not model match review as a workflow, and do not add a plain browse entry
for the duplicate manager; the actions above are the entry points. A merge that replaces
the action list (`apply --merge` with fewer actions) drops them silently: the build stays
green and the review screen is gone (`SDP-MATCH-NO-REVIEW-ENTRY`).

**Docs:** reference/design/objects/DupsManager, …/ActionSet
