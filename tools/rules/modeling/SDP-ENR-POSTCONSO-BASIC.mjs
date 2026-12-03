import { all, entityOf, short } from '../../bridge/workspace.mjs';

export default {
  id: 'SDP-ENR-POSTCONSO-BASIC',
  domain: 'modeling',
  severity: 'error',
  title: 'POST_CONSO enricher on a basic entity',
  why: 'A basic entity has no consolidation phase: a POST_CONSO enricher on it never runs and its values stay empty. The build stays green.',
  fix: 'Set enricherExecutionScope: PRE_CONSO.',
  skill: 'sdp-enrichers',
  productAsk: 'P4',
  check(ws, report) {
    for (const type of ['SemQLEnricher', 'RestClientEnricher', 'JavaPluginEnricher']) {
      for (const { file, doc } of all(ws, type)) {
        const kind = entityOf(ws, doc.entity)?.entityType ?? 'BASIC';
        if (kind === 'BASIC' && doc.enricherExecutionScope === 'POST_CONSO') {
          report(file, '$.enricherExecutionScope', `Enricher ${doc._name} runs POST_CONSO on basic entity ${short(doc.entity)}: it never runs, the values stay empty.`);
        }
      }
    }
  },
};
