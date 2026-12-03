// Dashboard support for sdp-bridge: `dashboards catalog|check|pack`.
//
// A dashboard application is authored as YAML in `dashboards/<App>/` next to `src/`:
// `.metadata.yaml`, `app-info.yaml`, `data-sources/`, `queries/`, `charts/`, `dashboards/`
// (one file per object, file name = object name). The Platform CLI imports it as a ZIP with
// those files at its root: `sem dm dashboards applications import <App> -i <App>.zip`.
//
// Nothing on the platform checks this format on import, and the data product build does not
// resolve the dashboard names it uses (application, dashboard, tab, chart, parameter). These
// checks catch what would otherwise show an empty tile. Sunset: when the product validates
// dashboard applications and their references.

import fs from 'node:fs';
import path from 'node:path';
import yaml from './vendor/js-yaml.mjs';
import { zip } from './zip.mjs';

const IDENT = /^[A-Za-z][A-Za-z0-9_]*$/;
const CHART_TYPES = ['NUMBER', 'PIVOT_TABLE', 'DONUT', 'GAUGE', 'BAR', 'COLUMN', 'LINE', 'AREA', 'COMBINED', 'SUNBURST', 'TREEMAP'];
const AGGREGATIONS = ['CNT', 'SUM', 'AVG', 'MIN', 'MAX'];
const DATA_TYPES = ['TEXT', 'NUMBER', 'DATE', 'DATETIME'];
const FOLDERS = { 'data-sources': 'dataSources', queries: 'queries', charts: 'charts', dashboards: 'dashboards' };
const SYSTEM_COLUMNS = ['b_credate', 'b_upddate', 'b_creator', 'b_updator', 'b_batchid', 'b_classname'];
// Query attribute flags. The import accepts an attribute without them; the Issues report then
// lists "Missing mandatory value" for the first three. Exports always carry all five.
const ATTR_FLAGS = ['usableAsMeasure', 'usableAsDimension', 'usableAsTimeDimension', 'showInDrilldown', 'sortable'];
const MANDATORY_FLAGS = ATTR_FLAGS.slice(0, 3);
// Chart and dashboard-item filter operators. The docs do not list them: EQUALS and NOT_EQUALS are
// seen in exported applications, the others are the Dashboard Builder's own operator list.
const FILTER_OPERATORS = ['EQUALS', 'NOT_EQUALS', 'IN', 'NOT_IN', 'GT', 'GTE', 'LT', 'LTE', 'IS_NULL', 'IS_NOT_NULL', 'CONTAINS', 'DOES_NOT_CONTAIN', 'BEGINS_WITH', 'ENDS_WITH'];
const NO_VALUE_OPERATORS = ['IS_NULL', 'IS_NOT_NULL'];

// ---------------------------------------------------------------- physical tables per entity kind
//
// Tables are <prefix>_<physical table>, lower case. Which prefixes an entity kind has and which
// built-in (b_) columns each table carries come from the docs pages "Data tables" and "Data table
// columns". Confidence: proven = queried on a SaaS tenant; documented = listed on those pages;
// unverified = neither (attribute columns on error and duplicate tables).
const DOCS_TABLES = 'https://docs.semarchy.com/saas/reference/design/data-table-structures/data-tables';
const DOCS_COLUMNS = 'https://docs.semarchy.com/saas/reference/design/data-table-structures/data-table-columns';
const KIND_SETS = { all: ['BASIC', 'ID_MATCHED', 'FUZZY_MATCHED'], matched: ['ID_MATCHED', 'FUZZY_MATCHED'], fuzzy: ['FUZZY_MATCHED'], basic: ['BASIC'] };
const KIND_TEXT = { BASIC: 'a basic entity', ID_MATCHED: 'an ID-matched entity', FUZZY_MATCHED: 'a fuzzy-matched entity' };
const TABLE_SETS = {
  sa: { role: 'source authoring', kinds: 'all' },
  sd: { role: 'source data', kinds: 'matched' },
  sf: { role: 'source flags', kinds: 'matched' },
  md: { role: 'master data', kinds: 'matched' },
  mi: { role: 'master integrated', kinds: 'matched', internal: true },
  mx: { role: 'deleted masters', kinds: 'matched' },
  ga: { role: 'golden authoring', kinds: 'matched', internal: true },
  gd: { role: 'golden data', kinds: 'all', proven: true },
  gf: { role: 'golden flags', kinds: 'all' },
  gi: { role: 'golden integrated', kinds: 'matched', internal: true },
  gp: { role: 'golden pre-overrides', kinds: 'matched', internal: true },
  gx: { role: 'deleted goldens', kinds: 'all' },
  ae: { role: 'authoring errors', kinds: 'basic', proven: true },
  se: { role: 'source errors', kinds: 'matched', proven: true },
  ge: { role: 'golden errors', kinds: 'matched' },
  gh: { role: 'golden history', kinds: 'all', proven: true, when: 'historizeGolden' },
  mh: { role: 'master history', kinds: 'matched', when: 'historizeMaster' },
  du: { role: 'duplicates', kinds: 'fuzzy' },
  um: { role: 'user masters', kinds: 'fuzzy' },
};
// Golden-level tables keep a reference as f_<role> only; fs_/fp_ (master-record references to a
// fuzzy-matched parent) live on source and master tables.
const GOLDEN_LEVEL = new Set(['ga', 'gd', 'ge', 'gf', 'gh', 'gi', 'gp', 'gx']);
const AUDIT = 'du ga gd gh gi gx md mh mi mx sa sd um';
const DELETE = 'gx mx sa sd';
const BUILT_IN = new Map([
  ['b_batchid', 'all', 'ae ga gd ge gf gi gp gx md mi mx se'],
  ['b_loadid', 'all', 'ae sa sd se sf um'],
  ...['b_creator', 'b_credate', 'b_updator', 'b_upddate'].map(c => [c, 'all', AUDIT]),
  ['b_pubid', 'matched', 'du gd gh gi gx md mh mi mx sd se um'],
  ['b_pubid2', 'fuzzy', 'du'],
  ['b_sourceid', 'fuzzy', 'du gd gh gi gx md mh mi mx sd se um'],
  ['b_sourceid2', 'fuzzy', 'du'],
  ['b_classname', 'all', Object.keys(TABLE_SETS).join(' ')],
  ['b_matchgrp', 'matched', 'md mh mi mx'],
  ['b_confscore', 'matched', 'gd gh gi gx um'],
  ['b_confscoretype', 'matched', 'gd gh gi gx um'],
  ['b_masterscount', 'matched', 'gd gh gi gx um'],
  ['b_confirmationstatus', 'matched', 'gd gh gi gx md mh mi mx um'],
  ['b_hassuggmerge', 'matched', 'gd gh gi gx md mh mi mx um'],
  ['b_isconfirmed', 'fuzzy', 'gd gh gi gx'],
  ['b_error_status', 'all', 'gd gh gx sa sd'],
  ['b_constraintname', 'all', 'ae ge se'],
  ['b_constrainttype', 'all', 'ae ge se'],
  ...['b_deletetype', 'b_deletedate', 'b_deleteauthor', 'b_deleteoperation', 'b_deletepath'].map(c => [c, 'all', DELETE]),
  ['b_goldentype', 'matched', 'gd gh gx'],
  ['b_hasoverride', 'matched', 'gd gh gx'],
  ['b_authoringtype', 'all', 'ga sa'],
  ['b_frombatchid', 'all', 'gh mh'],
  ['b_tobatchid', 'all', 'gh mh'],
  ['b_originalbatchid', 'all', 'sa sd um'],
  ['b_matchrule', 'fuzzy', 'du'],
  ['b_matchscore', 'fuzzy', 'du'],
  ['b_checkoutinclusion', 'fuzzy', 'um'],
  ['b_xgrp', 'fuzzy', 'md mh mi mx um'],
].map(([column, kinds, tables]) => [column, { kinds, tables: tables.split(' ') }]));
// Built-in columns queried on a SaaS tenant, per table prefix.
const PROVEN_COLUMNS = { gd: [...SYSTEM_COLUMNS, 'b_masterscount'], gh: ['b_upddate', 'b_updator'], se: ['b_constraintname'], ae: ['b_constraintname'] };

