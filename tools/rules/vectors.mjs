// Shared by the SDP-VEC-* and SDP-EMBED-* rules: the Vector attributes of a data product and the
// GenAI embedding enricher. Facts measured on sem-design 2.1.0 and a SaaS sandbox (Sept–Oct 2026).

import { all } from '../bridge/workspace.mjs';

export const EMBEDDING_PLUGIN = 'com.semarchy.engine.plugins.genai.embedding';
export const VECTOR_TYPES = ['FLOAT32', 'FLOAT64', 'FLOAT16', 'INT8', 'BINARY'];

// Every Vector attribute: { entity (doc), attr, file, index }.
export function vectorAttributes(ws) {
  const out = [];
  for (const { file, doc } of all(ws, 'Entity')) {
    (doc.attributes ?? []).forEach((attr, index) => { if (attr.dataType === 'Vector') out.push({ entity: doc, attr, file, index }); });
  }
  return out;
}

// Entity FQN → Set of its Vector attribute names.
export function vectorNames(ws) {
  const m = new Map();
  for (const v of vectorAttributes(ws)) {
    const e = `${v.entity._package}.${v.entity._name}`;
    if (!m.has(e)) m.set(e, new Set());
    m.get(e).add(v.attr._name);
  }
  return m;
}

// The parameters of a plugin enricher as a map.
export const paramsOf = doc => new Map((doc.pluginParams ?? []).filter(p => p?.paramName).map(p => [p.paramName, String(p.value ?? '')]));
