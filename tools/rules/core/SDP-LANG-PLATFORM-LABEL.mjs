import { all } from '../../bridge/workspace.mjs';
import { designLanguage } from '../../bridge/language.mjs';

// The data product profile has no language property: the design language comes from DESIGN.md
// at the project root. Without it (or in English) the rule stays silent.
export default {
  id: 'SDP-LANG-PLATFORM-LABEL',
  domain: 'core',
  severity: 'warning',
  title: 'Action shows the platform label, in the viewer\'s language',
  why: 'With useCustomLabel: false an action shows the platform\'s own label, in the language of the viewer\'s browser, not in the design language: a French data product shows "Mass Update" to an English-speaking browser, next to French screens. SDP-LANG-MIXED skips these labels, and the build stays green.',
  fix: 'Set useCustomLabel: true and a label in the design language (scaffold writes them).',
  skill: 'sdp-applications',
  productAsk: 'P4, and a design-language property on the data product profile',
  check(ws, report) {
    const lang = designLanguage(ws.projectRoot);
    if (!lang?.code || lang.code === 'en') return;
    for (const { file, doc } of all(ws, 'ActionSet')) {
      for (const [i, a] of (doc.actions ?? []).entries()) {
        if (a?.useCustomLabel !== false) continue;
        report(file, `$.actions[${i}].useCustomLabel`, `Action ${a._name} keeps the platform label (useCustomLabel: false): viewers see it in their browser's language, the design language is ${lang.declared}.`);
      }
    }
  },
};
