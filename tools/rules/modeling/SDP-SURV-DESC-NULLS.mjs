import { all, splitTopLevel } from '../../bridge/workspace.mjs';

export default {
  id: 'SDP-SURV-DESC-NULLS',
  domain: 'modeling',
  severity: 'error',
  title: 'CUSTOM_RANKING in DESC order without NULL handling',
  why: 'A descending order ranks NULL first, so the record without a value wins the survivorship.',
  fix: 'Write "<term> DESC NULLS LAST" or wrap the value in COALESCE.',
  skill: 'sdp-matching',
  productAsk: 'P4',
  check(ws, report) {
    for (const type of ['StandardSurvivorshipRule', 'IDSurvivorshipRule']) {
      for (const { file, doc } of all(ws, type)) {
        if (doc.consolidationStrategy !== 'CUSTOM_RANKING' || !doc.consolidationOrderByExpression) continue;
        for (const term of splitTopLevel(String(doc.consolidationOrderByExpression))) {
          if (/\bDESC\b/i.test(term) && !/NULLS\s+LAST/i.test(term) && !/COALESCE\s*\(/i.test(term) && !/^CASE\b/i.test(term)) {
            report(file, '$.consolidationOrderByExpression', `Rule ${doc._name} ranks "${term}": NULL ranks first, so a record without a value wins.`,
              { fix: `Write "${term} NULLS LAST" or wrap the value in COALESCE.` });
          }
        }
      }
    }
  },
};
