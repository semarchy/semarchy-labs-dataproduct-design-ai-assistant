import { all } from '../../bridge/workspace.mjs';

export default {
  id: 'SDP-FORM-MARKDOWN-HEIGHT',
  domain: 'experience',
  severity: 'info',
  title: 'Markdown field without a content height',
  why: 'Without componentProperties.contentHeight a Markdown field gets a default height: long content scrolls inside it and a one-line summary leaves empty space (field report). contentHeight takes pixels, as a literal or a SemQL expression (Markdown field page).',
  fix: 'Set componentProperties.contentHeight, with contentHeightValueInterpreter SEMQL for content that grows with rows, e.g. 50 + 34 * (LOOKUP COUNT … END) (sdp-forms › markdown-summary).',
  skill: 'sdp-forms',
  productAsk: 'P4',
  check(ws, report) {
    for (const { file, doc } of all(ws, 'Form')) {
      (function walk(o, where) {
        if (Array.isArray(o)) return o.forEach((x, i) => walk(x, `${where}[${i}]`));
        if (!o || typeof o !== 'object') return;
        if (o._type === 'MarkdownField' && o.componentProperties?.contentHeight === undefined) {
          report(file, where, `Markdown field ${o._name} has no componentProperties.contentHeight: it gets the default height.`);
        }
        for (const [k, v] of Object.entries(o)) if (v && typeof v === 'object') walk(v, `${where}.${k}`);
      })(doc, '$');
    }
  },
};
