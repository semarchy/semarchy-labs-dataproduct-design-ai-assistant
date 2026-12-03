# Recipe: display card with text-only primary text and an avatar

**Evidence:** occasional in reviewed models. Build-validated in `examples/ui`
(`AuthorDisplayCard`, `LibraryDisplayCard`, `BookDisplayCard`).

**When:** records need a readable name built from several attributes and a picture or icon.

**Binary avatar** (the entity stores the image):
```yaml
_type: DisplayCard
_name: AuthorDisplayCard
entity: LibraryHub.entities.Author.Author
default: true
primaryTextExpression: CASE WHEN PenName IS NOT NULL THEN PenName ELSE COALESCE(FirstName || ' ', '') || LastName END
secondaryTextExpression: Nationality
avatarImageValue: Portrait              # Binary attribute
avatarImageValueInterpreter: SEMQL
avatarImageSourceType: CONTENT
avatarImageAlign: MIDDLE_CENTER
avatarImageMode: FIT
primaryImageValueInterpreter: LITERAL
primaryImageFallbackValueInterpreter: LITERAL
```
**Icon by expression** (no binary attribute):
```yaml
avatarImageValue: CASE WHEN Status = 'OPEN' THEN 'images://mdi/bookshelf.svg' ELSE 'images://mdi/lock.svg' END
avatarImageValueInterpreter: SEMQL
avatarImageSourceType: URL
```

**Traps:**
- Every branch of the primary text returns text. Lint `SDP-CARD-TEXT` catches a bare non-text
  attribute; a `CASE` mixing a number and text builds green and is not linted.
- `CONTENT` with a `LITERAL` interpreter builds green but reads the attribute name as data: use `SEMQL`.
- Keep the avatar `CASE` total (`ELSE`): the avatar has no fallback property.
- A collection view with `gridAllowed: true` needs `primaryImageValue` on its card.
- The card's `supportingTextExpression` (third line) has room only in a list: `listItemLines`
  takes 1 to 3, `tableRowLines` 1 to 2 and `gridTileLines` 0 to 2 (Design CLI 2.1.0 schema).

**Docs:** …/display-components/display-card, reference/design/objects/DisplayCard
