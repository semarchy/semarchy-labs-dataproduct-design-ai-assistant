// Reading a data product: every .seml file of src/<DataProduct>, parsed and indexed, plus the
// small helpers that rules and commands share to navigate it.

import fs from 'node:fs';
import path from 'node:path';
import yaml from '../vendor/js-yaml.mjs';

// The folder as given when it exists from the working directory, else found under an ancestor
// of it: agents call the bridge from a sub-folder or a reset shell as often as from the project
// root. Unresolved, it stays as given so the error names it as the user wrote it.
export function resolveFolder(folder, cwd = process.cwd()) {
  if (typeof folder !== 'string' || !folder || path.isAbsolute(folder)) return folder;
  for (let d = cwd; ; d = path.dirname(d)) {
    if (fs.existsSync(path.join(d, folder))) return path.join(d, folder);
    if (path.dirname(d) === d) return folder;
  }
}

// The project folder (DESIGN.md, src/<DataProduct>, branding/, dashboards/) from any folder
// inside it; the working directory when none is found.
export function findProjectRoot(cwd = process.cwd()) {
  const hasProduct = d => {
    const src = path.join(d, 'src');
    if (!fs.existsSync(src) || !fs.statSync(src).isDirectory()) return false;
    return fs.readdirSync(src, { withFileTypes: true }).some(e => e.isDirectory()
      && fs.readdirSync(path.join(src, e.name)).some(n => n.endsWith('.DataProductProfile.seml')));
  };
  for (const test of [d => fs.existsSync(path.join(d, 'DESIGN.md')), hasProduct]) {
    for (let d = cwd; ; d = path.dirname(d)) {
      if (test(d)) return d;
      if (path.dirname(d) === d) break;
    }
  }
  return cwd;
}

// A non-model folder of the project (dashboards, branding, demo-data): at the root, else under
// resources/ (GL-WS-LAYOUT), else the root path it would have. Image libraries may also sit in
// resources/image-libraries/.
const RESOURCE_ALIASES = { branding: ['branding', 'resources/branding', 'resources/image-libraries'] };
export function resourceDir(projectRoot, name) {
  const candidates = RESOURCE_ALIASES[name] ?? [name, `resources/${name}`];
  for (const rel of candidates) {
    const p = path.join(projectRoot, rel);
    if (fs.existsSync(p) && fs.statSync(p).isDirectory()) return p;
  }
  return path.join(projectRoot, name);
}

export function loadWorkspace(folder) {
  if (!folder) throw new Error('missing --data-product-folder <src/DataProduct>');
  const dir = path.resolve(folder);
  if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) throw new Error(`not a folder: ${folder}`);
  const files = [];
  (function walk(d) {
    for (const name of fs.readdirSync(d).sort()) {
      const p = path.join(d, name);
      if (fs.statSync(p).isDirectory()) walk(p);
      else if (name.endsWith('.seml')) files.push(p);
    }
  })(dir);
  const objects = [];
  const parseErrors = [];
  for (const f of files) {
    try {
      const doc = yaml.load(fs.readFileSync(f, 'utf8'));
      if (doc && typeof doc === 'object') objects.push({ file: path.relative(process.cwd(), f), doc });
    } catch (e) {
      parseErrors.push({ ruleId: 'SDP-YAML-PARSE', severity: 'error', file: path.relative(process.cwd(), f), message: e.message.split('\n')[0] });
    }
  }
  const byFqn = new Map();
  const byType = new Map();
  for (const o of objects) {
    const { _package, _name, _type } = o.doc;
    if (_package && _name) byFqn.set(`${_package}.${_name}`, o);
    if (!byType.has(_type)) byType.set(_type, []);
    byType.get(_type).push(o);
  }
  const profile = (byType.get('DataProductProfile') ?? [])[0] ?? null;
  const legacyModel = (byType.get('Model') ?? [])[0] ?? null;
  // The project folder holding src/, branding/ and dashboards/.
  const projectRoot = path.dirname(path.dirname(dir));
  return { dir, projectRoot, files, objects, byFqn, byType, profile, legacyModel, parseErrors };
}

export const all = (ws, type) => ws.byType.get(type) ?? [];

export const short = fqn => (fqn ?? '').split('.').pop() || null;

export function entityOf(ws, fqn) {
  const o = ws.byFqn.get(fqn);
  return o && o.doc._type === 'Entity' ? o.doc : null;
}

// Calls fn(key, value) for every property, at any depth.
export function walkObj(o, fn) {
  if (Array.isArray(o)) o.forEach(x => walkObj(x, fn));
  else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) { fn(k, v); walkObj(v, fn); }
}

// Calls fn(jsonPath, value) for every scalar, at any depth.
export function walkPath(o, where, fn) {
  if (Array.isArray(o)) o.forEach((x, i) => walkPath(x, `${where}[${i}]`, fn));
  else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) walkPath(v, `${where}.${k}`, fn);
  else fn(where, o);
}

// Every role name the data product uses, with where it is used.
export function collectRoles(ws) {
  const roles = [];
  const add = (role, file, where) => { if (role && typeof role === 'string') roles.push({ role, file, where }); };
  for (const { file, doc } of all(ws, 'DataProductPrivGrant')) add(doc.roleName, file, 'roleName');
  for (const { file, doc } of all(ws, 'Workflow')) {
    add(doc.workflowAdminRole, file, 'workflowAdminRole');
    walkObj(doc, (k, v) => {
      if (['initiatorRequiredRole', 'assigneeRequiredRole', 'requiredRoleName', 'requiredRole', 'toRole'].includes(k)) add(v, file, k);
    });
  }
  for (const { file, doc } of all(ws, 'Application')) {
    // historyBrowsingRequiredRole, lineageRequiredRoleName, dashboardRequiredRoleName, dataAdminRole…
    walkObj(doc, (k, v) => { if (/RequiredRole(Name)?$|^requiredRole|^dataAdminRole$/.test(k) && v) add(v, file, k); });
  }
  return roles;
}

export const TEXT_TYPES = new Set(['String', 'LongText']);

// The built-in type behind an attribute: a list of values is a String, a user-defined type its base.
export function attributeType(ws, entityDoc, attrName) {
  const a = (entityDoc?.attributes ?? []).find(x => x._name === attrName);
  if (!a) return undefined;
  const t = a.dataType;
  const target = ws.byFqn.get(t);
  if (!target) return t;
  if (target.doc._type === 'LOVType') return 'String';
  if (target.doc._type === 'UserDefinedType') return target.doc.dataType;
  return target.doc._type; // ComplexType
}

// Splits "a DESC, f(b, c) ASC" on its top-level commas.
export function splitTopLevel(expr) {
  const parts = []; let depth = 0; let cur = ''; let quote = false;
  for (const ch of expr) {
    if (ch === "'") quote = !quote;
    if (!quote && ch === '(') depth++;
    if (!quote && ch === ')') depth--;
    if (!quote && depth === 0 && ch === ',') { parts.push(cur.trim()); cur = ''; } else cur += ch;
  }
  if (cur.trim()) parts.push(cur.trim());
  return parts;
}

export function formElementNames(formDoc) {
  const names = new Set();
  walkObj(formDoc?.formTabs ?? [], (k, v) => { if (k === '_name' && typeof v === 'string') names.add(v); });
  return names;
}
