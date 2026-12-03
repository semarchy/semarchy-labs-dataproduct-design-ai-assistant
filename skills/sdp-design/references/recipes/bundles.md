# Recipe: write a concern group as one bundle

**Evidence:** an unattended run wrote 72 SEML files one tool call at a time; `apply` is
covered by the plugin's evals (placement, all-or-nothing, re-run unchanged, build).

**When:** two or more objects to create or rewrite, which is most steps of a new product.

**Shape:** SEML documents separated by `---`, in a file outside `src/` (for example
`.sdp/bundles/02-matching.yaml`). Each document is a complete object, exactly as the file.
```yaml
# entities and their lists of values
_package: Rentora.list_of_values
_type: LOVType
_name: ContractStatus
label: Contract status
length: 12
lovValues:
- {code: DRAFT, label: Draft}
- {code: ACTIVE, label: Active}
---
_package: Rentora.entities.Branch.display_cards
_type: DisplayCard
_name: BranchCard
# …
```
```bash
node <plugin>/tools/sdp-bridge.mjs apply .sdp/bundles/02-matching.yaml --data-product-folder src/Rentora --check
```
The path comes from the keys: `src/Rentora/entities/Branch/display_cards/BranchCard.DisplayCard.seml`.

Plain `apply` lints the files it wrote; `--check` also builds the whole data product: once per
group alone, at each rendezvous in a parallel wave ([orchestration](orchestration.md)).

**Change existing objects:** `--merge` takes patches with only the changes
([patches](patches.md)).

**Groups that work:** the `sdp-design` groups (model, quality, screens, apps, look), one bundle
each; screens start from `scaffold`.

**Traps:**
- The first `_package` segment must be the data product folder name.
- One bad document and nothing is written: fix it and apply again.
- Without `--merge`, applying again overwrites changed files and reports unchanged ones;
  `--no-overwrite` refuses, `--dry-run` only lists the paths. `_delete`, `_before`, `_after`
  and `_rename` work only with `--merge`.
- A merged file keeps only its opening comment block.
- `--merge` WARNING "item(s) disappear": a list lost items; restore them or `_delete` them.
- Never put the bundle under `src/`: the build would read it.
