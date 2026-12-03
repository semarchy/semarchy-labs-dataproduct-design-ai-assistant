# Recipe: nested authoring of owned children

**Evidence:** occasional in reviewed models. Build-validated in `examples/ui`
(`BookStepper`, `LibraryStepper`).

**When:** users create a record and its owned children (a book, its editions) in one journey.

**Shape:** root `CollectionStep` → `FormStep`s for the record → child `CollectionStep` bound by
`oneToManyReference` → `FormStep` for each child. The child collection step is a sibling of the
parent's form steps; a `FormStep` has no `childSteps`.
```yaml
rootStep:
  _type: CollectionStep
  _name: Books
  collectionView: LibraryHub.entities.Book.collection_views.BookCollectionView
  # label, display and sort flags, formFieldsMode, linear, childDeleteType
  childSteps:
  - _type: FormStep
    _name: BookMain
    formTab: LibraryHub.entities.Book.forms.BookForm.Book
  - _type: CollectionStep
    _name: EditionsStep
    label: Editions
    oneToManyReference: LibraryHub.references.EditionHasBook
    collectionView: LibraryHub.entities.Edition.collection_views.EditionCollectionView
    displayCard: LibraryHub.entities.Edition.display_cards.EditionDisplayCard
    enableChildCreationOnParentCreate: true
    enableChildRemoveOnParentCreate: false
    # + the other required enableChild*, skipTo*, manyToMany* flags
    childSteps:
    - _type: FormStep
      _name: EditionDetails
      formTab: LibraryHub.entities.Edition.forms.EditionForm.Edition
```

**Decide:** a child step for each `CASCADE` reference whose parent is the step's entity; a lookup
reference (`RESTRICT`) is a picker on the form, never a child step.

**Traps:**
- The build does not check ownership: a child step over a `RESTRICT` reference builds green.
- Without `oneToManyReference` the child's form step has no entity ("No entity could be linked").
- A child collection step requires about thirty properties; the build names one missing
  at a time. Copy the full block: [child-step-block](../child-step-block.md).

**Docs:** …/display-components/stepper, reference/design/objects/Stepper
