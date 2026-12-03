// `semql entities | dbtype | context <EntityQN> [<componentType> [<property>]] [--view <V>]`:
// what a SemQL expression can name, read from the SEML and the documented built-in attributes
// (semql-builtins.json, from docs.semarchy.com, rebuilt by scripts/build-semql-builtins.mjs).
// Unverified: the Design extension's semql_get_entity_context, or `sem-design mcp` where the CLI
// has it, is the authority. Sunset: when every supported CLI has `mcp`.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { all } from './bridge/workspace.mjs';

const BUILTINS = JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), 'semql-builtins.json'), 'utf8'));
const fqn = d => `${d._package}.${d._name}`;

// Aliases the expression's location gives (sdp-semql § 4).
const ALIASES = {
  matcher: ['Record1', 'Record2'],
  stepper: ['Record', 'Referenced (reference filters)'],
  form: ['Record', 'Referenced (reference filters)'],
  searchForm: ['bind variables :NAME'],
  namedQuery: ['bind variables :NAME'],
};

export function semqlEntities(ws) {
  return all(ws, 'Entity').map(({ doc }) => ({ name: fqn(doc), entityType: doc.entityType ?? null }));
}

export const databaseType = ws => ws.profile?.doc?.modelConfiguration?.type ?? null;

// The built-ins documented for a view and an entity type (the referencing side for foreign keys).
function builtinsFor(view, entityType, key) {
  const names = BUILTINS.attributes.filter(a => !a.deprecated && a.section !== 'Foreign-key attributes'
    && a.availability.some(s => s.views.includes(view) && (!s.entityTypes || s.entityTypes.includes(entityType))))
    .map(a => a.name.replace('<IDAttribute>', key));
  return [...new Set(names)].filter(n => n !== key);
}

export function semqlContext(ws, entityName, { componentType = null, view = 'GD' } = {}) {
  const e = ws.byFqn.get(entityName)?.doc ?? all(ws, 'Entity').map(o => o.doc).find(d => d._name === entityName);
  if (!e || e._type !== 'Entity') return null;
  const E = fqn(e), type = e.entityType ?? 'BASIC';
  const attributes = [];
  for (const a of e.attributes ?? []) {
    const target = ws.byFqn.get(a.dataType)?.doc;
    if (target?._type === 'ComplexType') {
      for (const c of target.attributes ?? []) attributes.push({ name: `${a._name}.${c._name}`, dataType: c.dataType ?? null });
    } else {
      attributes.push({ name: a._name, dataType: target?._type === 'LOVType' ? `LOV ${target._name} (codes)` : target?._type === 'UserDefinedType' ? target.dataType : a.dataType,
        ...(a.dataType === 'Vector' ? { note: 'Vector: only SEM_VECTOR_SIMILARITY / SEM_VECTOR_DIMENSION, never in a screen' } : {}) });
    }
  }
  const references = [], collections = [];
  for (const { doc: r } of all(ws, 'Reference')) {
    if (r.fromEntity === E && r.toRoleName) {
      const target = ws.byFqn.get(r.toEntity)?.doc;
      const fk = r.foreignAttribute?._name ?? r.toRoleName;
      const fuzzy = target?.entityType === 'FUZZY_MATCHED';
      references.push({ role: r.toRoleName, target: r.toEntity, attributes: [`FID_${fk}`, `FDN_${fk}`, ...(fuzzy && view !== 'GD' ? [`SourceID_${fk}`, `PublisherID_${fk}`] : [])] });
    }
    if (r.toEntity === E && r.fromRoleName) collections.push({ role: r.fromRoleName, source: r.fromEntity });
  }
  return {
    entity: E, entityType: type, view, componentType,
    attributes, references, collections,
    builtins: builtinsFor(view, type, String(e.primaryKey ?? '').split('.').pop() || '<IDAttribute>'),
    aliases: (componentType && ALIASES[componentType]) ?? [],
    usage: { reference: `${references[0]?.role ?? '<Role>'}.<attribute>`, collection: `any <Role> have (<condition>) | lookup count from <Role> end` },
    note: `Read from the SEML and ${BUILTINS.source} (${BUILTINS.generated}): unverified. The Design extension's semql_get_entity_context, or sem-design mcp, is the authority.`,
  };
}

export function contextText(r) {
  const lines = [`${r.entity} (${r.entityType}), view ${r.view}${r.componentType ? `, ${r.componentType}` : ''} — unverified`];
  lines.push('attributes:', ...r.attributes.map(a => `  ${a.name}${a.dataType ? `: ${a.dataType}` : ''}${a.note ? `  (${a.note})` : ''}`));
  if (r.references.length) lines.push('to-one references (Role.attribute):', ...r.references.map(x => `  ${x.role} → ${x.target}   ${x.attributes.join(', ')}`));
  if (r.collections.length) lines.push('to-many (any … have, lookup … from):', ...r.collections.map(x => `  ${x.role} ← ${x.source}`));
  lines.push(`built-in in ${r.view}: ${r.builtins.join(', ') || 'none'}`);
  if (r.aliases.length) lines.push(`aliases: ${r.aliases.join(', ')}`);
  return [...lines, `note: ${r.note}`].join('\n');
}
