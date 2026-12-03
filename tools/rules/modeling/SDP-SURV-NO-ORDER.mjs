import { all } from '../../bridge/workspace.mjs';

export default {
  id: 'SDP-SURV-NO-ORDER',
  domain: 'modeling',
  severity: 'warning',
  title: 'CUSTOM_RANKING without an order',
  why: 'Without consolidationOrderByExpression the winning value is unspecified and can change between runs.',
  fix: 'Add consolidationOrderByExpression.',
  skill: 'sdp-matching',
  productAsk: 'P4',
  check(ws, report) {
    for (const type of ['StandardSurvivorshipRule', 'IDSurvivorshipRule']) {
      for (const { file, doc } of all(ws, type)) {
        if (doc.consolidationStrategy === 'CUSTOM_RANKING' && !doc.consolidationOrderByExpression) {
          report(file, '$.consolidationOrderByExpression', `Rule ${doc._name} uses CUSTOM_RANKING without an order: the winner is unspecified.`);
        }
      }
    }
  },
};
