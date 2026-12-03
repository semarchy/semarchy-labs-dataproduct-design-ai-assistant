# Recipe: embedded collection with a focused view

**Evidence:** occasional in reviewed models. Build-validated in `examples/ui`
(`LibraryForm` › `OpenBranches`).

**When:** a record screen needs a short, filtered list of related records beside its own fields.

```yaml
- _type: FormCollection
  _name: OpenBranches
  label: Open branches
  pluralLabel: Open branches
  useCustomLabel: true
  targetEntity: LibraryHub.entities.Branch.Branch
  transitionPath: Branches            # fromRoleName of the Branch → Library reference
  collection: LibraryHub.entities.Branch.collection_views.BranchEmbeddedCollectionView
  actionSet: LibraryHub.entities.Branch.action_sets.BranchActionSet
  filter: Status = 'OPEN'
  sortExpression: BranchName
  tableAllowed: true
  listAllowed: false
  gridAllowed: false
  displayRecordCount: ALWAYS
  enableUserDefinedSort: true
  limit: 25
  formCollectionBuiltInFilters:
  - _type: FormCollectionBuiltInFilter
    _name: WithoutCoordinates
    label: Without coordinates
    semQlCondition: Latitude IS NULL OR Longitude IS NULL
    visible: true
```
Give it its own collection view with two or three columns (sdp-collections ›
purpose-specific-views), and put it in its own section.

**Traps:**
- `filter`, `sortExpression` and built-in filters resolve on the entity that `transitionPath`
  reaches, and the build checks them there; a wrong path fails on every attribute name.
- Never show the same children twice: a form collection or a business view transition, not both.
- `targetEntity` is optional for the build; set it anyway so readers see the target.

**Docs:** …/display-components/form, reference/design/objects/Form
