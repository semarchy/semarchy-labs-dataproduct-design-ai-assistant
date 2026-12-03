import { all } from '../../bridge/workspace.mjs';

// Field report (SaaS sandbox, October 2026): the data app sends each Markdown field's expression,
// URL-encoded, in the query string of a GET; a 44,000-character expression (55,000 encoded) was
// refused, the server accepting URLs of about 14,000 characters. The limit is not documented.
const MAX_ENCODED = 8000;

export default {
  id: 'SDP-SEMQL-MARKDOWN-SIZE',
  domain: 'experience',
  severity: 'warning',
  title: 'Markdown field expression too long for the data app',
  why: `The data app sends a Markdown field's expression in the URL of a GET request; in a field report, one far over the server's URL limit made the field unusable. Over ${MAX_ENCODED} URL-encoded characters leaves little margin.`,
  fix: 'Aggregate with one LOOKUP STRING_AGG instead of one branch per row, reuse short inline styles, or split the card into several fields (sdp-forms › markdown-summary).',
  skill: 'sdp-forms',
  productAsk: 'P4',
  check(ws, report) {
    for (const { file, doc } of all(ws, 'Form')) {
      (function walk(o, where) {
        if (Array.isArray(o)) return o.forEach((x, i) => walk(x, `${where}[${i}]`));
        if (!o || typeof o !== 'object') return;
        if (o._type === 'MarkdownField' && typeof o.value === 'string') {
          const n = encodeURIComponent(o.value).length;
          if (n > MAX_ENCODED) report(file, `${where}.value`, `Markdown field ${o._name} is ${n} characters once URL-encoded (over ${MAX_ENCODED}): the data app sends it in a URL, and a longer one was refused in a field report.`);
        }
        for (const [k, v] of Object.entries(o)) if (v && typeof v === 'object') walk(v, `${where}.${k}`);
      })(doc, '$');
    }
  },
};
