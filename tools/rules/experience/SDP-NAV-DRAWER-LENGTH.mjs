import { all } from '../../bridge/workspace.mjs';
import { guideline } from '../../guidelines.mjs';

// House style (GL-NAV-DRAWER-SHORT), silent when the project's guidelines drop it.
export default {
  id: 'SDP-NAV-DRAWER-LENGTH',
  domain: 'experience',
  severity: 'info',
  title: 'Navigation drawer longer than the guidelines allow',
  why: 'A drawer that scrolls hides entries and reads as a list rather than a map of the data product (GUIDELINES.md › GL-NAV-DRAWER-SHORT, field report). The drawer lists the entries of each first-level folder it links and the actions of each navigation group; deeper items show as tiles only (app-actions-folders guide).',
  fix: 'Move the entries of a busy domain into a sub-folder: opening it shows its views as tiles on a browse page.',
  skill: 'sdp-applications',
  productAsk: 'none (house style, GUIDELINES.md)',
  guideline: 'GL-NAV-DRAWER-SHORT',
  check(ws, report) {
    const g = guideline(ws.projectRoot, 'GL-NAV-DRAWER-SHORT');
    const max = g?.params.max;
    if (!Number.isFinite(max)) return;
    for (const { file, doc } of all(ws, 'Application')) {
      const folders = new Map();
      (function index(f, prefix) {
        if (!f || typeof f !== 'object') return;
        const fqn = `${prefix}.${f._name}`;
        folders.set(fqn, f);
        for (const a of f.appActions ?? []) if (a._type === 'FolderAction') index(a, fqn);
      })(doc.rootFolder, `${doc._package}.${doc._name}`);
      let n = 0;
      for (const item of doc.navDrawer ?? []) {
        if (item._type === 'FolderNavGroup') n += (folders.get(item.linkedFolder)?.appActions ?? []).length;
        else if (Array.isArray(item.actions)) n += item.actions.length;
      }
      if (n > max) report(file, '$.navDrawer', `The drawer of ${doc._name} lists ${n} entries, over the ${max} of the guidelines: it scrolls.`);
    }
  },
};
