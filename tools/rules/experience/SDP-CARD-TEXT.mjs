import { all, entityOf, attributeType, TEXT_TYPES } from '../../bridge/workspace.mjs';

export default {
  id: 'SDP-CARD-TEXT',
  domain: 'experience',
  severity: 'error',
  title: 'Display card text that is not a text value',
  why: 'A display card whose primary text is a number, a date or a boolean builds green and breaks the collection when it opens. On the secondary text it is a warning.',
  fix: 'Use a text attribute, or SEM_CAST_STRING(<attribute>).',
  skill: 'sdp-collections',
  productAsk: 'P4',
  check(ws, report) {
    for (const { file, doc } of all(ws, 'DisplayCard')) {
      const ent = entityOf(ws, doc.entity);
      for (const [prop, severity] of [['primaryTextExpression', 'error'], ['secondaryTextExpression', 'warning']]) {
        const expr = doc[prop];
        if (typeof expr !== 'string' || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(expr.trim())) continue;
        const t = attributeType(ws, ent, expr.trim());
        if (t !== undefined && !TEXT_TYPES.has(t)) {
          report(file, `$.${prop}`, `${prop} uses ${expr} of type ${t}: a non-text display text breaks the collection at runtime.`,
            { severity, fix: `Use a text attribute, or SEM_CAST_STRING(${expr.trim()}).` });
        }
      }
    }
  },
};
