# Recipe: a semantic match rule

**Evidence:** measured on a SaaS sandbox and against the provider directly, September 2026
(reference data product: three semantic rules, six false merges found and fixed).

**When:** records describe one thing in different words, languages or orders, and an exact
or fuzzy key cannot see it. Needs a vector on the entity
([vector-attribute](../../../sdp-entities/references/recipes/vector-attribute.md)).

**Shape:** a cheap equality guard first, then the similarity, null-safe:
```yaml
- _type: SemQLMatchRule
  _name: SemanticName
  condition: Record1.OwnerType = Record2.OwnerType
    AND Record1.NameEmbedding IS NOT NULL AND Record2.NameEmbedding IS NOT NULL
    AND SEM_VECTOR_SIMILARITY(Record1.NameEmbedding, Record2.NameEmbedding) >= 92
  matchScore: 60               # suggest; above the merge threshold only once calibrated
  binningExpressions: [{ expression: OwnerType }]
```

**Calibrate before trusting it:**
1. Embed the real texts of a few pairs that must merge and pairs that must not, with the
   real model, outside the platform (one HTTP call each, no deploy).
2. Set the threshold between the two populations. Measured: intended merges at 84 and 88
   against a rule asking 88, a counter-example at 97.
3. Keep the rule at a suggestion score until the numbers say otherwise.

**Traps:**
- Boilerplate data: filler records that share one placeholder text are 100 % similar and
  merge, together with every guard equal on boilerplate. Vary every text a semantic rule
  reads; a guard belongs in every rule that can reach the merge threshold.
- A null vector satisfies no similarity: while the embeddings are empty, the rule matches
  nothing and the data looks fine. False merges appear the day embeddings work.
- The merge threshold is exclusive: a score equal to it does not merge.

**Docs:** reference/semql/functions (SEM_VECTOR_SIMILARITY, SEM_VECTOR_DIMENSION)
