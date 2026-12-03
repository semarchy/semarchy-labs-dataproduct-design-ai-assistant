import { all } from '../../bridge/workspace.mjs';

// A label such as "suspect only" or "to review" states an intent; it does not stop a merge.
// A group merges on the average of its pair scores (docs: match-rules, "Understanding confidence
// scoring"), so a rule at exactly the threshold merges a record it links to two records matched
// above it: (h + 2t)/3 > t whenever h > t. Every rule at the threshold is reported, whatever its label.
export default {
  id: 'SDP-MATCH-THRESHOLD-EQUAL',
  domain: 'modeling',
  severity: 'warning',
  title: 'Match rule scoring exactly the merge threshold',
  why: 'The merge threshold is exclusive: a pair matched by a rule scoring exactly the threshold never merges on its own. It is no safe suggestion either, whatever its label says: a group merges on the average of its pair scores, so a record it links to two records matched above the threshold merges with them.',
  fix: 'If the rule must merge, score it above the threshold. If it should only suggest, score it well below (SDP-MATCH-GROUP-AVERAGE gives the cluster size that would merge it).',
  skill: 'sdp-matching',
  productAsk: 'P4',
  check(ws, report) {
    for (const { file, doc } of all(ws, 'Entity')) {
      const m = doc.matcher;
      if (!m) continue;
      const thresholds = new Set(Object.entries(m).filter(([k]) => k.startsWith('mergeThreshold') && k !== 'mergeThresholdRemergingPreviouslySplit').map(([, v]) => v));
      const top = Math.max(...(m.matchRules ?? []).map(r => Number(r.matchScore)).filter(Number.isFinite));
      for (const [i, r] of (m.matchRules ?? []).entries()) {
        if (!thresholds.has(r.matchScore)) continue;
        const lifted = top > r.matchScore ? `, yet a record it links to two records matched at ${top} merges with them (average ${Math.round((top + 2 * r.matchScore) / 3 * 10) / 10})` : '';
        report(file, `$.matcher.matchRules[${i}].matchScore`, `Rule ${r._name} scores ${r.matchScore}, exactly the merge threshold: a pair it matches never merges (the threshold is exclusive)${lifted}.`);
      }
    }
  },
};
