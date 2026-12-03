import { all } from '../../bridge/workspace.mjs';

export default {
  id: 'SDP-SURV-NO-DEFAULT',
  domain: 'modeling',
  severity: 'error',
  title: 'Matched entity without a default survivorship rule',
  why: 'Only the default standard survivorship rule covers the attributes no other rule names. A fuzzy-matched or ID-matched entity without one builds green before sem-design 2.2, and the deployment is refused with "No value present": the integration job finds no rule for an attribute (runtime-validated on a SaaS sandbox: removing one default rule was enough).',
  fix: 'Add a StandardSurvivorshipRule with defaultRule: true for the entity, for example PREFERRED_PUBLISHER with the ID rule\'s publisher ranking.',
  skill: 'sdp-matching',
  productAsk: 'P4',
  check(ws, report) {
    const defaults = new Set(all(ws, 'StandardSurvivorshipRule').filter(({ doc }) => doc.defaultRule === true).map(({ doc }) => doc.entity));
    for (const { file, doc } of all(ws, 'Entity')) {
      if (doc.entityType !== 'FUZZY_MATCHED' && doc.entityType !== 'ID_MATCHED') continue;
      if (defaults.has(`${doc._package}.${doc._name}`)) continue;
      report(file, '$.entityType', `${doc._name} is ${doc.entityType === 'ID_MATCHED' ? 'ID-matched' : 'fuzzy-matched'} and has no default survivorship rule: the deployment is refused ("No value present").`);
    }
  },
};
