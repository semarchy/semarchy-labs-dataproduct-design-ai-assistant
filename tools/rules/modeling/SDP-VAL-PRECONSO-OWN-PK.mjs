import { all, entityOf, short } from '../../bridge/workspace.mjs';

const MATCHED = new Set(['FUZZY_MATCHED', 'ID_MATCHED']);

export default {
  id: 'SDP-VAL-PRECONSO-OWN-PK',
  domain: 'modeling',
  severity: 'error',
  title: 'Pre-consolidation validation on a matched entity that reads its own key',
  why: 'Before consolidation a matched record has no golden key yet: a PRE_CONSO validation that reads the entity\'s own primary key fails for every record. The build stays green.',
  fix: 'Validate POST_CONSO, or check the source id or another attribute instead of the key.',
  skill: 'sdp-validations',
  productAsk: 'P4',
  check(ws, report) {
    for (const { file, doc } of all(ws, 'SemQLValidation')) {
      const ent = entityOf(ws, doc.entity);
      if (!ent || !MATCHED.has(ent.entityType)) continue;
      if (!['PRE_CONSO', 'PRE_POST'].includes(doc.validationScope ?? 'PRE_CONSO')) continue;
      const pk = short(ent.primaryKey);
      if (pk && new RegExp(`(?<![.\\w])${pk}\\b`).test(String(doc.condition ?? ''))) {
        report(file, '$.condition', `Validation ${doc._name} runs PRE_CONSO on ${ent.entityType.toLowerCase().replace('_', '-')} entity ${ent._name} and reads its key ${pk}: it fails for every record.`);
      }
    }
  },
};
