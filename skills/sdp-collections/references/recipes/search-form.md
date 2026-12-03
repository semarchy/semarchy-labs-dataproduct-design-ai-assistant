# Recipe: search form with optional parameters and pickers

**Evidence:** common in reviewed models (drop-downs rare). Build-validated in `examples/ui`
(`BookSearchForm`).

**When:** users search by several criteria, each optional.

```yaml
_type: SearchForm
_name: BookSearchForm
entity: LibraryHub.entities.Book.Book
label: Find books
semQlCondition: >-
  (:TITLE IS NULL OR UPPER(Title) LIKE '%' || UPPER(:TITLE) || '%')
  AND (:AUTHOR_ID IS NULL OR FID_Author = :AUTHOR_ID)
  AND (:GENRE IS NULL OR Genre = :GENRE)
  AND (:AVAILABLE_ONLY IS NULL OR :AVAILABLE_ONLY = '0'
       OR ANY Editions HAVE (EditionStatus = 'AVAILABLE'))
searchParameters:
- {_type: SearchParameter, _name: TitleText, bindVariableName: TITLE,
   dataType: String, length: 200, displayType: TEXT_FIELD}
- _type: SearchParameter
  _name: AuthorPick
  bindVariableName: AUTHOR_ID
  dataType: LongInteger
  precision: 18
  displayType: VALUE_PICKER
  lookupEntity: LibraryHub.entities.Author.Author
  boundSelectExpression: AuthorID
  primaryTextExpression: COALESCE(PenName, FirstName || ' ' || LastName)
- {_type: SearchParameter, _name: GenreDrop, bindVariableName: GENRE,
   dataType: LibraryHub.list_of_values.Genre, displayType: DROP_DOWN, lovDisplayMode: LABEL}
- {_type: SearchParameter, _name: AvailableOnly, bindVariableName: AVAILABLE_ONLY,
   dataType: Boolean, displayType: CHECKBOX}
```
Add a `label` to each parameter. Activate the form in the business view entity with a
`BusinessEntitySearchTypeConfig` (`searchType: CUSTOM_FORM`, `customForm: <its FQN>`).

**Traps:**
- Wrap each criterion in `(:P IS NULL OR …)`; a checkbox is NULL until touched, so test `'0'` too.
- The build rejects an unknown `:VARIABLE`, but accepts a parameter the condition never uses and a
  bound value whose type differs from `dataType`.
- `VALUE_PICKER` needs `lookupEntity`; its expressions resolve on that entity.
- Values can show in URLs: never bind sensitive attributes.

**Docs:** …/display-components/search-form, guides/design/start/learn-semql