// The table set of one entity kind: prefixes, role, confidence and built-in columns.
function tableSet(kind) {
  return Object.entries(TABLE_SETS).filter(([, s]) => KIND_SETS[s.kinds].includes(kind)).map(([prefix, s]) => ({
    prefix, role: s.role, confidence: s.proven ? 'proven' : 'documented',
    ...(s.internal ? { internal: true } : {}), ...(s.when ? { onlyWhen: s.when } : {}),
    systemColumns: [...BUILT_IN].filter(([, b]) => b.tables.includes(prefix) && KIND_SETS[b.kinds].includes(kind)).map(([c]) => c),
    provenColumns: (PROVEN_COLUMNS[prefix] ?? []).filter(c => KIND_SETS[BUILT_IN.get(c).kinds].includes(kind)),
  }));
}

// ---------------------------------------------------------------- SQL catalog

const lower = s => String(s ?? '').toLowerCase();

export function sqlCatalog(ws) {
  const entities = (ws.byType.get('Entity') ?? []).map(o => o.doc);
  const keyColumn = new Map();
  const tables = [];
  for (const e of entities) {
    const t = lower(e.physicalTableName ?? e._name);
    const kind = e.entityType ?? 'BASIC';
    const matched = kind !== 'BASIC';
    const columns = [];
    for (const a of e.attributes ?? []) {
      if (!a.physicalName) continue;
      const target = ws.byFqn.get(a.dataType)?.doc;
      if (target?._type === 'ComplexType') {
        for (const c of target.attributes ?? []) columns.push({ column: lower(a.physicalName) + lower(c.physicalName), attribute: `${a._name}.${c._name}`, type: c.dataType });
      } else {
        const col = { column: lower(a.physicalName), attribute: a._name, type: target?._type === 'LOVType' ? 'LOV' : target?._type === 'UserDefinedType' ? target.dataType : a.dataType };
        if (target?._type === 'LOVType') col.codes = (target.lovValues ?? []).map(v => ({ code: v.code, label: v.label }));
        columns.push(col);
      }
    }
    const keyName = String(e.primaryKey ?? '').split('.').pop();
    const keyAttr = (e.attributes ?? []).find(a => a._name === keyName);
    if (keyAttr) keyColumn.set(`${e._package}.${e._name}`, lower(keyAttr.physicalName));
    const flags = { historizeGolden: !!e.historizeGolden, historizeMaster: !!e.historizeMaster };
    tables.push({
      entity: e._name, kind, golden: `gd_${t}`,
      errors: matched ? `se_${t}` : `ae_${t}`,
      ...(matched ? { goldenErrors: `ge_${t}`, sourceCountColumn: 'b_masterscount' } : {}),
      history: e.historizeGolden ? `gh_${t}` : null,
      // Every table this entity has, internal ones left out (not for consuming data).
      tables: tableSet(kind).filter(s => !s.internal && (!s.onlyWhen || flags[s.onlyWhen])).map(s => `${s.prefix}_${t}`),
      columns, foreignKeys: [], fqn: `${e._package}.${e._name}`,
    });
  }
  const byFqn = new Map(tables.map(t => [t.fqn, t]));
  for (const { doc: r } of ws.byType.get('Reference') ?? []) {
    const child = byFqn.get(r.fromEntity), parent = byFqn.get(r.toEntity);
    if (!child || !r.toRolePhysicalName) continue;
    const role = lower(r.toRolePhysicalName);
    child.foreignKeys.push({
      column: `f_${role}`, role: r.toRoleName, references: parent ? `${parent.golden}.${keyColumn.get(r.toEntity) ?? '?'}` : r.toEntity,
      // A reference to a fuzzy-matched parent may also point to a master record on source tables.
      ...(parent?.kind === 'FUZZY_MATCHED' ? { masterReferenceColumns: [`fs_${role}`, `fp_${role}`] } : {}),
    });
  }
  for (const t of tables) { t.key = keyColumn.get(t.fqn) ?? null; delete t.fqn; }
  return {
    database: ws.profile?.doc?.modelConfiguration?.type ?? null,
    systemColumns: SYSTEM_COLUMNS,
    tableSets: Object.fromEntries(KIND_SETS.all.map(k => [k, tableSet(k)])),
    tables,
    evidence: 'gd_, se_ (matched), ae_ (basic) and gh_ tables, lower-case physical names, f_<toRolePhysicalName> keys, b_masterscount, b_constraintname and complex columns without separator were confirmed on a SaaS tenant (proven). The other tables and b_ columns come from the docs (documented): put a chart that needs one in its own query and check it on first render.',
    sources: [DOCS_TABLES, DOCS_COLUMNS],
  };
}

