// `sdp-bridge apply <bundle.yaml>`: writes many SEML objects in one step.
//
// A bundle is a multi-document YAML file: one SEML object per document, separated by `---`.
// Each object goes to the path its own keys define:
//   src/<DataProduct>/<_package segments after the first>/<_name>.<_type>.seml
// The text of each document is written as is (comments and layout kept). This is not a
// generator: the agent still writes every object; the helper only files them, which saves one
// tool call per file. Sunset: when `sem-design data-product generate` covers the patterns (P3).
//
// With `merge`, a document whose file exists is a patch, merged into the file (see mergeSeml);
// a document whose file does not exist is created as is.
//
// Writes hold <project>/.sdp/apply.lock (bridge/lock.mjs), so two agents applying at the same
// time take turns instead of merging into the same file at once.

import fs from 'node:fs';
import path from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import yaml from './vendor/js-yaml.mjs';
import { acquire, holderText, lockFile } from './bridge/lock.mjs';

const NAME = /^[A-Za-z][A-Za-z0-9_]*$/;
const DIRECTIVES = ['_delete', '_before', '_after', '_rename'];

export function splitBundle(text) {
  const docs = [];
  let cur = [], start = 1;
  text.split('\n').forEach((line, i) => {
    if (/^---\s*$/.test(line)) { docs.push({ text: cur.join('\n'), line: start }); cur = []; start = i + 2; }
    else cur.push(line);
  });
  docs.push({ text: cur.join('\n'), line: start });
  return docs.filter(d => !d.text.split('\n').every(l => /^\s*(#.*)?$/.test(l)));
}

// ---------------------------------------------------------------- merge
// A patch names only what changes:
// - a mapping is merged key by key; `key: null` removes the key;
// - a list whose items all carry `_name` (form tabs, sections, fields, transitions, steps…) is
//   merged item by item on `_name`: a named item is merged into the item of that name, a new
//   name is added at the end, `_delete: true` removes the item (already gone: a note, so a
//   bundle can be applied again after a failed build), `_before: <name>` or
//   `_after: <name>` places the item next to a sibling, `_rename: <new name>` renames it in
//   place (refused when a sibling has the new name; already renamed: a note);
// - any other list (LOV values, columns without names, expressions) replaces the list;
// - an item whose `_type` differs from the existing one replaces it.
// A list that a merge empties or shortens other than by `_delete` (a replacing list, `key: null`)
// is a warning naming the items that go: actions or columns lost that way still build green.
// The path to a nested item repeats only the `_name` of each parent.
// The comment block that opens the file is kept; comments inside the object are not.
// CORE schema: dates and other YAML 1.1 lookalikes stay strings, and dump quotes them back.

const isMap = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const named = list => list.length > 0 && list.every(x => isMap(x) && typeof x._name === 'string');

function strip(v) {
  if (Array.isArray(v)) return v.map(strip);
  if (!isMap(v)) return v;
  return Object.fromEntries(Object.entries(v).filter(([k]) => !DIRECTIVES.includes(k)).map(([k, x]) => [k, strip(x)]));
}

export function hasDirectives(v) {
  if (Array.isArray(v)) return v.some(hasDirectives);
  return isMap(v) && Object.entries(v).some(([k, x]) => DIRECTIVES.includes(k) || hasDirectives(x));
}

function mergeValue(target, patch, at, errors, notes, warnings = []) {
  if (isMap(target) && isMap(patch)) {
    if ('_rename' in patch) errors.push(`${at}: _rename works only on an item of a list of named items (tabs, sections, fields…); to rename an object, write it under its new name and remove the old file`);
    if (patch._type && target._type && patch._type !== target._type) {
      if (hasDirectives(patch)) errors.push(`${at}: _type changes from ${target._type} to ${patch._type}, so the item is replaced: write it in full, without _delete/_before/_after/_rename`);
      return strip(patch);
    }
    const out = { ...target };
    for (const [k, v] of Object.entries(patch)) {
      if (DIRECTIVES.includes(k)) continue;
      if (v === null) { shrunk(target[k], [], `${at}.${k}`, warnings); delete out[k]; }
      else out[k] = k in target ? mergeValue(target[k], v, `${at}.${k}`, errors, notes, warnings) : newValue(v, `${at}.${k}`, errors);
    }
    return out;
  }
  if (Array.isArray(target) && Array.isArray(patch) && named(target) && named(patch)) return mergeList(target, patch, at, errors, notes, warnings);
  const value = newValue(patch, at, errors);
  shrunk(target, value, at, warnings);
  return value;
}

// An item as a reader would name it: its _name, else the attribute or code it is about.
const itemLabel = x => isMap(x) ? String(x._name ?? x.attributeName ?? x.attribute ?? x.code ?? x.value ?? x._type ?? JSON.stringify(x).slice(0, 40)) : JSON.stringify(x);

// A list replaced by a shorter one (or removed): name what disappears.
function shrunk(before, after, at, warnings) {
  if (!Array.isArray(before) || !before.length || (Array.isArray(after) && after.length >= before.length)) return;
  const kept = new Set((Array.isArray(after) ? after : []).map(itemLabel));
  const gone = before.map(itemLabel).filter(l => !kept.has(l));
  const n = before.length - (Array.isArray(after) ? after.length : 0);
  warnings.push(`${at}: ${Array.isArray(after) && after.length ? `the list goes from ${before.length} to ${after.length} item(s)` : 'the list is emptied'}; ${n} item(s) disappear${gone.length ? `: ${gone.join(', ')}` : ''}. Patch named items one by one (_delete for those that must go), or restore the list.`);
}

// A value with nothing to merge into: written as given, without directives to act on.
function newValue(v, at, errors) {
  if (Array.isArray(v) && v.some(x => isMap(x) && x._delete === true)) errors.push(`${at}: _delete in a list that does not exist yet`);
  if (Array.isArray(v) && v.some(x => isMap(x) && '_rename' in x)) errors.push(`${at}: _rename in a list that does not exist yet`);
  return strip(v);
}

function mergeList(target, patch, at, errors, notes, warnings) {
  const out = target.slice();
  const typed = target.every(x => x._type);
  for (const item of patch) {
    const where = `${at}[${item._name}]`;
    let idx = out.findIndex(x => x._name === item._name);
    if (item._delete === true) {
      if ('_rename' in item) { errors.push(`${where}: _delete and _rename together: keep one`); continue; }
      if (idx < 0) notes.push(`${where}: already absent, nothing to delete`);
      else out.splice(idx, 1);
      continue;
    }
    let it = item;
    if ('_rename' in item) {
      // Renamed in place: same position, same content, plus whatever else the patch changes.
      const to = item._rename;
      if (typeof to !== 'string' || !NAME.test(to)) { errors.push(`${where}: _rename takes the new name (letters, digits and underscores)`); continue; }
      const clash = out.findIndex(x => x._name === to);
      if (idx >= 0 && clash >= 0 && clash !== idx) { errors.push(`${where}: cannot rename to ${to}: a sibling already has that name`); continue; }
      if (idx < 0) {
        if (clash < 0) { errors.push(`${where}: no item of that name to rename (existing: ${out.map(x => x._name).join(', ')})`); continue; }
        notes.push(`${where}: already renamed to ${to}`);
        idx = clash;
      }
      const { _rename, ...rest } = item;
      it = { ...rest, _name: to };
    }
    if (idx < 0 && typed && !item._type) {
      errors.push(`${where}: no item of that name (existing: ${out.map(x => x._name).join(', ')}); to add one, give its _type`);
      continue;
    }
    const value = idx < 0 ? newValue(it, where, errors) : mergeValue(out[idx], it, where, errors, notes, warnings);
    const anchor = item._before ?? item._after;
    if (anchor === undefined) { if (idx < 0) out.push(value); else out[idx] = value; continue; }
    if (idx >= 0) out.splice(idx, 1);
    const at2 = out.findIndex(x => x._name === anchor);
    if (at2 < 0) { errors.push(`${where}: no sibling named ${anchor} to place it ${item._before !== undefined ? 'before' : 'after'}`); continue; }
    out.splice(item._before !== undefined ? at2 : at2 + 1, 0, value);
  }
  return out;
}

export function mergeSeml(target, patch) {
  const errors = [], notes = [], warnings = [];
  const value = mergeValue(target, patch, `${target._type} ${target._name}`, errors, notes, warnings);
  return { value, errors, notes, warnings };
}

// The comment block that opens a file (why the object is shaped this way, who owns it): a merge
// writes it back above the merged values.
export function leadingComments(text) {
  const lines = text.split('\n');
  let n = 0;
  while (n < lines.length - 1 && /^[ \t]*(#.*)?\r?$/.test(lines[n])) n++;
  const block = lines.slice(0, n);
  return block.some(l => /^[ \t]*#/.test(l)) ? `${block.join('\n')}\n` : '';
}

// Keeps the file's list style (`key:\n- item` or `key:\n  - item`), so a merge diff shows only
// what changed.
export function dumpSeml(obj, like = '') {
  return yaml.dump(obj, { lineWidth: -1, noRefs: true, noArrayIndent: /^([ \t]*)[^\s#-][^\n]*:[ \t]*\n\1- /m.test(like) });
}

// ---------------------------------------------------------------- apply

// One writer at a time per project: a bundle waits up to lockWaitMs for another apply to finish,
// then is refused whole (nothing written). A dry run writes nothing and takes no lock.
export function applyBundle(bundleFile, dpFolder, { dryRun = false, noOverwrite = false, merge = false, lockWaitMs = 5000 } = {}) {
  const empty = () => ({ created: [], updated: [], unchanged: [], errors: [], ...(merge ? { merged: [], notes: [], warnings: [] } : {}) });
  if (dryRun) return applyUnlocked(bundleFile, dpFolder, { dryRun, noOverwrite, merge, results: empty() });
  const lock = acquire(lockFile(dpFolder, 'apply'), { staleMs: 60_000, waitMs: lockWaitMs, command: 'apply' });
  if (!lock.ok) {
    const results = empty();
    results.errors.push({ where: '.sdp/apply.lock', message: `another apply is writing to this data product, ${holderText(lock.holder)}; waited ${lockWaitMs / 1000} s, nothing written: apply again` });
    results.written = false;
    return results;
  }
  try { return applyUnlocked(bundleFile, dpFolder, { dryRun, noOverwrite, merge, results: empty() }); }
  finally { lock.release(); }
}

function applyUnlocked(bundleFile, dpFolder, { dryRun, noOverwrite, merge, results }) {
  const root = path.resolve(dpFolder);
  const dpName = path.basename(root);
  const seen = new Set();
  const writes = [];
  for (const d of splitBundle(fs.readFileSync(bundleFile, 'utf8'))) {
    const where = `${path.basename(bundleFile)}:${d.line}`;
    let obj;
    try { obj = yaml.load(d.text, { schema: yaml.CORE_SCHEMA }); } catch (e) { results.errors.push({ where, message: `YAML error: ${e.message.split('\n')[0]}` }); continue; }
    const { _package: pkg, _type: type, _name: name } = obj ?? {};
    if (!pkg || !type || !name) { results.errors.push({ where, message: 'each document needs _package, _type and _name' }); continue; }
    const segs = String(pkg).split('.');
    if (segs[0] !== dpName) { results.errors.push({ where, message: `_package ${pkg} does not start with the data product folder name ${dpName}` }); continue; }
    if (![...segs, name, type].every(s => NAME.test(s))) { results.errors.push({ where, message: `${pkg}.${name} (${type}): names must be letters, digits and underscores` }); continue; }
    const file = path.join(root, ...segs.slice(1), `${name}.${type}.seml`);
    const rel = path.relative(process.cwd(), file);
    if (seen.has(file)) { results.errors.push({ where, message: `${rel} appears twice in the bundle` }); continue; }
    seen.add(file);
    const exists = fs.existsSync(file);
    if (hasDirectives(obj) && !(merge && exists)) {
      results.errors.push({ where, message: merge ? `${rel} does not exist: _delete, _before, _after and _rename need an existing object (check _package and _name)` : `_delete, _before, _after and _rename work only with --merge` });
      continue;
    }
    let body = d.text.replace(/^\s*\n/, '').replace(/\s*$/, '\n');
    if (merge && exists) {
      const current = fs.readFileSync(file, 'utf8');
      let target;
      try { target = yaml.load(current, { schema: yaml.CORE_SCHEMA }); } catch (e) { results.errors.push({ where, message: `${rel} does not parse, so nothing can be merged into it: ${e.message.split('\n')[0]}` }); continue; }
      const m = mergeSeml(target, obj);
      if (m.errors.length) { for (const message of m.errors) results.errors.push({ where, message }); continue; }
      for (const message of m.notes) results.notes.push({ where, message });
      for (const message of m.warnings) results.warnings.push({ where, message });
      if (isDeepStrictEqual(m.value, target)) { results.unchanged.push(rel); continue; }
      body = leadingComments(current) + dumpSeml(m.value, current);
      results.updated.push(rel);
      results.merged.push(rel);
    } else if (exists) {
      if (fs.readFileSync(file, 'utf8') === body) { results.unchanged.push(rel); continue; }
      if (noOverwrite) { results.errors.push({ where, message: `${rel} exists (--no-overwrite)` }); continue; }
      results.updated.push(rel);
    } else results.created.push(rel);
    writes.push([file, body]);
  }
  // All or nothing: a bundle with one bad document writes no file.
  results.written = !dryRun && results.errors.length === 0;
  if (results.written) for (const [file, body] of writes) { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, body); }
  return results;
}
