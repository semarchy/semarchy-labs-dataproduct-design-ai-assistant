import { all } from '../../bridge/workspace.mjs';

// Household-sized clusters (a family, a small branch network): the sizes a warning covers.
const MAX_CLUSTER = 6;

// The confidence score of a match group is the average of every pair score in the group
// (docs: match-rules, "Understanding confidence scoring"). A record that a rule scored s links
// to k records already matched at the top score h adds k pairs at s to the k(k-1)/2 pairs at h:
// average = (h·(k−1) + 2s)/(k+1). It grows with k, so every score below a threshold that h
// passes is eventually merged. Returns the smallest k for which the average is strictly above t.
export function flipSize(h, s, t, max = MAX_CLUSTER) {
  for (let k = 1; k <= max; k++) if (h * (k - 1) + 2 * s > t * (k + 1)) return k;
  return null;
}

export const groupAverage = (h, s, k) => (h * (k - 1) + 2 * s) / (k + 1);

export default {
  id: 'SDP-MATCH-GROUP-AVERAGE',
  domain: 'modeling',
  severity: 'warning',
  title: 'Match rule below the merge threshold that a small cluster lifts above it',
  why: 'A match group merges on the average of its pair scores, not on the weakest pair. A rule scored below the merge threshold still merges a record it links to a few records already matched at the top score: four records matched at 100 plus one linked to each at 70 average 88, above a threshold of 85.',
  fix: 'Score a rule meant to suggest low enough that no cluster of the data merges through it (the message gives the highest such score for up to six records), or above the threshold if it must merge. Then load the largest cluster of the demo storyline and count the golden records.',
  skill: 'sdp-matching',
  productAsk: 'A suggest-only flag on a match rule; and confirmation of how multi-iteration grouping scores a record linked only by a rule below the threshold.',
  check(ws, report) {
    for (const { file, doc } of all(ws, 'Entity')) {
      const m = doc.matcher;
      const rules = Array.isArray(m?.matchRules) ? m.matchRules : [];
      const scores = rules.map(r => Number(r.matchScore)).filter(Number.isFinite);
      if (!scores.length) continue;
      const h = Math.max(...scores);
      const thresholds = Object.entries(m).filter(([k, v]) => k.startsWith('mergeThreshold') && Number.isFinite(Number(v)));
      for (const [i, r] of rules.entries()) {
        const s = Number(r.matchScore);
        if (!Number.isFinite(s)) continue;
        let worst = null;
        for (const [prop, value] of thresholds) {
          const t = Number(value);
          if (!(s < t)) continue;
          const k = flipSize(h, s, t);
          if (k && (!worst || k < worst.k)) worst = { k, t, prop };
        }
        if (!worst) continue;
        const { k, t, prop } = worst;
        const avg = Math.round(groupAverage(h, s, k) * 10) / 10;
        const safe = Math.floor((t * (MAX_CLUSTER + 1) - h * (MAX_CLUSTER - 1)) / 2);
        const advice = safe >= 1 ? `a score of at most ${safe} keeps clusters of up to ${MAX_CLUSTER} records apart` : `no score keeps a cluster of ${MAX_CLUSTER} records apart at this threshold`;
        report(file, `$.matcher.matchRules[${i}].matchScore`,
          `Rule ${r._name} scores ${s}, below ${prop} ${t}, yet a record it links to ${k} record${k > 1 ? 's' : ''} matched at ${h} gives the group an average of ${avg}: they merge (${advice}).`);
      }
    }
  },
};