// One line per table prefix: its built-in columns, by entity kind, proven ones marked *.
function builtInLines() {
  const lines = [];
  for (const [prefix, s] of Object.entries(TABLE_SETS)) {
    if (s.internal) continue;
    // A kind qualifier only where the column applies to fewer kinds than the table.
    const scope = k => (KIND_SETS[s.kinds].every(x => KIND_SETS[k].includes(x)) ? 'all' : k);
    const groups = ['all', 'matched', 'fuzzy'].map(g => [g, [...BUILT_IN].filter(([, b]) => scope(b.kinds) === g && b.tables.includes(prefix)).map(([c]) => (PROVEN_COLUMNS[prefix] ?? []).includes(c) ? `${c}*` : c)]).filter(([, cols]) => cols.length);
    lines.push(`  ${prefix}_ ${s.role}: ${groups.map(([g, cols]) => `${g === 'all' ? '' : `${g} only: `}${cols.join(' ')}`).join(' · ')}`);
  }
  return lines;
}

export function catalogText(c) {
  const lines = [`database ${c.database ?? '?'} · system columns on every golden table: ${c.systemColumns.join(', ')}`, '', 'Tables per entity kind, <prefix>_<physical table> (proven = queried on a SaaS tenant; documented = docs; internal = not for consuming data):'];
  for (const [kind, set] of Object.entries(c.tableSets ?? {})) {
    const by = conf => set.filter(s => (conf === 'internal' ? s.internal : !s.internal && s.confidence === conf)).map(s => `${s.prefix}${s.onlyWhen ? ` (${s.onlyWhen})` : ''}`).join(', ');
    lines.push(`  ${kind}: proven ${by('proven')} · documented ${by('documented')}${by('internal') ? ` · internal ${by('internal')}` : ''}`);
  }
  lines.push('Built-in columns per table (* proven; a column outside its kind or table does not exist there):', ...builtInLines());
  for (const t of c.tables) {
    lines.push('', `${t.entity} (${t.kind})  ${t.golden}${t.key ? ` key ${t.key}` : ''} · errors ${t.errors}${t.goldenErrors ? ` · ${t.goldenErrors} (documented)` : ''}${t.history ? ` · history ${t.history}` : ''}${t.sourceCountColumn ? ` · ${t.sourceCountColumn}` : ''}`);
    if (t.tables) lines.push(`  tables: ${t.tables.join(' ')}`);
    lines.push('  ' + t.columns.map(x => `${x.column} ${x.type}`).join(' · '));
    for (const fk of t.foreignKeys) lines.push(`  ${fk.column} -> ${fk.references}${fk.masterReferenceColumns ? ` (source tables also ${fk.masterReferenceColumns.join(', ')})` : ''}`);
    for (const x of t.columns.filter(x => x.codes)) lines.push(`  ${x.column} codes: ${x.codes.map(v => `${v.code}=${v.label}`).join(', ')}`);
  }
  lines.push('', c.evidence, `Sources: ${(c.sources ?? []).join(' · ')}`);
  return lines.join('\n');
}

// ---------------------------------------------------------------- SQL names against the catalog

const SQL_WORDS = new Set(`select from where and or not null is in like ilike between case when then else end as on join left right
  inner outer full cross natural using group by order having limit offset fetch first next rows row only union all intersect except
  distinct exists any some true false asc desc nulls last with recursive lateral values over partition window range unbounded
  preceding following current filter within interval date time timestamp zone at similar to escape collate cast array default
  unknown current_date current_time current_timestamp localtime localtimestamp current_user session_user user both leading trailing
  for symmetric ties precision varying year month day hour minute second epoch dow doy week quarter`.split(/\s+/));
const CATALOG_FIX = 'Run `sdp-bridge dashboards catalog` for the tables and columns of each entity.';
// An optional table alias: never a keyword that may follow a table name.
const ALIAS = '(?:\\s+(?:as\\s+)?(?!(?:where|join|left|right|inner|outer|full|cross|natural|on|using|group|order|union|limit|offset|having|window|fetch|intersect|except|lateral|tablesample|for)\\b)([a-z_][a-z0-9_$]*))?';
const FROM_ITEM = new RegExp(`\\b(?:from|join)\\s+([a-z_][a-z0-9_$]*)(?:\\s*\\.\\s*([a-z_][a-z0-9_$]*))?${ALIAS}`, 'g');

