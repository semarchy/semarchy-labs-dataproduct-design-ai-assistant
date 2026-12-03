# Recipe: stewardship folders

**Evidence:** error entries are common in reviewed models (SAWE in 7 of 13, SDWE in 3);
worklists through `appliedFilter` were not seen. Build-validated in `examples/apps`
(`Stewardship` folder, `PortfolioStewardship`).

**When:** stewards must find what to fix without building a search.

**Errors** — one entry per entity, `requiredRole` on each:
- basic entity: `viewType: SAWE`. The build refuses `SDWE` on a basic entity.
- matched entity: `viewType: SDWE` (loaded data in error); add `SAWE` only if users
  author records, and `GDWE` if post-consolidation validations exist.

**Worklists** — a built-in filter of a flat business view, applied by the entry:
```yaml
- _type: BrowseBusinessViewAction
  _name: PlantsMissingCapacity
  businessView: EnergyPortfolio.entities.PowerPlant.business_views.PowerPlantBusinessView
  label: Capacity to complete
  viewType: GD
  appliedFilter: EnergyPortfolio.entities.PowerPlant.business_views.PowerPlantBusinessView.PowerPlant.MissingCapacity
  nbRecordsBadgeVisible: true
  requiredRole: PortfolioSteward
```
**Matching review** — the same entry shape on the review view's `SuggestedMerges` and
`SuspectDuplicates` filters (sdp-business-views › matching-review-view).

**Traps:**
- Users cannot remove an applied filter. Keep a plain browse entry next to the worklist.
- `appliedFilter` is `<view>.<rootEntity _name>.<filter>`; the build rejects a filter of
  another view.
- On a hierarchical view a filtered entry lists only roots: use a flat view.
- `requiredRole` on the folder is not inherited.

**Docs:** …/application-actions/browse-business-view (`viewType`, `appliedFilter`)
