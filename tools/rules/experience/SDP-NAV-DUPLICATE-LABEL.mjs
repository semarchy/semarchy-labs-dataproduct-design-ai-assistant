import { all } from '../../bridge/workspace.mjs';
import { guideline } from '../../guidelines.mjs';

// House style (GL-NAV-UNIQUE-LABELS), silent when the project's guidelines drop it.
export default {
  id: 'SDP-NAV-DUPLICATE-LABEL',
  domain: 'experience',
  severity: 'info',
  title: 'Same label twice in one navigation folder',
  why: 'An entry copied once per role (an entry takes one requiredRole, app-folder page) shows twice to a user who holds both roles (GUIDELINES.md › GL-NAV-UNIQUE-LABELS, field report).',
  fix: 'Keep one entry: give it a role every persona that needs it holds, or no role (GL-NAV-SHARED-ENTRIES).',
  skill: 'sdp-applications',
  productAsk: 'none (house style, GUIDELINES.md)',
  guideline: 'GL-NAV-UNIQUE-LABELS',
  check(ws, report) {
    if (!guideline(ws.projectRoot, 'GL-NAV-UNIQUE-LABELS')) return;
    const key = l => String(l ?? '').trim().toLowerCase();
    for (const { file, doc } of all(ws, 'Application')) {
      (function folder(f, where) {
        if (!f || typeof f !== 'object') return;
        const seen = new Map();
        (f.appActions ?? []).forEach((a, i) => {
          const k = key(a.label);
          if (k && seen.has(k)) report(file, `${where}.appActions[${i}]`, `Folder ${f.label ?? f._name} holds "${a.label}" twice (${seen.get(k)} and ${a._name}).`);
          else if (k) seen.set(k, a._name);
          if (a._type === 'FolderAction') folder(a, `${where}.appActions[${i}]`);
        });
      })(doc.rootFolder, '$.rootFolder');
    }
  },
};
