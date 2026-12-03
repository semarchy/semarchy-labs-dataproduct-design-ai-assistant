# Recipe: test match keys with variants before loading

**Evidence:** a phone key that only removed non-digits split one person into two golden
records (`+33…` against `0…`), runtime-validated on a SaaS sandbox, October 2026. The key below
is build-validated in `examples/certification` (`Clinic.PhoneNorm`, rule `SamePhone`).

**When:** before the first load, for every match rule; again after changing a key.

**Keys:**
```yaml
# NormalizeClinicName (PRE_CONSO)
- attributeName: PhoneNorm
  expression: RIGHT(REGEXP_REPLACE(Phone, '[^0-9]', '', 'g'), 9)
```
- Phone: keep the last digits after removing every non-digit, so the international form
  (`+33 6 12 34 56 78`) and the national one (`06 12 34 56 78`) meet. The national number
  length varies by country: pick the digit count from the data.
- Email: `LOWER(BTRIM(Email))`.
- Names: transliterate, remove accents, upper-case
  (sdp-enrichers › transliterate-before-folding).

**Test:** list one pair of variant values per rule, and the key each one must produce:

| Rule | Value A | Value B | Same key? |
|---|---|---|---|
| SamePhone | `+33 6 12 34 56 78` | `06.12.34.56.78` | yes |
| SameAreaSimilarName | `Clinique Sainte-Élise` | `clinique sainte elise.` | yes |

Put both values in the demo dataset (sdp-demo-data › dataset-generator), and one near miss
that must stay apart.

**Traps:**
- A key that is equal for unrelated records (a switchboard number, `000…`) merges them:
  guard the rule with a second condition, as `SamePhone` does with the name.
- Binning on a key that is often `NULL` puts those records in one huge bin.

**Docs:** guides/design/certification/match-merge/match-rules,
reference/design/semql/semql-functions
