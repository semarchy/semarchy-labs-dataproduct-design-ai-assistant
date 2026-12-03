import { all, entityOf, attributeType } from '../../bridge/workspace.mjs';

export default {
  id: 'SDP-SURV-COMPLEX-OVERRIDE',
  domain: 'modeling',
  severity: 'error',
  title: 'Survivorship rule with an override strategy on a complex attribute',
  why: 'A survivorship rule that lists a complex attribute with an overrideStrategy other than NO_OVERRIDE builds green; the deployment is refused with a script error ("Merge (update) source override values into GA table"). UNTIL_CONSOLIDATED_VAL_CHANGE is not verified yet.',
  fix: 'Set overrideStrategy: NO_OVERRIDE on that rule, or move the complex attribute to its own rule without override.',
  skill: 'sdp-matching',
  productAsk: 'P4',
  check(ws, report) {
    for (const { file, doc } of all(ws, 'StandardSurvivorshipRule')) {
      const strategy = doc.overrideStrategy ?? 'NO_OVERRIDE';
      if (strategy === 'NO_OVERRIDE') continue;
      const ent = entityOf(ws, doc.entity);
      for (const [i, a] of (doc.attributes ?? []).entries()) {
        if (attributeType(ws, ent, a?.attributeName) !== 'ComplexType') continue;
        const unverified = strategy === 'UNTIL_CONSOLIDATED_VAL_CHANGE';
        report(file, `$.attributes[${i}]`, `Rule ${doc._name} overrides complex attribute ${a.attributeName} (${strategy}): ${unverified ? 'not verified at deploy; NO_OVERRIDE is.' : 'the deployment is refused with a script error.'}`,
          unverified ? { severity: 'warning' } : {});
      }
    }
  },
};
