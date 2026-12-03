import { walkPath } from '../../bridge/workspace.mjs';
import { lookups } from '../../bridge/semql-scan.mjs';

// Field report (SaaS sandbox, October 2026), isolated with minimal variants on a basic entity:
// LOOKUP STRING_AGG <role>.<attribute> … FROM <children> answered 500 with LIMIT (with or without
// ORDER BY) and worked without it; with LIMIT and no reference path it worked; FIRST over the same
// path worked. A WHERE through a reference did the same. The semql page allows LIMIT in a lookup.
export default {
  id: 'SDP-SEMQL-STRING-AGG-LIMIT',
  domain: 'experience',
  severity: 'warning',
  title: 'STRING_AGG lookup with LIMIT through a reference',
  why: 'In a field report, a STRING_AGG lookup with LIMIT whose value or WHERE clause goes through a reference (Brand.BrandName) built green and failed at runtime with "500 Unexpected Error", taking the whole form down; the same lookup without LIMIT worked.',
  fix: 'Drop LIMIT and narrow the rows with WHERE, or aggregate a value of the child entity itself (an enricher can copy the referenced value onto it) (sdp-semql).',
  skill: 'sdp-semql',
  productAsk: 'P4',
  check(ws, report) {
    for (const { file, doc } of ws.objects) {
      walkPath(doc, '$', (where, v) => {
        if (typeof v !== 'string' || !/\bLOOKUP\b/i.test(v)) return;
        for (const l of lookups(v)) {
          if (/STRING_AGG$/.test(l.type) && l.hasLimit && l.path) {
            report(file, where, `${l.type} lookup with LIMIT through ${l.path}: in a field report this failed at runtime with a 500.`);
          }
        }
      });
    }
  },
};
