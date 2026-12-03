# Recipe: load the storyline before the full dataset

**Evidence:** field reports, October 2026 (not replayed): one run loaded the full dataset
five times before its storyline held.

**When:** the first load of a demo dataset, and after any change to matching rules.

**Shape:** load the storyline records (the demo's personas) first, in the load-lifecycle
order, and check the key moments with the user: merges, surviving values, records in error,
who is in or out of an audience (verify-loaded-data). Only then load the full set.

**Governance story:** when DESIGN.md has error views or a steward persona, propose a few
deliberate rejects (one per blocking validation, labelled in the generator) in their own
payload, loaded after the clean ones; verify-loaded-data then expects those counts in error,
not zero. A dataset that loads clean leaves the stewardship screens empty (field report).

**Traps:**
- A deliberate reject on a parent takes its children down too (load-batching): put the
  rejects on records without children.
- A matcher change on loaded data needs a fresh data location: records already merged stay
  merged.
- A rule meant only to suggest can still merge a large group (sdp-matching ›
  suggest-only-scores): the storyline's largest family or household shows it first.

**Docs:** reference/api/dm/data/manage-load
