# Recipe: drill path along an operational hierarchy

**Evidence:** nested transitions from the business-view page. Build-validated in
`examples/ui` (`LibraryBusinessView`: library › branches › loans). A field report
showed two levels of one hierarchy as flat siblings under the root.

**When:** the references form a chain A › B › C (site › zone › item) that users walk from
the top (GUIDELINES.md › GL-VIEW-DRILL-PATH). Not for one entity referencing itself
(hierarchy-with-flat-companion).

**Shape:** the second level is a transition of the first one's `businessViewEntity`:
```yaml
transitions:                               # under rootBusinessViewEntity
- _type: BusinessViewTransition
  _name: BranchesPath
  transitionPath: Branches                 # fromRoleName: Library → Branch
  businessViewEntity:
    _type: BusinessViewEntity
    _name: LibraryBranch
    entity: LibraryHub.entities.Branch.Branch
    form: LibraryHub.entities.Branch.forms.BranchForm   # + collection, actionSet, displayCard
    transitions:
    - _type: BusinessViewTransition
      _name: BranchLoansPath
      transitionPath: BranchLoans          # fromRoleName: Branch → Loan
      businessViewEntity: {_type: BusinessViewEntity, _name: LibraryBranchLoan, entity: LibraryHub.entities.Loan.Loan}
```
**Rules:** labels, icons and `visibleInFormTabCondition` as in labelled-drill-down; each
`BusinessViewEntity` `_name` is unique in the view.

**Trap:** a child that also hangs off the root (a loan's library) stays a separate
transition; do not route it through the middle level unless every child has one.

**Docs:** reference/design/objects/BusinessView
