# Child collection step: the full block

Every property the Design CLI requires on a child `CollectionStep` (required list of its
schema, sem-design 2.1.0), with values that build in `examples/ui` (`BookStepper`).
The build names one missing property at a time; copy the whole block instead, then change
only what the journey needs. Used by [nested-authoring](recipes/nested-authoring.md).

```yaml
- _type: CollectionStep
  _name: EditionsStep
  label: Editions
  oneToManyReference: LibraryHub.references.EditionHasBook
  collectionView: LibraryHub.entities.Edition.collection_views.EditionCollectionView
  displayCard: LibraryHub.entities.Edition.display_cards.EditionDisplayCard
  canFinishSubLevel: true
  childDeleteType: HARD_DELETE              # or SOFT_DELETE
  childImportModeOnParentEdit: CREATE_AND_UPDATE   # or CREATE_ONLY, UPDATE_ONLY
  createChildUsingManyToManyPicker: false
  customSortEnabled: false
  userDefinedSortEnabled: true
  defaultDisplayType: TABLE
  displayGridAllowed: false
  displayListAllowed: true
  displayTableAllowed: true
  enabledOnParentCreate: true
  enabledOnParentEdit: true
  enableChildCreationOnParentCreate: true
  enableChildCreationOnParentEdit: true
  enableChildEditOnParentCreate: true
  enableChildEditOnParentEdit: true
  enableChildDeleteOnParentEdit: true
  enableChildCopyOnParentCreate: false
  enableChildCopyOnParentEdit: false
  enableChildImportOnParentCreate: false
  enableChildImportOnParentEdit: false
  enableChildRemoveOnParentCreate: false
  enableChildRemoveOnParentEdit: false
  skipToChildCreationOnParentCreate: false
  skipToChildEditingOnParentEdit: false
  manyToManyCustomSortEnabled: false
  manyToManyUserDefinedSortEnabled: false
  manyToManyDefaultDisplayType: TABLE
  manyToManyDisplayGridAllowed: false
  manyToManyDisplayListAllowed: false
  manyToManyDisplayTableAllowed: false
  formFieldsMode: AUTO
  linear: false
  useCustomCollectionLabel: false
  childSteps:
  - _type: FormStep
    _name: EditionDetails
    label: Edition
    formTab: LibraryHub.entities.Edition.forms.EditionForm.Edition
    canFinishSubLevel: true
    enabledOnParentCreate: true
    enabledOnParentEdit: true
```

The values of `childImportModeOnParentEdit` and `childDeleteType` are on the docs page of the
child collection step (`…/Stepper/child-collection-step`; there is no `…/collection-step`
page). Only `CREATE_AND_UPDATE` and `HARD_DELETE` are build-validated here.

**Docs:** reference/design/objects/Stepper/child-collection-step
