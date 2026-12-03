import { all } from '../../bridge/workspace.mjs';
import { guideline } from '../../guidelines.mjs';

// House style (GL-FORM-EMBEDDED-MAX), silent when the project's guidelines drop it.
export default {
  id: 'SDP-FORM-EMBEDDED-MAX',
  domain: 'experience',
  severity: 'info',
  title: 'More embedded collections in a form tab than the guidelines allow',
  why: 'Every embedded collection is a table to scan; read-mostly context of child records reads better as a Markdown summary (GUIDELINES.md › GL-FORM-EMBEDDED-MAX and GL-FORM-SUMMARY-FIRST, field report).',
  fix: 'Keep a collection where users open, edit or create the children; replace the others with a Markdown summary (sdp-forms › markdown-summary), or move them to a business view tab.',
  skill: 'sdp-forms',
  productAsk: 'none (house style, GUIDELINES.md)',
  guideline: 'GL-FORM-EMBEDDED-MAX',
  check(ws, report) {
    const max = guideline(ws.projectRoot, 'GL-FORM-EMBEDDED-MAX')?.params.max;
    if (!Number.isFinite(max)) return;
    for (const { file, doc } of all(ws, 'Form')) {
      (doc.formTabs ?? []).forEach((tab, i) => {
        let n = 0;
        (function count(o) {
          if (Array.isArray(o)) return o.forEach(count);
          if (!o || typeof o !== 'object') return;
          if (o._type === 'FormCollection') n++;
          for (const v of Object.values(o)) if (v && typeof v === 'object') count(v);
        })(tab);
        if (n > max) report(file, `$.formTabs[${i}]`, `Tab ${tab.label ?? tab._name} of ${doc._name} embeds ${n} collections, over the ${max} of the guidelines.`);
      });
    }
  },
};
