# Recipe: dependent pickers

**Evidence:** occasional in reviewed models. Build-validated in `examples/ui` (`LoanStepper`).

**When:** the choices for one reference depend on another value of the record (a branch of the
chosen library) or on the candidate's state (open libraries only).

**Shape:** on the `FormStep`, one `referenceFormFieldConfigs` item per reference field.
`Referenced` is the candidate record, `Record` the record being edited.
```yaml
referenceFormFieldConfigs:
- fdnFormField: LibraryHub.entities.Loan.forms.LoanForm.Loan.Where.FDN_Library
  referencePickerType: AUTO_COMPLETE
  referenceFilter: Referenced.Status = 'OPEN'
  enableUserSort: true
- fdnFormField: LibraryHub.entities.Loan.forms.LoanForm.Loan.Where.FDN_Branch
  referencePickerType: COLLECTION
  referencePickerCollectionView: LibraryHub.entities.Branch.collection_views.BranchPickerCollectionView
  referenceFilter: Referenced.FID_Library = Record.FID_Library AND Referenced.Status = 'OPEN'
  sortExpression: BranchName
  enableUserSort: true
```
Place the driving field (library) before the dependent one (branch) on the form, and back the rule
with a validation (`FID_Branch IS NULL OR Branch.FID_Library = FID_Library`) so loads obey it too.

**Traps:**
- Both aliases are required: a bare attribute fails with "can't access", and `ParentRecord` is
  not available in a reference filter.
- `fdnFormField` is the field's full path through tab, sections and containers, and must name a
  `ReferenceField` (the build says so).
- `FID_<role>` compares keys without navigation; `Referenced.Library.LibraryCode =
  Record.Library.LibraryCode` builds too.

**Docs:** …/display-components/stepper (reference fields), guides/design/start/learn-semql
(reference picker constraints)
