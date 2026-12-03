import { designLanguage, guessLanguage, LANGUAGES } from '../../bridge/language.mjs';

// The marker words live in bridge/languages.json, with the other per-language data.
const LABEL_KEYS = new Set(['label', 'pluralLabel', 'description', 'validationLabel', 'title', 'applicationTitle', 'fromRoleLabel', 'fromRolePluralLabel', 'toRoleLabel', 'businessViewLabelOverride', 'tableDisplayCardColumnLabel']);

export default {
  id: 'SDP-LANG-MIXED',
  domain: 'core',
  severity: 'warning',
  title: 'Label in another language than the design language',
  why: 'A data product speaks one language to its users. A mixed-language model builds green, so nothing else catches it. The design language comes from DESIGN.md ("Label language"), else from the language most labels use.',
  fix: 'Translate the label into the design language.',
  skill: 'sdp-design',
  productAsk: 'P4',
  check(ws, report) {
    // A label the platform replaces with its own (useCustomLabel: false) is never shown:
    // SDP-LANG-PLATFORM-LABEL reports those in a product that is not in English.
    const labels = [];
    const visit = (node, file) => {
      if (Array.isArray(node)) return node.forEach(x => visit(x, file));
      if (!node || typeof node !== 'object') return;
      for (const [k, v] of Object.entries(node)) {
        if (typeof v === 'string' && LABEL_KEYS.has(k) && !(node.useCustomLabel === false && /^(label|pluralLabel)$/.test(k))) {
          const lang = guessLanguage(v.trim());
          if (lang) labels.push({ file, key: k, text: v.trim(), lang });
        } else visit(v, file);
      }
    };
    for (const { file, doc } of ws.objects) visit(doc, file);
    let design = designLanguage(ws.projectRoot)?.code;
    if (!design) {
      const count = Object.fromEntries(LANGUAGES.map(l => [l, 0]));
      for (const l of labels) count[l.lang]++;
      const [top, other] = Object.entries(count).sort((a, b) => b[1] - a[1]);
      if (top[1] < 3 || top[1] < 2 * (other?.[1] ?? 0)) return; // no clear design language: stay silent
      design = top[0];
    }
    for (const l of labels.filter(x => x.lang !== design)) {
      report(l.file, `$..${l.key}`, `${l.key} "${l.text.length > 60 ? `${l.text.slice(0, 57)}…` : l.text}" reads as ${l.lang}, the design language is ${design}.`);
    }
  },
};
