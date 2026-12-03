import { all, short, formElementNames } from '../../bridge/workspace.mjs';

export default {
  id: 'SDP-BV-TRANSITION-NAME',
  domain: 'experience',
  severity: 'error',
  title: 'Business view transition named like a form element, or twice',
  why: 'A transition named like a field or section of its form, or two transitions with one name, make the whole application refuse to load ("Duplicate flexElement"). Build and deploy stay green.',
  fix: 'Rename the transition, for example <Name>Tab.',
  skill: 'sdp-business-views',
  productAsk: 'P4',
  check(ws, report) {
    for (const { file, doc } of all(ws, 'BusinessView')) {
      (function visit(bve, where) {
        if (!bve) return;
        const formNames = formElementNames(bve.form ? ws.byFqn.get(bve.form)?.doc : null);
        const seen = new Set();
        for (const [i, t] of (bve.transitions ?? []).entries()) {
          const w = `${where}.transitions[${i}]`;
          if (formNames.has(t._name)) {
            report(file, `${w}._name`, `Transition ${t._name} has the same name as an element of form ${short(bve.form)}: the application refuses to load.`,
              { fix: `Rename the transition, for example ${t._name}Tab.` });
          }
          if (seen.has(t._name)) report(file, `${w}._name`, `Two transitions are named ${t._name} at the same level.`, { fix: 'Give each transition a unique name.' });
          seen.add(t._name);
          if (t.businessViewEntity?._type === 'BusinessViewEntity') visit(t.businessViewEntity, `${w}.businessViewEntity`);
        }
      })(doc.rootBusinessViewEntity, '$.rootBusinessViewEntity');
    }
  },
};
