// A workflow task's journey across objects: what its transitions require, and which attributes
// its stepper lets the assignee edit. Read by the lint rules that check a review can be completed.

import { all, short, walkObj } from './workspace.mjs';

// Every FormStep of a stepper, at any depth, with its JSON path.
export function formSteps(stepper) {
  const out = [];
  (function visit(o, where) {
    if (Array.isArray(o)) return o.forEach((x, i) => visit(x, `${where}[${i}]`));
    if (!o || typeof o !== 'object') return;
    if (o._type === 'FormStep') out.push({ step: o, where });
    for (const [k, v] of Object.entries(o)) if (v && typeof v === 'object') visit(v, `${where}.${k}`);
  })(stepper, '$');
  return out;
}

// The form behind a formTab or formSection reference (<form FQN>.<tab>[.<section>…]).
function formOf(ws, ref) {
  const parts = String(ref ?? '').split('.');
  for (let n = parts.length - 1; n > 0; n--) {
    const o = ws.byFqn.get(parts.slice(0, n).join('.'));
    if (o?.doc._type === 'Form') return { form: o.doc, rest: parts.slice(n) };
  }
  return null;
}

// The attribute names a form step shows: the fields under its tab (or section).
export function stepAttributes(ws, step) {
  const found = formOf(ws, step.formSection ?? step.formTab);
  if (!found) return new Set();
  let node = { content: found.form.formTabs };
  for (const name of found.rest) node = (node.content ?? node.formTabs ?? []).find(x => x._name === name) ?? {};
  const attrs = new Set();
  walkObj(node, (k, v) => { if (k === 'value' && typeof v === 'string' && /^[A-Za-z]\w*$/.test(v)) attrs.add(v); });
  return attrs;
}

const editable = step => (step.formFieldsMode ?? 'AUTO') === 'AUTO';

// The task's stepper: per attribute, whether some step lets the assignee edit it, and whether a
// forced step shows it read-only. Only form steps on the task's entity count.
export function stepperAccess(ws, stepperFqn) {
  const s = ws.byFqn.get(stepperFqn);
  if (!s || s.doc._type !== 'Stepper') return null;
  const edit = new Set(); const forced = new Map();
  for (const { step } of formSteps(s.doc)) {
    for (const a of stepAttributes(ws, step)) {
      if (editable(step)) edit.add(a);
      else forced.set(a, step.formFieldsMode);
    }
  }
  return { file: s.file, doc: s.doc, edit, forced };
}

// SemQL identifiers of an expression that are attributes of the entity (strings left out).
export function attributesIn(expr, entityDoc) {
  const names = new Set((entityDoc?.attributes ?? []).map(a => a._name));
  const words = String(expr ?? '').replace(/'(?:[^']|'')*'/g, ' ').match(/\b[A-Za-z_]\w*\b/g) ?? [];
  return [...new Set(words.filter(w => names.has(w)))];
}

// Every user task with a stepper, and what each of its transitions requires:
// { kind: 'set', attrs: [one] } for MANDATORY and LOV, { kind: 'check', attrs, validator } for CHECK.
export function userTasks(ws) {
  const out = [];
  for (const { file, doc } of all(ws, 'Workflow')) {
    (doc.steps ?? []).forEach((t, i) => {
      if (t._type !== 'UserTask' || !t.stepper) return;
      const entity = ws.byFqn.get(t.entity)?.doc;
      const requires = [];
      (t.transitions ?? []).forEach((tr, j) => (tr.transitionValidations ?? []).forEach((v, k) => {
        const where = `$.steps[${i}].transitions[${j}].transitionValidations[${k}]`;
        if (['MANDATORY', 'LOV'].includes(v.validationType) && v.attribute) requires.push({ kind: 'set', attrs: [short(v.attribute)], transition: tr._name, where });
        if (v.validationType === 'CHECK' && v.validator) {
          const val = ws.byFqn.get(v.validator)?.doc;
          const attrs = attributesIn(val?.condition, entity);
          if (attrs.length) requires.push({ kind: 'check', attrs, validator: short(v.validator), transition: tr._name, where });
        }
      }));
      out.push({ file, workflow: doc._name, task: t, where: `$.steps[${i}]`, requires });
    });
  }
  return out;
}
