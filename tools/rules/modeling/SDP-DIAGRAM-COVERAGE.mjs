import { all } from '../../bridge/workspace.mjs';

export default {
  id: 'SDP-DIAGRAM-COVERAGE',
  domain: 'modeling',
  severity: 'warning',
  title: 'Reference or entity missing from every diagram',
  why: 'A diagram builds green while it omits a reference or an entity, so the picture of the model is silently incomplete. Coverage counts all diagrams together.',
  fix: 'Add a referenceLinks item or an EntityShape.',
  skill: 'sdp-references',
  productAsk: 'P4',
  check(ws, report) {
    const diagrams = all(ws, 'ModelDiagram');
    if (!diagrams.length) return;
    const linked = new Set(diagrams.flatMap(({ doc }) => (doc.referenceLinks ?? []).map(l => l.reference)));
    const shaped = new Set(diagrams.flatMap(({ doc }) => (doc.entityShapes ?? []).map(s => s.entity)));
    const where = diagrams[0].file;
    for (const { doc: r } of all(ws, 'Reference')) if (!linked.has(`${r._package}.${r._name}`)) {
      report(where, '$.referenceLinks', `Reference ${r._name} is in no diagram: the picture silently omits it.`, { fix: 'Add a referenceLinks item.' });
    }
    for (const { doc: e } of all(ws, 'Entity')) if (!shaped.has(`${e._package}.${e._name}`)) {
      report(where, '$.entityShapes', `Entity ${e._name} is in no diagram.`, { fix: 'Add an EntityShape.' });
    }
  },
};
