# Recipe: recursive hierarchy with a flat companion

**Evidence:** common in reviewed models. Build-validated in `examples/showcase`
(`SiteBusinessView`, `SiteFlatBusinessView`).

**When:** an entity has a parent reference to itself (sites, categories, cost centres).

**Hierarchical view:**
```yaml
rootFilter: ParentSite.SiteCode IS NULL          # roots only
enableHierarchyView: true
useHierarchyOnOpen: true
rootBusinessViewEntity:
  _name: Site
  transitions:
  - _type: BusinessViewTransition
    _name: ChildSitesTree                          # not the name of a form field
    transitionPath: ChildSites                     # the reference's fromRoleName
    transitionType: FULLY_QUALIFIED
    enableHierarchy: any ChildSites has (1=1)
    enableHierarchyInterpreter: SEMQL
    expandHierarchyByDefault: true
    transitionVisible: '0'
    transitionVisibleInterpreter: LITERAL
    businessViewEntity:
      _type: BusinessViewEntityReference
      ref: AssetRegistry.entities.Site.business_views.SiteBusinessView.Site
```

**Flat companion:** same root entity, no `rootFilter`, no self transition,
`enableHierarchyView: false`. Every filtered entry (errors, worklists, built-in filters)
points at it.

**Traps:**
- A filtered entry on the hierarchical view shows only roots that match the filter.
- A tree node draws the display card's avatar and **primary** text only; the secondary text
  never shows. Put a node signal in the primary text, conditionally
  (`Name || CASE WHEN n > 0 THEN ' (' || SEM_CAST_STRING(n) || ')' ELSE '' END`), or in an
  avatar `CASE` returning two icons (sdp-collections › display-card-avatar).

**Docs:** …/display-components/business-view (hierarchy options)
