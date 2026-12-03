import { all } from '../../bridge/workspace.mjs';
import { topLevelConcats } from '../../bridge/semql-scan.mjs';

// Field report (SaaS sandbox, data app 1.17.0, October 2026): 7 of 7 Markdown fields whose value
// was a chain of top-level || parts answered 500 in the data app; 4 of 4 written as one CASE … END
// rendered; wrapping each failing one in a CASE fixed it. The same expressions evaluate through
// the REST query API. Root cause on the server not confirmed.
export default {
  id: 'SDP-SEMQL-MARKDOWN-CONCAT',
  domain: 'experience',
  severity: 'warning',
  title: 'Markdown field value built as a top-level || chain',
  why: 'The data app loads each Markdown field on its own request; in a field report, every value made of top-level || parts failed there with a 500 (blank or flickering field) while build, lint and the REST API accepted it, and every value written as one CASE … END rendered.',
  fix: "Wrap the whole value in one expression: CASE WHEN <key> IS NOT NULL THEN <the || chain> ELSE '' END (sdp-forms › markdown-summary).",
  skill: 'sdp-forms',
  productAsk: 'P4',
  check(ws, report) {
    for (const { file, doc } of all(ws, 'Form')) {
      (function walk(o, where) {
        if (Array.isArray(o)) return o.forEach((x, i) => walk(x, `${where}[${i}]`));
        if (!o || typeof o !== 'object') return;
        if (o._type === 'MarkdownField' && typeof o.value === 'string') {
          const n = topLevelConcats(o.value);
          if (n) report(file, `${where}.value`, `Markdown field ${o._name} is ${n + 1} top-level parts joined by ||: in a field report such values failed with a 500 in the data app.`);
        }
        for (const [k, v] of Object.entries(o)) if (v && typeof v === 'object') walk(v, `${where}.${k}`);
      })(doc, '$');
    }
  },
};
