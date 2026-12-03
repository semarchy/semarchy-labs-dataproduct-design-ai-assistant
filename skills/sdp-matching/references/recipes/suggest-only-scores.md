# Recipe: scores for rules that should only suggest

**Evidence:** docs match-rules, "Understanding confidence scoring". Runtime, with
`useMultiIterationGrouping: true`: a record linked by a rule scored 70 to a cluster of four
records matched at 100 merged at a threshold of 85; scored 10, it stayed apart
(`SDP-MATCH-GROUP-AVERAGE`).

**When:** a match rule should propose pairs to stewards, not merge them.

**How a group is scored:** its confidence score is the average of every pair score in it:
the direct pairs, plus a transitive score for the other pairs when `useTransitiveMatchScore`
is true (direct scoring counts them as 0). A record that a rule scored `s` links to `k`
records already matched at the top score `h` gives

    average = (h·(k−1) + 2s) / (k+1)

It grows with `k`. With h = 100, s = 70 and a threshold of 85: k = 3 gives 85 (exclusive,
no merge), k = 4 gives 88 and merges. A person known from four sources and a relative linked
to each of them by a shared address and phone become one golden record.

**Decide:**
- No score below the threshold is safe for every cluster size. Score suggest-only rules
  low, and write next to each rule in `DESIGN.md` the largest cluster that stays apart.
- The highest score that keeps clusters of up to `n` records apart is
  ⌊((n+1)·t − (n−1)·h) / 2⌋: with h = 100 and t = 85, 47 for 6 records, 40 for 7, 10 for 11.
- Load the largest cluster of the storyline first and count the golden records (sdp-demo-data).
- A label such as "suspect only" changes nothing: lint reports the rule all the same.

**Docs:** guides/design/certification/match-merge/match-rules,
guides/design/certification/match-merge/automate-merging
