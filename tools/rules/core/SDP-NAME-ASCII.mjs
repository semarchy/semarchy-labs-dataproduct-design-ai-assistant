import { walkObj } from '../../bridge/workspace.mjs';

// Properties that become SQL identifiers, REST payload keys or SemQL names.
const TECH_KEYS = new Set(['_name', '_package', 'physicalName', 'physicalTableName', 'physicalColName', 'toRolePhysicalName', 'fromRoleName', 'toRoleName', 'roleName', 'code', 'attributeName', 'transitionPath']);

export default {
  id: 'SDP-NAME-ASCII',
  domain: 'core',
  severity: 'error',
  title: 'Technical name with a non-ASCII character',
  why: 'Technical names become SQL identifiers, REST payload keys and SemQL names: an accented letter breaks them on some databases and clients. Labels may use any language.',
  fix: 'Use ASCII letters, digits and underscores in the name; keep the accented text in the label.',
  skill: 'sdp-entities',
  productAsk: 'P4',
  check(ws, report) {
    for (const { file, doc } of ws.objects) {
      walkObj(doc, (k, v) => {
        if (TECH_KEYS.has(k) && typeof v === 'string' && /[^\x00-\x7F]/.test(v)) report(file, `$..${k}`, `${k} "${v}" has a non-ASCII character.`);
      });
    }
  },
};
