# Recipe: a synthetic dataset generator

**Evidence:** runtime-validated on a SaaS sandbox, October 2026 (one dataset, five
publishers, matching and survivorship scenarios).

**When:** the scenarios are agreed with the user.

**Shape:** one script in the project (for example `data/generate.mjs`), no network, no
credentials, rerun at will:
- a fixed seed, so every run writes the same records and the same ids;
- one function per entity, returning records already in load format (load-request);
- one output file per publisher and dependency level (load-batching), numbered in load order, the storyline
  records (the demo's personas) in files of their own, loaded first (load-lifecycle);
- a comment on each scenario record saying what it proves.

```js
// Rider: R-1001 (REGISTRY) and E-77 (EVENTAPP) must merge: same email, phone in two formats.
riders.push(rider('REGISTRY', 'R-1001', 'Léa', 'Martin', '+33 6 12 34 56 78'));
riders.push(rider('EVENTAPP', 'E-77', 'Lea', 'MARTIN', '06 12 34 56 78'));
```

**Variants:** for every match rule, give the pair it must merge different spellings of the
key: accents, case, phone formats, a one-letter typo, an extra space. Then one near miss that
must stay apart (sdp-matching › test-keys-with-variants).

**Traps:**
- Write every `SourceID`, `PublisherID` and `SourceID_<Role>` as a string, even when the key
  is a LongInteger: a counter gives `String(n)`, never `n` (`SDP-LOAD-ID-STRING`). A key or an
  `FID_` to an Integer or LongInteger key is the opposite: a JSON number (`SDP-LOAD-VALUE`).
- Build emails from ASCII-folded names (`Léa` gives `lea`), or matching on email misses.
- Keep the counts small (tens per entity): every record should serve a scenario.
- Use fictional names and `example.org` addresses only.

**Docs:** guides/design/certification/match-merge/survivorship-rules