// Comments and literals blanked, lower case; FROM inside extract/substring/trim and IS DISTINCT
// FROM removed so that only table FROMs remain.
function cleanSql(sql) {
  return String(sql)
    .replace(/--[^\n]*/g, ' ').replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/'(?:[^']|'')*'/g, "''").replace(/"(?:[^"]|"")*"/g, '""')
    .toLowerCase()
    .replace(/\bextract\s*\(\s*\w+\s+from\b/g, 'extract(')
    .replace(/\b(substring|trim)\s*\(([^()]*?)\bfrom\b/g, '$1($2,')
    .replace(/\bis\s+(not\s+)?distinct\s+from\b/g, 'is distinct');
}

// Model of the physical tables of the data product, keyed by physical table name.
function physicalModel(catalog) {
  return new Map(catalog.tables.map(t => {
    const physical = t.golden.slice(3);
    return [physical, {
      ...t, physical,
      columns: new Set([...t.columns.map(c => c.column), ...t.foreignKeys.map(k => k.column)]),
      masterColumns: new Set(t.foreignKeys.flatMap(k => k.masterReferenceColumns ?? [])),
      historizeMaster: t.tables?.includes(`mh_${physical}`),
    }];
  }));
}

// What is wrong with a table <prefix>_<physical> of entity t, if anything.
function tableProblem(t, prefix, name) {
  const set = TABLE_SETS[prefix];
  const kinds = tableSet(t.kind).filter(s => !s.internal).map(s => `${s.prefix}_`).join(', ');
  if (!set) return { severity: 'error', message: `table ${name}: ${prefix}_ is not a table prefix. ${t.entity} is ${KIND_TEXT[t.kind]}; its tables are ${kinds}.` };
  if (!KIND_SETS[set.kinds].includes(t.kind)) {
    if (prefix === 'se' && t.kind === 'BASIC') return { severity: 'error', message: `table ${name}: ${t.entity} is a basic entity, its errors are in ae_${t.physical}.`, fix: `Use ae_${t.physical}.` };
    if (prefix === 'ae') return { severity: 'error', message: `table ${name}: ${t.entity} is ${KIND_TEXT[t.kind]}; ae_ belongs to basic entities. Its errors are in se_${t.physical} (source) and ge_${t.physical} (golden).`, fix: `Use se_${t.physical}.` };
    return { severity: 'error', message: `table ${name}: ${t.entity} is ${KIND_TEXT[t.kind]}, which has no ${prefix}_ (${set.role}) table; ${prefix}_ exists only for ${set.kinds === 'fuzzy' ? 'fuzzy-matched' : 'matched'} entities. Its tables are ${kinds}.` };
  }
  if (prefix === 'gh' && t.history == null) return { severity: 'error', message: `table ${name}: ${t.entity} does not historize golden data.`, fix: 'Set historizeGolden on the entity, or drop the query.' };
  if (prefix === 'mh' && !t.historizeMaster) return { severity: 'warning', message: `table ${name}: ${t.entity} does not historize master data, so the table is empty at best.`, fix: 'Set historizeMaster on the entity, or drop the query.' };
  if (set.internal) return { severity: 'warning', message: `table ${name} (${set.role}) is internal to the certification process, not for consuming data.`, fix: `Read gd_${t.physical} (golden) or md_${t.physical} (masters).` };
  return null;
}

// What is wrong with column col on table <prefix>_ of entity t, if anything.
function columnProblem(t, prefix, col, ref) {
  if (t.columns.has(col)) return null;
  if (t.masterColumns.has(col)) return GOLDEN_LEVEL.has(prefix) ? { severity: 'error', message: `column ${ref}: ${col} is a master-record reference, kept on source and master tables; ${prefix}_${t.physical} keeps the golden reference f_${col.slice(3)}.` } : null;
  const b = BUILT_IN.get(col);
  if (!b) return { severity: 'error', message: col.startsWith('b_') ? `column ${ref}: ${col} is not a built-in column the docs list.` : `column ${ref}: ${prefix}_${t.physical} has no column ${col}.` };
  if (!KIND_SETS[b.kinds].includes(t.kind)) {
    const why = /^b_(pubid|sourceid)/.test(col) && t.kind === 'BASIC' ? ', which has no publisher and no source id' : '';
    return { severity: 'error', message: `column ${ref}: ${t.entity} is ${KIND_TEXT[t.kind]}${why}; ${col} exists only on ${b.kinds === 'fuzzy' ? 'fuzzy-matched' : 'matched'} entities' tables.` };
  }
  if (!b.tables.includes(prefix)) return { severity: 'warning', message: `column ${ref}: the docs list ${col} on ${b.tables.map(p => `${p}_`).join(', ')}, not on ${prefix}_.`, fix: 'Read the column from a table that has it, or check this query on first render.' };
  return null;
}

// Table and column names of one query against the physical model: FROM and JOIN items,
// table.col and alias.col references, and bare columns of a single-table SELECT.
function sqlNameFindings(sql, model) {
  const out = new Map();
  const add = p => { if (p && !out.has(p.message)) out.set(p.message, { fix: CATALOG_FIX, ...p }); };
  const text = cleanSql(sql);
  const ctes = new Set([...text.matchAll(/\b([a-z_][a-z0-9_$]*)\s+as\s*\(/g)].map(m => m[1]));
  const refs = new Map(); // table name or alias -> { t, prefix, name }
  const item = (name, alias) => {
    const m = /^([a-z]{2})_([a-z0-9_$]+)$/.exec(name);
    if (!m || ctes.has(name)) return;
    const [, prefix, physical] = m;
    const t = model.get(physical);
    if (!t) {
      if (TABLE_SETS[prefix]) add({ severity: 'error', message: `table ${name}: no entity has physical table ${physical.toUpperCase()}.` });
      return;
    }
    add(tableProblem(t, prefix, name));
    const ref = { t, prefix, name };
    refs.set(name, ref);
    if (alias && !SQL_WORDS.has(alias)) refs.set(alias, ref);
  };
  for (const m of text.matchAll(FROM_ITEM)) {
    item(m[2] ?? m[1], m[3]);
    // Comma-separated FROM list: from a x, b y
    let rest = text.slice(m.index + m[0].length), more;
    while ((more = new RegExp(`^\\s*,\\s*([a-z_][a-z0-9_$]*)${ALIAS}`).exec(rest)) && !SQL_WORDS.has(more[1])) {
      item(more[1], more[2]);
      rest = rest.slice(more[0].length);
    }
  }
  for (const m of text.matchAll(/\b([a-z_][a-z0-9_$]*)\s*\.\s*([a-z_][a-z0-9_$]*)\b(?!\s*\()/g)) {
    const r = refs.get(m[1]);
    if (r) add(columnProblem(r.t, r.prefix, m[2], `${m[1]}.${m[2]}`));
  }
  // Bare columns, only where they can belong to one table: a branch with one SELECT, one FROM
  // item and no join.
  const outputAliases = new Set([...text.matchAll(/\bas\s+([a-z_][a-z0-9_$]*)/g)].map(m => m[1]));
  for (const branch of text.split(/\b(?:union(?:\s+all)?|intersect|except)\b/)) {
    if ((branch.match(/\bselect\b/g) ?? []).length !== 1 || /\bjoin\b|\bwith\b/.test(branch)) continue;
    const froms = [...branch.matchAll(FROM_ITEM)];
    if (froms.length !== 1 || /^\s*,/.test(branch.slice(froms[0].index + froms[0][0].length))) continue;
    const r = refs.get(froms[0][2] ?? froms[0][1]);
    if (!r) continue;
    for (const m of branch.matchAll(/(?<![\w$])([a-z_][a-z0-9_$]*)/g)) {
      const w = m[1], before = branch.slice(0, m.index), after = branch.slice(m.index + w.length);
      if (SQL_WORDS.has(w) || refs.has(w) || outputAliases.has(w) || w === froms[0][1]) continue;
      if (/\.\s*$|::\s*$|\b(?:as|over|window)\s+$/.test(before) || /^\s*[.(]/.test(after)) continue;
      add(columnProblem(r.t, r.prefix, w, w));
    }
  }
  return [...out.values()];
}

// ---------------------------------------------------------------- load an application folder

export function loadApp(appDir) {
  const dir = path.resolve(appDir);
  const app = { name: path.basename(dir), dir, files: [], parseErrors: [], appInfo: null, metadata: null, dataSources: {}, queries: {}, charts: {}, dashboards: {} };
  const read = (rel) => {
    try { return yaml.load(fs.readFileSync(path.join(dir, rel), 'utf8')) ?? {}; }
    catch (e) { app.parseErrors.push({ file: rel, message: e.message.split('\n')[0] }); return null; }
  };
  for (const name of fs.readdirSync(dir).sort()) {
    const p = path.join(dir, name);
    if (fs.statSync(p).isDirectory()) {
      if (!FOLDERS[name]) { app.files.push({ rel: name, unknown: true }); continue; }
      for (const f of fs.readdirSync(p).sort()) {
        const rel = `${name}/${f}`;
        app.files.push({ rel });
        if (!/\.yaml$/.test(f)) continue;
        const doc = read(rel);
        if (doc) app[FOLDERS[name]][f.replace(/\.yaml$/, '')] = { rel, doc };
      }
    } else {
      app.files.push({ rel: name, unknown: !['app-info.yaml', '.metadata.yaml'].includes(name) });
      if (name === 'app-info.yaml') app.appInfo = read(name);
      if (name === '.metadata.yaml') app.metadata = read(name);
    }
  }
  return app;
}

// Parameters a chart accepts: its dimensions plus `additionalParameters`.
function chartParameters(chart) {
  const pq = chart?.pivotQuery ?? {};
  return new Set([...(pq.rows ?? []), ...(pq.columns ?? [])].map(d => d.attribute).concat((pq.additionalParameters ?? []).filter(x => typeof x === 'string')));
}

// ---------------------------------------------------------------- check

export function dashboardCheck(appDir, ws) {
  const app = loadApp(appDir);
  const findings = [];
  const f = (ruleId, severity, file, message, fix) => findings.push({ ruleId, severity, file: path.join(path.relative(process.cwd(), app.dir), file), message, fix });
  for (const e of app.parseErrors) f('SDP-DASH-YAML', 'error', e.file, `YAML error: ${e.message}`, 'Fix the YAML.');
  if (!IDENT.test(app.name)) f('SDP-DASH-NAME', 'error', '.', `application name ${app.name} must be letters, digits and underscores, starting with a letter.`, 'Rename the folder.');
  for (const x of app.files.filter(x => x.unknown)) f('SDP-DASH-LAYOUT', 'error', x.rel, 'is not part of a dashboard application (app-info.yaml, .metadata.yaml, data-sources/, queries/, charts/, dashboards/).', 'Move or delete it.');
  for (const x of app.files.filter(x => !x.unknown && x.rel.includes('/') && !/\.yaml$/.test(x.rel))) f('SDP-DASH-LAYOUT', 'error', x.rel, 'is not a .yaml file.', 'Use one .yaml file per object.');
  if (!app.appInfo) f('SDP-DASH-LAYOUT', 'error', 'app-info.yaml', 'is missing.', 'Add app-info.yaml with title, palette, navigationDrawer, visible.');
  for (const [kind, objs] of Object.entries({ data_source: app.dataSources, query: app.queries, chart: app.charts, dashboard: app.dashboards })) {
    for (const [name, { rel }] of Object.entries(objs)) if (!IDENT.test(name)) f('SDP-DASH-NAME', 'error', rel, `${kind} name ${name} is used in references: letters, digits and underscores only.`, 'Rename the file.');
  }
  const catalog = ws ? sqlCatalog(ws) : null;
  const model = catalog ? physicalModel(catalog) : null;
  // Chart and dashboard-item filters: {attribute, operator, value | values}.
  const checkFilters = (filters, attrs, rel, where, query) => {
    if (filters == null) return;
    if (!Array.isArray(filters)) return f('SDP-DASH-FILTER-OPERATOR', 'error', rel, `${where}filters must be a list of {attribute, operator, value}.`, 'Write filters: [{attribute: <query attribute>, operator: EQUALS, value: <value>}].');
    filters.forEach((flt, i) => {
      const at = `${where}filters[${i}]`;
      if (!flt || !(flt.attribute in attrs)) f('SDP-DASH-CHART', 'error', rel, `${at} on ${flt?.attribute}, not an attribute of query ${query}.`, 'Use a declared query attribute.');
      const issue = where ? 'a missing mandatory value for its operator' : `"Missing mandatory value in filters[${i}].operator"`;
      if (flt?.operator == null) f('SDP-DASH-FILTER-OPERATOR', 'error', rel, `${at} has no operator: the import accepts it, then the Issues report lists ${issue}.`, 'Add operator: EQUALS (or another listed operator) next to attribute and value.');
      else if (!FILTER_OPERATORS.includes(flt.operator)) f('SDP-DASH-FILTER-OPERATOR', 'warning', rel, `${at} operator ${flt.operator} is not a known operator.`, `Use one of ${FILTER_OPERATORS.join(', ')}.`);
      else if (!NO_VALUE_OPERATORS.includes(flt.operator) && flt.value === undefined && flt.values === undefined) f('SDP-DASH-FILTER-OPERATOR', 'warning', rel, `${at} ${flt.operator} has no value.`, 'Give the value the filter compares with.');
      const values = [flt?.value, ...(Array.isArray(flt?.values) ? flt.values : [])];
      if (attrs[flt?.attribute]?.dataType === 'NUMBER' && values.some(v => typeof v === 'string')) f('SDP-DASH-CHART', 'error', rel, `${at} on NUMBER attribute ${flt.attribute} has a quoted value.`, 'Write the number without quotes.');
    });
  };

  for (const [name, { rel, doc }] of Object.entries(app.dataSources)) {
    if (!doc.platformDataSourceName) f('SDP-DASH-DATASOURCE', 'error', rel, 'has no platformDataSourceName.', 'Name the platform datasource of the data location (not the data location name).');
    if (catalog?.database && doc.databaseType && doc.databaseType !== catalog.database) f('SDP-DASH-DATASOURCE', 'warning', rel, `databaseType ${doc.databaseType} differs from the data product database ${catalog.database}.`, `Set databaseType: ${catalog.database}.`);
  }

  for (const [name, { rel, doc }] of Object.entries(app.queries)) {
    if (!app.dataSources[doc.dataSource]) f('SDP-DASH-QUERY', 'error', rel, `dataSource ${doc.dataSource} has no file in data-sources/.`, 'Point to an existing data source.');
    const sql = String(doc.sql ?? '');
    if (!sql.trim()) { f('SDP-DASH-QUERY', 'error', rel, 'has no sql.', 'Write a SELECT statement.'); continue; }
    if (/;\s*$/.test(sql)) f('SDP-DASH-QUERY', 'error', rel, 'sql ends with a semicolon, which the query editor refuses.', 'Remove the trailing semicolon.');
    const attrs = doc.attributes ?? {};
    const aliases = [...sql.matchAll(/\bas\s+"([^"]+)"/gi)].map(m => m[1]);
    for (const a of aliases) if (!(a in attrs)) f('SDP-DASH-ATTRIBUTE', 'error', rel, `column "${a}" is not declared under attributes (same spelling and case).`, `Declare attributes."${a}".`);
    for (const [a, def] of Object.entries(attrs)) {
      if (!aliases.includes(a)) f('SDP-DASH-ATTRIBUTE', 'warning', rel, `attribute ${a} is not a quoted alias of the sql ("as \\"${a}\\"").`, 'Alias the column with exactly this name.');
      if (!def?.dataType) f('SDP-DASH-ATTRIBUTE', 'error', rel, `attribute ${a} has no dataType.`, `Use one of ${DATA_TYPES.join(', ')}.`);
      else if (!DATA_TYPES.includes(def.dataType)) f('SDP-DASH-ATTRIBUTE', 'error', rel, `attribute ${a} has dataType ${def.dataType}.`, `Use one of ${DATA_TYPES.join(', ')}.`);
      const time = ['DATE', 'DATETIME'].includes(def?.dataType);
      const fixFlags = `Declare ${ATTR_FLAGS.join(', ')} as true or false (usableAsTimeDimension: ${time}${time ? ' for a date' : ''}).`;
      const notBoolean = ATTR_FLAGS.filter(k => def?.[k] !== undefined && typeof def[k] !== 'boolean');
      const missing = MANDATORY_FLAGS.filter(k => def?.[k] === undefined);
      const optional = ATTR_FLAGS.slice(3).filter(k => def?.[k] === undefined);
      if (notBoolean.length) f('SDP-DASH-ATTR-FLAGS', 'error', rel, `attribute ${a}: ${notBoolean.join(', ')} must be true or false, not a string or a list.`, fixFlags);
      if (missing.length) f('SDP-DASH-ATTR-FLAGS', 'error', rel, `attribute ${a} has no ${missing.join(', ')}: the import accepts it, then the Issues report lists "Missing mandatory value in attributes.${a}.${missing[0]}" and the charts on it do not display.`, fixFlags);
      if (optional.length) f('SDP-DASH-ATTR-FLAGS', 'warning', rel, `attribute ${a} has no ${optional.join(', ')}; exported applications always carry them.`, fixFlags);
    }
    for (const act of doc.queryActions ?? []) {
      const url = String(act.url ?? '');
      for (const m of url.matchAll(/\$\{([^}]+)\}/g)) if (!(m[1] in attrs)) f('SDP-DASH-ACTION', 'error', rel, `action ${act.name} uses \${${m[1]}}, which is not a query attribute.`, 'Use a declared attribute.');
      if (/[{}]/.test(url.replace(/\$\{[^}]+\}/g, ''))) f('SDP-DASH-ACTION', 'error', rel, `action ${act.name} has a raw { or } in its url: the server rejects the request.`, 'Encode them as %7B and %7D.');
    }
    if (model) for (const x of sqlNameFindings(sql, model)) f('SDP-DASH-SQL-NAME', x.severity, rel, x.message, x.fix);
  }

  for (const [name, { rel, doc }] of Object.entries(app.charts)) {
    if (!CHART_TYPES.includes(doc.chartType)) f('SDP-DASH-CHART', 'error', rel, `chartType ${doc.chartType} is not one of ${CHART_TYPES.join(', ')}.`, 'Pick a listed chart type.');
    const pq = doc.pivotQuery ?? {};
    const q = app.queries[pq.query];
    if (!q) { f('SDP-DASH-CHART', 'error', rel, `pivotQuery.query ${pq.query} has no file in queries/.`, 'Point to an existing query.'); continue; }
    const attrs = q.doc.attributes ?? {};
    for (const d of [...(pq.rows ?? []), ...(pq.columns ?? [])]) {
      if (!(d.attribute in attrs)) f('SDP-DASH-CHART', 'error', rel, `dimension ${d.name} uses ${d.attribute}, not an attribute of query ${pq.query}.`, 'Use a declared query attribute.');
      else if (attrs[d.attribute]?.usableAsDimension === false) f('SDP-DASH-ATTR-FLAGS', 'error', rel, `dimension ${d.name} uses ${d.attribute}, which query ${pq.query} declares usableAsDimension: false.`, 'Set usableAsDimension: true on the query attribute, or use another attribute.');
    }
    if (!(pq.measures ?? []).length) f('SDP-DASH-CHART', 'error', rel, 'has no measure.', 'Add a measure (CNT on the record id counts records).');
    for (const m of pq.measures ?? []) {
      if (!(m.attribute in attrs)) f('SDP-DASH-CHART', 'error', rel, `measure ${m.name} uses ${m.attribute}, not an attribute of query ${pq.query}.`, 'Use a declared query attribute.');
      else if (attrs[m.attribute]?.usableAsMeasure === false) f('SDP-DASH-ATTR-FLAGS', 'error', rel, `measure ${m.name} uses ${m.attribute}, which query ${pq.query} declares usableAsMeasure: false.`, 'Set usableAsMeasure: true on the query attribute, or use another attribute.');
      if (m.aggregationType && !AGGREGATIONS.includes(m.aggregationType)) f('SDP-DASH-CHART', 'error', rel, `measure ${m.name} aggregationType ${m.aggregationType}.`, `Use one of ${AGGREGATIONS.join(', ')}.`);
      // A count formats with the measure's own format, not the attribute's (field report: 41.00).
      if (m.aggregationType === 'CNT' && m.format?.decimalPlaces !== 0) f('SDP-DASH-COUNT-FORMAT', 'info', rel, `measure ${m.name} counts ${m.attribute} without format.decimalPlaces: 0 on the measure.`, 'Add format: {decimalPlaces: 0} to the measure (sdp-dashboards › query-attributes).');
      if (['SUM', 'AVG'].includes(m.aggregationType) && attrs[m.attribute]?.dataType && attrs[m.attribute].dataType !== 'NUMBER') f('SDP-DASH-CHART', 'error', rel, `measure ${m.name} applies ${m.aggregationType} to ${attrs[m.attribute].dataType} attribute ${m.attribute}.`, 'Use CNT, or a NUMBER attribute.');
    }
    for (const p of pq.additionalParameters ?? []) {
      if (typeof p !== 'string') f('SDP-DASH-PARAMETER', 'error', rel, 'additionalParameters must list attribute names as plain strings.', 'Write - <attribute name>.');
      else if (!(p in attrs)) f('SDP-DASH-PARAMETER', 'error', rel, `additionalParameters lists ${p}, not an attribute of query ${pq.query}.`, 'Use a declared query attribute.');
    }
    checkFilters(doc.filters, attrs, rel, '', pq.query);
  }

  for (const [name, { rel, doc }] of Object.entries(app.dashboards)) {
    const items = new Map();
    const tabs = new Set();
    for (const tab of doc.tabs ?? []) {
      if (!IDENT.test(String(tab.name ?? ''))) f('SDP-DASH-NAME', 'error', rel, `tab ${tab.name} must be an identifier (a form embeds it by name).`, 'Use letters, digits and underscores.');
      if (tabs.has(tab.name)) f('SDP-DASH-NAME', 'error', rel, `two tabs are named ${tab.name}.`, 'Give each tab a unique name.');
      tabs.add(tab.name);
      const content = tab.content ?? [];
      if (content.length > 10) f('SDP-DASH-LAYOUT', 'warning', rel, `tab ${tab.name} has ${content.length} items; past about 10, nobody reads them all.`, 'Split the tab: one tab per question.');
      for (const it of content) {
        if (items.has(it.name)) f('SDP-DASH-NAME', 'error', rel, `two items are named ${it.name}; slicers and parameters target items by name.`, 'Give each item a unique name in the dashboard.');
        items.set(it.name, it);
        if (!Number.isInteger(it.cells) || it.cells < 1 || it.cells > 12) f('SDP-DASH-LAYOUT', 'error', rel, `item ${it.name} has cells ${it.cells}; the grid has 12 columns.`, 'Use 1 to 12.');
        if (it.type === 'CHART' && !app.charts[it.chart]) f('SDP-DASH-CHART', 'error', rel, `item ${it.name} shows chart ${it.chart}, which has no file in charts/.`, 'Point to an existing chart.');
        else if (it.type === 'CHART') {
          const query = app.charts[it.chart].doc?.pivotQuery?.query;
          if (app.queries[query]) checkFilters(it.filters, app.queries[query].doc.attributes ?? {}, rel, `item ${it.name} `, query);
        }
      }
    }
    const target = (where, t) => {
      const it = items.get(t.dashboardChartName);
      if (!it || it.type !== 'CHART') return f('SDP-DASH-PARAMETER', 'error', rel, `${where} targets ${t.dashboardChartName}, which is not a chart item of this dashboard.`, 'Target an item name (not a chart name).');
      const params = chartParameters(app.charts[it.chart]?.doc);
      if (!params.has(t.queryAttribute)) f('SDP-DASH-PARAMETER', 'error', rel, `${where} filters ${it.name} on ${t.queryAttribute}, which is neither a dimension of chart ${it.chart} nor in its additionalParameters.`, `Add ${t.queryAttribute} to the chart's pivotQuery.additionalParameters.`);
    };
    for (const tab of doc.tabs ?? []) for (const it of tab.content ?? []) if (it.type === 'SLICER') for (const t of it.appliesTo ?? []) target(`slicer ${it.name}`, t);
    for (const p of doc.parameters ?? []) {
      if (!IDENT.test(String(p.name ?? ''))) f('SDP-DASH-PARAMETER', 'error', rel, `parameter ${p.name} must be an identifier: the data product passes it by name.`, 'Use letters, digits and underscores.');
      for (const t of p.appliesTo ?? []) target(`parameter ${p.name}`, t);
    }
  }

  for (const g of app.appInfo?.navigationDrawer?.groups ?? []) {
    for (const it of g.items ?? []) {
      const d = app.dashboards[it.dashboard];
      if (!d) { f('SDP-DASH-REF', 'error', 'app-info.yaml', `drawer item ${it.label} opens dashboard ${it.dashboard}, which has no file in dashboards/.`, 'Point to an existing dashboard.'); continue; }
      const names = new Set((d.doc.parameters ?? []).map(p => p.name));
      for (const a of it.dashboardArguments ?? []) if (!names.has(a.parameter)) f('SDP-DASH-REF', 'error', 'app-info.yaml', `drawer item ${it.label} passes ${a.parameter}, not a parameter of ${it.dashboard}.`, 'Declare the parameter in the dashboard, or remove the argument.');
    }
  }
  return { app: app.name, findings, ok: !findings.some(x => x.severity === 'error') };
}

// ---------------------------------------------------------------- references from the data product

// Resolves every dashboard name the SEML uses against `dashboards/<App>/` when it exists.
export function dashboardRefFindings(ws, dashboardsRoot) {
  const findings = [];
  const apps = new Map();
  const appOf = name => {
    if (!apps.has(name)) {
      const dir = path.join(dashboardsRoot, name);
      apps.set(name, fs.existsSync(dir) ? loadApp(dir) : null);
    }
    return apps.get(name);
  };
  const refs = [];
  for (const { file, doc } of ws.objects) {
    (function walk(o, where) {
      if (Array.isArray(o)) return o.forEach((x, i) => walk(x, `${where}[${i}]`));
      if (!o || typeof o !== 'object') return;
      if (['OpenDashboardAction', 'FormChart', 'FormDashboard'].includes(o._type) && o.dashboardApplication) refs.push({ file, where, o });
      for (const [k, v] of Object.entries(o)) if (v && typeof v === 'object') walk(v, `${where}.${k}`);
    })(doc, '$');
  }
  const f = (severity, r, message, fix) => findings.push({ ruleId: 'SDP-DASH-REF', severity, file: r.file, path: r.where, message, fix });
  for (const r of refs) {
    const { o } = r;
    const app = appOf(o.dashboardApplication);
    if (!app) { f('info', r, `${o._type} ${o._name} names dashboard application ${o.dashboardApplication}; there is no dashboards/${o.dashboardApplication}/ folder (at the project root or under resources/), so its names are unchecked.`, 'Keep the dashboard application as YAML next to src/ (sdp-dashboards).'); continue; }
    if (o._type === 'FormChart') {
      const chart = app.charts[o.chart];
      if (!chart) { f('error', r, `form chart ${o._name} shows chart ${o.chart}, which ${o.dashboardApplication} does not have: the chart area stays empty.`, 'Use a chart name from charts/.'); continue; }
      const params = chartParameters(chart.doc);
      for (const qa of o.queryAttributes ?? []) if (!params.has(qa._name)) f('error', r, `form chart ${o._name} passes ${qa._name}, which is not a parameter of chart ${o.chart}: the chart renders nothing, with no message.`, `Add ${qa._name} to the chart's additionalParameters (an identifier), or fix the name.`);
      continue;
    }
    const dash = app.dashboards[o.dashboard];
    if (!dash) { f('error', r, `${o._type} ${o._name} opens dashboard ${o.dashboard}, which ${o.dashboardApplication} does not have.`, 'Use a dashboard name from dashboards/.'); continue; }
    if (o._type === 'FormDashboard' && !(dash.doc.tabs ?? []).some(t => t.name === o.tab)) f('error', r, `form dashboard ${o._name} embeds tab ${o.tab}, which dashboard ${o.dashboard} does not have.`, 'Use a tab name of that dashboard.');
    const names = new Set((dash.doc.parameters ?? []).map(p => p.name));
    for (const p of o.parameters ?? []) if (!names.has(p._name)) f('error', r, `${o._type} ${o._name} passes ${p._name}, which is not a parameter of dashboard ${o.dashboard}.`, 'Declare it under the dashboard parameters, or fix the name.');
  }
  return findings;
}

// ---------------------------------------------------------------- pack

export function dashboardPack(appDir, out, ws) {
  const r = dashboardCheck(appDir, ws);
  if (!r.ok) return { ...r, packed: false };
  const app = loadApp(appDir);
  const entries = [];
  const metadata = app.metadata ? fs.readFileSync(path.join(app.dir, '.metadata.yaml')) : Buffer.from(`version: 2025.1.10\napplicationName: ${app.name}\n`);
  entries.push({ name: '.metadata.yaml', data: metadata });
  for (const x of app.files.filter(x => !x.unknown && x.rel !== '.metadata.yaml')) entries.push({ name: x.rel, data: fs.readFileSync(path.join(app.dir, x.rel)) });
  const target = path.resolve(out ?? `${app.dir}.zip`);
  fs.writeFileSync(target, zip(entries));
  const archive = path.relative(process.cwd(), target);
  return { ...r, packed: true, archive, importCommand: `sem dm dashboards applications import ${app.name} -i ${archive}` };
}

// Rule catalogue for `rules` and RULES.md: what each finding of `dashboards check` means. The
// checks stay in this file; SDP-DASH-REF, also run by lint, is declared in rules/experience/.
const dashRule = (id, severity, title, why, fix, productAsk = 'docs') =>
  ({ id, domain: 'experience', severity, title, why, fix, skill: 'sdp-dashboards', productAsk, command: 'dashboards check' });
// What the import should report itself instead of leaving it to the Issues page.
const ISSUES_ASK = 'The Dashboard Builder Issues report through the API and the CLI (in the import result, or a validate command), and a published YAML schema for dashboard applications.';
export const RULES = [
  dashRule('SDP-DASH-YAML', 'error', 'Dashboard file that is not valid YAML', 'The import refuses the application.', 'Fix the YAML.'),
  dashRule('SDP-DASH-NAME', 'error', 'Name that is not an identifier, or used twice', 'Applications, queries, charts, tabs and items are referenced by name: letters, digits and underscores, unique.', 'Rename it.'),
  dashRule('SDP-DASH-LAYOUT', 'error', 'File outside the application layout, or a crowded tab', 'Only app-info.yaml, .metadata.yaml and one .yaml per object in data-sources/, queries/, charts/ and dashboards/ are imported; a 12-column grid; past about 10 items a tab is not read.', 'Move or delete the file; split the tab.'),
  dashRule('SDP-DASH-DATASOURCE', 'error', 'Data source without its platform datasource', 'The query has nothing to run on.', 'Name the platform datasource of the data location (not the data location name).'),
  dashRule('SDP-DASH-QUERY', 'error', 'Query without SQL, with a trailing semicolon or an unknown data source', 'The query editor refuses it.', 'Write one SELECT without a trailing semicolon, on an existing data source.'),
  dashRule('SDP-DASH-ATTRIBUTE', 'error', 'Query column and attribute that do not match', 'Each column must be declared under attributes with the same spelling and case, with a supported dataType.', 'Alias the column exactly as the attribute.'),
  dashRule('SDP-DASH-ACTION', 'error', 'Query action with an unknown variable or a raw brace', 'The server rejects the request.', 'Use declared attributes; encode { and } as %7B and %7D.'),
  dashRule('SDP-DASH-ATTR-FLAGS', 'error', 'Query attribute without its flags, or a chart using an attribute its flags exclude', 'The import accepts an attribute without usableAsMeasure, usableAsDimension or usableAsTimeDimension, then the Issues report lists "Missing mandatory value in attributes.<Attr>.usableAsTimeDimension" and the charts on it do not display. The docs call usableAsTimeDimension "for future use", but the Issues report still requires it. A chart cannot use an attribute as a dimension or a measure its flags exclude. showInDrilldown and sortable, always present in exports, are a warning.', 'Declare usableAsMeasure, usableAsDimension, usableAsTimeDimension (true for DATE and DATETIME), showInDrilldown and sortable as true or false on every attribute.', ISSUES_ASK),
  dashRule('SDP-DASH-FILTER-OPERATOR', 'error', 'Chart or dashboard filter without an operator', 'The import accepts a filter without an operator, then the Issues report lists "Missing mandatory value in filters[0].operator". The docs do not list the operators: EQUALS and NOT_EQUALS are seen in exported applications, the other twelve (IN, NOT_IN, GT, GTE, LT, LTE, IS_NULL, IS_NOT_NULL, CONTAINS, DOES_NOT_CONTAIN, BEGINS_WITH, ENDS_WITH) are the Dashboard Builder\'s own list, not yet seen in an export. An operator outside that list, or a comparison without a value, is a warning.', 'Write each filter as {attribute, operator, value}: operator EQUALS or another listed operator.', ISSUES_ASK),
  dashRule('SDP-DASH-SQL-NAME', 'error', 'SQL table or column the data product does not have', 'Table and column names come from the physical model: each entity kind has its own tables (a basic entity has gd_, ae_, sa_, gf_, gx_ and gh_, but no se_, sd_ or md_, and no publisher column such as b_pubid), and each table its own b_ columns (docs: Data tables, Data table columns). A wrong name fails at run time, in front of the user. A documented column on a table the docs do not list it for, an internal table and an empty master history are warnings.', 'Run `sdp-bridge dashboards catalog` for the tables and columns of each entity.', ISSUES_ASK),
  dashRule('SDP-DASH-CHART', 'error', 'Chart on an unknown query, attribute or chart type', 'The chart renders empty or fails.', 'Point to declared queries and attributes, use a listed chart type and a numeric measure for SUM and AVG.'),
  dashRule('SDP-DASH-COUNT-FORMAT', 'info', 'Count measure without an integer format', 'An aggregated measure is formatted by its own display properties (docs: create-chart, Measures), not by the query attribute\'s format: a field report saw a count shown as 41.00 with decimalPlaces: 0 on the attribute only. The YAML key, format.decimalPlaces on the measure, comes from the chart editor\'s YAML and is not in the docs yet.', 'Add format: {decimalPlaces: 0} to each CNT measure, then check the rendered tile.', ISSUES_ASK),
  dashRule('SDP-DASH-PARAMETER', 'error', 'Parameter or slicer that does not reach its chart', 'A parameter must be an identifier and target a chart item through a dimension or additionalParameters, or it filters nothing.', 'Target an item name and declare the attribute on the chart.'),
];
