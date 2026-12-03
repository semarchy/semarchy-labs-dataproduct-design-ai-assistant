# Recipe: a vector attribute for semantic matching

**Evidence:** runtime-validated on a SaaS sandbox, 14 Oct 2026, sem-design 2.1.0: the evals
fixture `vectors` deployed (payload 1.2.0), its app opened, and refused with the Entities
entry. Database limits measured in September 2026.

**When:** a matcher should compare meaning (names, descriptions, addresses) rather than
spelling. Vectors exist on SaaS only, from sem-design 2.1.

**Shape** (on the entity, never in a complex type):
```yaml
- _type: EntityAttribute
  _name: NameEmbedding
  dataType: Vector
  dimensions: 768            # the model's output size; replaces length
  vectorDataType: FLOAT32
  vectorStorageType: DENSE
  searchable: false
  goldenAttribute: false     # the matcher reads masters; saves golden storage
```
Beside it, three plain attributes the embedding enricher fills: the **stored source text**
(String, so a match can be explained), the **model** (String) and the **dimensions**
(Integer): [embedding-enricher](../../../sdp-enrichers/references/recipes/embedding-enricher.md).
Add a validation `NameEmbedding IS NULL OR SEM_VECTOR_DIMENSION(NameEmbedding) = 768`.

**Build:** `sdp-bridge build` adds `--enable-ai-preview` when the CLI has it (2.1). Deploy
with the same flag. Never `--force`: it skips the vector checks and still says success.

**Traps** (lint):
- PostgreSQL stores FLOAT32 up to 2000 dimensions (SDP-VEC-DB-LIMIT).
- A vector no enricher writes stays null forever (SDP-VEC-UNWRITTEN).
- Never on a screen, in a search, a filter or a display card (SDP-VEC-SCREEN); filter on
  the model attribute instead (`NameEmbModel IS NULL` = no embedding ran).
- The Entities administration entry refuses the whole app (SDP-VEC-ENTITIES-BROWSER).

**Docs:** reference/design/objects/Entity
