import { all } from '../../bridge/workspace.mjs';

export default {
  id: 'SDP-DIAGRAM-SELF-LOOP',
  domain: 'modeling',
  severity: 'warning',
  title: 'Self-reference drawn without bend points',
  why: 'A reference from an entity to itself, drawn without bend points, collapses onto the entity shape: the loop is invisible.',
  fix: 'Add two bendPoints in the empty space beside the shape.',
  skill: 'sdp-references',
  productAsk: 'P4',
  check(ws, report) {
    for (const { file, doc } of all(ws, 'ModelDiagram')) {
      for (const [i, l] of (doc.referenceLinks ?? []).entries()) {
        const r = ws.byFqn.get(l.reference)?.doc;
        if (r && r.fromEntity === r.toEntity && !(l.bendPoints ?? []).length) {
          report(file, `$.referenceLinks[${i}].bendPoints`, `Self-reference ${r._name} is drawn without bend points: the loop collapses onto its entity's shape.`);
        }
      }
    }
  },
};
