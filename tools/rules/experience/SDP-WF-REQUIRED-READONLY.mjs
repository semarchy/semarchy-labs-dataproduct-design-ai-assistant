import { stepperAccess, userTasks } from '../../bridge/journey.mjs';

// The task's stepper shows the attribute only in form steps forced to browsing or read-only:
// the transition requires a value the assignee cannot enter. A CHECK is reported when none of
// the attributes its condition names is editable.
export default {
  id: 'SDP-WF-REQUIRED-READONLY',
  domain: 'experience',
  severity: 'warning',
  title: 'Transition requires a field the task shows read-only',
  why: 'A user task transition validates an attribute (MANDATORY, LOV, or a CHECK whose condition names it) that the task\'s stepper shows only in a form step with formFieldsMode FORCE_BROWSING or FORCE_READ_ONLY, which do not allow data changes (Design CLI schema). The build is green and the assignee can never complete the transition (field report: a cloned review form kept FORCE_BROWSING on the decision fields).',
  fix: 'Set formFieldsMode: AUTO on the form step that shows the field the reviewer decides, or give the task a stepper whose step lets the assignee edit it; keep FORCE_READ_ONLY for the context steps.',
  skill: 'sdp-workflows',
  productAsk: 'P4',
  check(ws, report) {
    for (const { file, workflow, task, where, requires } of userTasks(ws)) {
      const access = stepperAccess(ws, task.stepper);
      if (!access) continue;
      for (const r of requires) {
        if (r.attrs.some(a => access.edit.has(a))) continue; // a CHECK passes once one of them is editable
        const blocked = r.attrs.filter(a => access.forced.has(a));
        if (!blocked.length) continue;
        const what = r.kind === 'set' ? `requires ${r.attrs[0]}` : `runs ${r.validator}, which reads ${r.attrs.join(', ')}`;
        report(file, r.where, `Workflow ${workflow}, task ${task._name}: transition ${r.transition} ${what}, but stepper ${access.doc._name} shows ${blocked.join(', ')} only as ${[...new Set(blocked.map(a => access.forced.get(a)))].join(' or ')}.`);
      }
    }
  },
};
