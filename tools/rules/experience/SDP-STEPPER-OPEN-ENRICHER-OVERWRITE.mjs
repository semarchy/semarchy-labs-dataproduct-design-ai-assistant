import { formSteps, stepAttributes, userTasks } from '../../bridge/journey.mjs';
import { short } from '../../bridge/workspace.mjs';

// An enricher run on form open writes an attribute that a task's transition requires (MANDATORY
// or LOV): each time the assignee opens the task, the value they set is replaced.
export default {
  id: 'SDP-STEPPER-OPEN-ENRICHER-OVERWRITE',
  domain: 'experience',
  severity: 'warning',
  title: 'On-open enricher overwrites the field a task must set',
  why: 'A form step enricher with executedOnFormOpen runs "when the form opens" (Design CLI schema). When it writes the attribute a workflow transition requires the assignee to set, reopening the task resets the decision; the build is green (field report: a review stepper copied from the authoring stepper kept an on-open status reset).',
  fix: 'Remove the enricher from the review stepper, or run it on data change or on step exit only; keep on-open enrichers for values the assignee does not decide.',
  skill: 'sdp-steppers',
  productAsk: 'P4',
  check(ws, report) {
    const seen = new Set();
    for (const { workflow, task, requires } of userTasks(ws)) {
      const must = new Set(requires.filter(r => r.kind === 'set').flatMap(r => r.attrs));
      const s = ws.byFqn.get(task.stepper);
      if (!must.size || s?.doc._type !== 'Stepper') continue;
      for (const { step, where } of formSteps(s.doc)) {
        const shown = stepAttributes(ws, step);
        (step.formStepEnrichers ?? []).forEach((e, i) => {
          if (e.executedOnFormOpen !== true) return;
          const enr = ws.byFqn.get(e.enricher)?.doc;
          for (const a of (enr?.semQlEnricherExpressions ?? []).map(x => x.attributeName)) {
            const key = `${s.file}|${where}|${i}|${a}`;
            if (!must.has(a) || !shown.has(a) || seen.has(key)) continue;
            seen.add(key);
            report(s.file, `${where}.formStepEnrichers[${i}]`, `Stepper ${s.doc._name}, step ${step._name}: enricher ${short(e.enricher)} runs on form open and writes ${a}, which task ${task._name} of workflow ${workflow} requires the assignee to set.`);
          }
        });
      }
    }
  },
};
