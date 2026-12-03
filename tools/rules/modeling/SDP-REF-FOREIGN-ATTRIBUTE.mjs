import { all } from '../../bridge/workspace.mjs';

export default {
  id: 'SDP-REF-FOREIGN-ATTRIBUTE',
  domain: 'modeling',
  severity: 'error',
  title: 'Reference without a foreignAttribute block',
  why: 'sem-design before 2.2 builds a Reference that has no foreignAttribute block; the deployment is then refused with "foreign attribute must not be null".',
  fix: 'Add foreignAttribute: _type ForeignAttribute, _name (the role), entity (the fromEntity), label, and a physicalName such as <ROLE>_ID (the build refuses one starting with F_).',
  skill: 'sdp-references',
  productAsk: 'P4',
  check(ws, report) {
    for (const { file, doc } of all(ws, 'Reference')) {
      if (doc.foreignAttribute && typeof doc.foreignAttribute === 'object') continue;
      report(file, '$.foreignAttribute', `Reference ${doc._name} has no foreignAttribute: the deployment is refused ("foreign attribute must not be null").`);
    }
  },
};
