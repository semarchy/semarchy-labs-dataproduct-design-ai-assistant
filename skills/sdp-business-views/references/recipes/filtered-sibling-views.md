# Recipe: filtered sibling views

**Evidence:** common in reviewed models. Build-validated in `examples/showcase`
(`AssetInServiceBusinessView`).

**When:** users need a fixed slice of an entity as its own entry in the navigation.

**Shape:** a second business view on the same root entity, with its own `rootFilter`,
`label` and `rootLabel`, reusing the same form, collection and action set.

```yaml
_type: BusinessView
_name: AssetInServiceBusinessView
entity: AssetRegistry.entities.Asset.Asset
label: Assets in service
rootLabel: Assets in service
rootPluralLabel: Assets in service
rootFilter: Status = 'IN_SERVICE'
```
Then one `BrowseBusinessViewAction` in the application pointing at it.

**Choose between:** a sibling view (fixed slice, own entry), a built-in filter (user
toggles it inside one view), an applied filter (entry opens a view with a built-in filter on).

**Trap:** compare against the stored code of a list of values, not its label.

**Docs:** …/display-components/business-view (built-in filters)
