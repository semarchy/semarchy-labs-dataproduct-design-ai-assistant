import { all, walkPath } from '../../bridge/workspace.mjs';

// The internal link forms of the app-documentation guide (case-sensitive): diagram://<Diagram>,
// doc://Lov:<Lov>, doc://Reference:<Reference>, doc://Entity:<Entity>[/<Kind>:<name>].
const KINDS = ['Attribute', 'MatchAndMerge', 'MatchRule', 'SurvivorshipRule', 'Enricher', 'Validation'];

function index(ws) {
  const names = t => new Set(all(ws, t).map(({ doc }) => doc._name));
  const entities = new Map();
  for (const { doc } of all(ws, 'Entity')) {
    const matchRules = new Set((doc.matcher?.matchRules ?? []).map(r => r._name));
    entities.set(doc._name, { fqn: `${doc._package}.${doc._name}`, attributes: new Set((doc.attributes ?? []).map(a => a._name)), matchRules, matched: !!doc.matcher });
  }
  const byEntity = new Map();
  const add = (fqn, kind, name) => {
    const e = [...entities.values()].find(x => x.fqn === fqn);
    if (!e) return;
    if (!byEntity.has(e)) byEntity.set(e, { Enricher: new Set(), Validation: new Set(), SurvivorshipRule: new Set() });
    byEntity.get(e)[kind].add(name);
  };
  for (const { doc } of ws.objects) {
    if (/Enricher$/.test(doc._type) && doc.entity) add(doc.entity, 'Enricher', doc._name);
    if (/SurvivorshipRule$/.test(doc._type) && doc.entity) add(doc.entity, 'SurvivorshipRule', doc._name);
    if (doc._type === 'SemQLValidation' && doc.entity) add(doc.entity, 'Validation', `SemQL.${doc._name}`);
    if (doc._type === 'PluginValidation' && doc.entity) add(doc.entity, 'Validation', `Plugin.${doc._name}`);
  }
  for (const { doc } of all(ws, 'Entity')) for (const uk of doc.uniqueKeys ?? []) add(`${doc._package}.${doc._name}`, 'Validation', `UniqueKey.${uk._name}`);
  return { entities, byEntity, lovs: names('LOVType'), references: names('Reference'), diagrams: names('ModelDiagram') };
}

// Why a link does not resolve, or null.
function problem(link, ix) {
  let m;
  if ((m = link.match(/^diagram:\/\/(.+)$/))) return ix.diagrams.has(m[1]) ? null : `no model diagram ${m[1]}`;
  if (!(m = link.match(/^doc:\/\/(\w+):([^/]+)(?:\/(\w+):(.+))?$/))) return 'not a documented link form';
  const [, kind, name, sub, subName] = m;
  if (kind === 'Lov') return ix.lovs.has(name) ? null : `no list of values ${name}`;
  if (kind === 'Reference') return ix.references.has(name) ? null : `no reference ${name}`;
  if (kind !== 'Entity') return `${kind} is not a documented link kind (Entity, Lov, Reference)`;
  const e = ix.entities.get(name);
  if (!e) return `no entity ${name}`;
  if (!sub) return null;
  if (!KINDS.includes(sub)) return `${sub} is not a documented part of an entity (${KINDS.join(', ')})`;
  if (sub === 'Attribute') return e.attributes.has(subName) ? null : `${name} has no attribute ${subName}`;
  if (sub === 'MatchAndMerge') return e.matched && subName === name ? null : `MatchAndMerge takes the entity's own name on a matched entity`;
  if (sub === 'MatchRule') return e.matchRules.has(subName) ? null : `${name} has no match rule ${subName}`;
  if (sub === 'Validation' && !/^(SemQL|Plugin|UniqueKey)\./.test(subName)) return 'a validation link is Validation:<SemQL|Plugin|UniqueKey>.<name>';
  const known = ix.byEntity.get(e)?.[sub];
  return known?.has(subName) ? null : `${name} has no ${sub.toLowerCase()} ${subName}`;
}

export default {
  id: 'SDP-DOC-LINK',
  domain: 'experience',
  severity: 'error',
  title: 'Documentation link that does not resolve',
  why: 'doc:// and diagram:// links in documentation are plain text: nothing checks them at build or deploy, and a wrong one opens nothing or the wrong page (app-documentation guide, field report).',
  fix: 'Use a documented form with the exact, case-sensitive _name: diagram://<Diagram>, doc://Entity:<Entity>[/Attribute:<Attribute>], doc://Lov:<Lov>, doc://Reference:<Reference> (sdp-ai-readiness › app-documentation).',
  skill: 'sdp-ai-readiness',
  productAsk: 'P4',
  check(ws, report) {
    let ix = null;
    for (const { file, doc } of ws.objects) {
      walkPath(doc, '$', (where, v) => {
        if (typeof v !== 'string' || !/(doc|diagram):\/\//.test(v)) return;
        ix ??= index(ws);
        for (const [, link] of v.matchAll(/((?:doc|diagram):\/\/[^\s)\]"'>]+)/g)) {
          const why = problem(link, ix);
          if (why) report(file, where, `${link}: ${why}.`);
        }
      });
    }
  },
};
