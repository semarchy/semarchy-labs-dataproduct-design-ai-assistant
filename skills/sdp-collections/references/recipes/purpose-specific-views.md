# Recipe: purpose-specific collection views

**Evidence:** common in reviewed models (several views on one entity). Build-validated in
`examples/ui` (`Author*CollectionView`, `Branch*CollectionView`).

**When:** the same entity is listed for different jobs: browsing, stewardship review, picking a
reference in a stepper, a short list embedded in a form.

| View | `default` | Layouts | Columns | Used by |
|---|---|---|---|---|
| `AuthorCollectionView` | `true` | list, table | business attributes | business view |
| `AuthorStewardshipCollectionView` | `false` | table | match metadata | review business view |
| `AuthorPickerCollectionView` | `false` | list, table | one discriminating column | stepper picker |
| `BranchEmbeddedCollectionView` | `false` | table | two columns | form collection |

```yaml
_type: CollectionView
_name: AuthorStewardshipCollectionView
entity: LibraryHub.entities.Author.Author
default: false
displayCard: LibraryHub.entities.Author.display_cards.AuthorDisplayCard
listAllowed: false
gridAllowed: false
tableAllowed: true
tableShowDisplayCard: true
tableColumns:
- _type: TextColumn
  _name: ConfidenceScore
  value: ConfidenceScore
  useCustomLabel: true
  label: Confidence score
  dataType: DECIMAL
  columnAlign: RIGHT
  visibleByDefault: true
# then MastersCount (INTEGER) and SuggestedMergeID (STRING), same shape
```
Wire each view where it serves: `collection` of a business view entity,
`referencePickerCollectionView` of a stepper reference field, `collection` of a form collection.

**Traps:**
- `gridAllowed: true` on a collection view needs a primary image on its display card (build error).
- Match metadata exist on golden records only: keep them in a view used for golden data.
- A binary or working attribute as a column builds green: leave them out of every view.

**Docs:** …/display-components/collection-view, reference/design/objects/CollectionView
