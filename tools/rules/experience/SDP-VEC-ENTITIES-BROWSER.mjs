import { all } from '../../bridge/workspace.mjs';
import { vectorAttributes } from '../vectors.mjs';

export default {
  id: 'SDP-VEC-ENTITIES-BROWSER',
  domain: 'experience',
  severity: 'error',
  title: 'Entities administration entry in an application of a data product with vectors',
  why: 'The "Entities" entry (BrowseEntitiesFolderAction) shows every attribute of every entity, vectors included, so the platform refuses the whole application at load ("VECTOR type should not reach UI layer"; the app shows a 500): build, deploy and data location all green. Reproduced on a SaaS sandbox, 14 Oct 2026.',
  fix: 'Remove the BrowseEntitiesFolderAction from the application; it is an administration convenience.',
  skill: 'sdp-applications',
  productAsk: 'P4',
  check(ws, report) {
    const v = vectorAttributes(ws);
    if (!v.length) return;
    for (const { file, doc } of all(ws, 'Application')) {
      (function visit(o, where) {
        if (Array.isArray(o)) return o.forEach((x, i) => visit(x, `${where}[${i}]`));
        if (!o || typeof o !== 'object') return;
        if (o._type === 'BrowseEntitiesFolderAction') report(file, where, `Application ${doc._name} has the Entities entry ${o._name ?? ''}, and ${v[0].entity._name}.${v[0].attr._name} is a vector: the platform refuses the whole application.`);
        for (const [k, x] of Object.entries(o)) visit(x, `${where}.${k}`);
      })(doc, '$');
    }
  },
};
