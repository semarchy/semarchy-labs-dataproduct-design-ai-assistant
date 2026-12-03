# Recipe: labelled drill-down

**Evidence:** common in reviewed models. Build-validated in `examples/showcase`
(`SiteBusinessView` › `InstalledAssets`).

**When:** from a parent, users open its children as a tab and as a tree node.

```yaml
- _type: BusinessViewTransition
  _name: InstalledAssets
  label: Installed assets
  pluralLabel: Installed assets
  useCustomLabel: true
  iconUrl: images://mdi/cog.svg
  transitionPath: Assets                   # fromRoleName of the child's reference
  transitionType: FULLY_QUALIFIED
  displayFormTabAs: ICON_LABEL
  displayTransitionNodeAs: ICON_LABEL
  visibleInFormTabCondition: any Assets has (1=1)
  businessViewEntity:
    _type: BusinessViewEntity
    _name: SiteAsset
    entity: AssetRegistry.entities.Asset.Asset
```

**Rules:** the tab label comes from `pluralLabel`. Hide the tab when there are no
children. Name the transition differently from every form element.

**Trap:** `any X has (1=1)` counts every related record; when the child entity holds two
kinds of records, filter on the kind you mean.

**Docs:** …/display-components/business-view (transitions)
