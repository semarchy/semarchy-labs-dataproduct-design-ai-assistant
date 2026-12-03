import { all } from '../../bridge/workspace.mjs';

export default {
  id: 'SDP-SEMQL-SEM-CONCAT',
  domain: 'experience',
  severity: 'error',
  title: 'SEM_CONCAT in a display card',
  why: 'SEM_CONCAT in a display card expression builds and deploys green, then every query of the entity in the application fails with "500 Unexpected server error".',
  fix: "Concatenate with || and COALESCE, for example COALESCE(FirstName || ' ', '') || LastName.",
  skill: 'sdp-collections',
  productAsk: 'P4',
  check(ws, report) {
    for (const { file, doc } of all(ws, 'DisplayCard')) {
      for (const [k, v] of Object.entries(doc)) {
        if (typeof v === 'string' && /\bSEM_CONCAT\s*\(/i.test(v)) {
          report(file, `$.${k}`, `${k} uses SEM_CONCAT: every query of ${doc.entity?.split('.').pop() ?? 'the entity'} fails with a 500 in the application.`);
        }
      }
    }
  },
};
