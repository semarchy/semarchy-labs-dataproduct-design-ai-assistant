import { all } from '../../bridge/workspace.mjs';
import { vectorAttributes, vectorNames } from '../vectors.mjs';

export default {
  id: 'SDP-VEC-SCREEN',
  domain: 'experience',
  severity: 'error',
  title: 'Vector shown on a screen or searched',
  why: 'The 2.1 schemas accept a VECTOR column or field, so it builds green; the application then refuses it ("VECTOR type should not reach UI layer") or shows hundreds of numbers. A filter naming it reaches the UI layer too.',
  fix: 'Show the stored source text, the model and the dimensions instead; set searchable: false on the vector; filter on the model attribute (<Model> IS NULL means "no embedding ran").',
  skill: 'sdp-entities',
  productAsk: 'P4',
  check(ws, report) {
    for (const { entity, attr, file, index } of vectorAttributes(ws)) {
      if (attr.searchable !== false) report(file, `$.attributes[${index}].searchable`, `Vector ${entity._name}.${attr._name} is searchable (the default): set searchable: false, or it reaches the search forms.`);
    }
    const byEntity = vectorNames(ws);
    const names = new Set([...byEntity.values()].flatMap(s => [...s]));
    if (!names.size) return;
    const mentions = (text, set) => [...set].filter(n => new RegExp(`\\b${n}\\b`).test(text));
    const visit = (o, where, fn) => {
      if (Array.isArray(o)) return o.forEach((x, i) => visit(x, `${where}[${i}]`, fn));
      if (o && typeof o === 'object') { fn(o, where); for (const [k, v] of Object.entries(o)) visit(v, `${where}.${k}`, fn); }
    };
    for (const type of ['CollectionView', 'Form', 'DisplayCard', 'SearchForm', 'BusinessView']) {
      for (const { file, doc } of all(ws, type)) {
        const own = byEntity.get(doc.entity) ?? names;
        visit(doc, '$', (o, where) => {
          if (/(Column|Field)$/.test(o._type ?? '') && (own.has(o.value) || String(o.dataType).toUpperCase() === 'VECTOR')) report(file, where, `${type} ${doc._name} shows the vector ${o.value}.`);
          for (const k of ['primaryTextExpression', 'secondaryTextExpression', 'semQlCondition', 'sortExpression']) {
            if (typeof o[k] === 'string') for (const n of mentions(o[k], own)) report(file, `${where}.${k}`, `${type} ${doc._name} reads the vector ${n} in ${k}.`);
          }
        });
      }
    }
  },
};
