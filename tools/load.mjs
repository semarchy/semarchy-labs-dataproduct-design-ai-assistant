// load check: a REST load payload (JSON) read against the data product, offline. It checks only
// the format rules the platform enforced on a sandbox load, one rejection at a time; it does not
// assume the full request skeleton. Records are found by entity name: any array of objects under
// a key that names an entity of the model, outside persistOptions. The top-level jobName is
// checked against the model's certification jobs.
// Sunset: `sem dm data-locations loads create` validating its payload (product ask: sem loads).

import fs from 'node:fs';
import path from 'node:path';
import { all, attributeType, short } from './bridge/workspace.mjs';

const TZ = /(Z|[+-]\d{2}:?\d{2})$/;
// The JSON type each datatype is sent as. Binary and Vector are not checked.
// Jobs the platform generates at deployment, absent from the SEML: a stepper without modelJob
// (DAJ_<Stepper>), duplicates management (DUJ_<Entity>), deletion (DDJ_<Entity>).
const GENERATED = { DAJ: 'a stepper', DUJ: 'duplicates management', DDJ: 'deletion' };
// Request keys: the top level of the runtime-validated example, and the persistOptions keys
// (field report: defaultPublisherId at the top level answered 400 "Unrecognized properties").
const REQUEST_KEYS = new Set(['action', 'programName', 'loadDescription', 'jobName', 'persistOptions', 'persistRecords']);
const PERSIST_OPTION_KEYS = new Set(['defaultPublisherId', 'missingIdBehavior', 'persistMode', 'responsePayload', 'optionsPerEntity']);

function model(ws) {
  const entities = new Map();
  for (const { doc } of all(ws, 'Entity')) {
    const fqn = `${doc._package}.${doc._name}`;
    entities.set(doc._name, { fqn, doc, type: doc.entityType, refs: new Map(), parents: new Map() });
  }
  const byFqn = new Map([...entities.values()].map(e => [e.fqn, e]));
  for (const { doc } of all(ws, 'Reference')) {
    const from = byFqn.get(doc.fromEntity);
    const to = byFqn.get(doc.toEntity);
    if (from && doc.toRoleName) { from.refs.set(doc.toRoleName, to?.type ?? null); from.parents.set(doc.toRoleName, to ?? null); }
  }
  return entities;
}

// Base type and length of an attribute (or a complex attribute's part), through user-defined types.
function valueSpec(ws, attrs, name) {
  const a = (attrs ?? []).find(x => x._name === name);
  if (!a) return null;
  const target = ws.byFqn.get(a.dataType)?.doc;
  if (target?._type === 'UserDefinedType') return { type: target.dataType, length: target.length ?? a.length };
  if (target) return null; // list of values or complex type: checked elsewhere
  return { type: a.dataType, length: a.length };
}

const INTEGER = /^-?\d+$/;
const DECIMAL = /^-?\d+(\.\d+)?$/;
function valueProblem(spec, value) {
  if (!spec || value === null || value === undefined) return null;
  if (spec.type === 'Integer' || spec.type === 'LongInteger') {
    if (Number.isInteger(value)) return null;
    // A field report: "1" for a LongInteger key was refused ("expecting LONG_INTEGER but got
    // [1]"), and so was every FID_ toward a parent with such a key.
    if (typeof value === 'string' && INTEGER.test(value)) return `is a string; ${spec.type} takes a JSON number (${value}, without quotes)`;
    return `expects a whole number (${spec.type})`;
  }
  if (spec.type === 'Decimal') {
    if (typeof value === 'number' || (typeof value === 'string' && DECIMAL.test(value))) return null;
    return 'expects a number (Decimal)';
  }
  if (spec.type === 'String' && typeof value === 'string' && spec.length && value.length > spec.length) {
    return `is ${value.length} characters long; the attribute holds ${spec.length}`;
  }
  return null;
}

// The key attribute of an entity and its datatype.
function keyOf(ws, entity) {
  const name = String(entity?.doc.primaryKey ?? '').split('.').pop();
  return { name, spec: name ? valueSpec(ws, entity.doc.attributes, name) : null };
}

function complexParts(ws, entity, name) {
  if (attributeType(ws, entity.doc, name) !== 'ComplexType') return null;
  const a = entity.doc.attributes.find(x => x._name === name);
  return new Set((ws.byFqn.get(a.dataType)?.doc.attributes ?? []).map(x => x._name));
}

// The job of the load: the entities each certification job certifies, by entity name.
function jobFindings(ws, payload, loaded, entities, f) {
  const names = new Map([...entities.values()].map(e => [e.fqn, e.doc._name]));
  const jobs = new Map(all(ws, 'CertificationJob').map(({ doc }) => [doc._name, new Set((doc.modelTasks ?? []).map(t => names.get(t.entity) ?? t.entity))]));
  const fitting = [...jobs].filter(([, set]) => loaded.every(n => set.has(n))).map(([name]) => name);
  const fix = fitting.length ? `Use ${fitting.join(' or ')}: it certifies ${loaded.join(', ')}.` : `Add an integration job that certifies ${loaded.join(', ')} in dependency order (sdp-certification-jobs, SDP-JOB-INTEGRATION), or split the payload by job.`;
  const name = payload.jobName;
  if (name === undefined) {
    if (payload.action === 'CREATE_LOAD_AND_SUBMIT') f('SDP-LOAD-JOB', 'error', '$', 'CREATE_LOAD_AND_SUBMIT without jobName: the API requires the job that certifies the load.', fix);
    return;
  }
  if (typeof name !== 'string' || !name) { f('SDP-LOAD-JOB', 'error', '$.jobName', 'jobName must name a certification job.', fix); return; }
  const tasks = jobs.get(name);
  if (tasks) {
    const missing = loaded.filter(n => !tasks.has(n));
    if (missing.length) f('SDP-LOAD-JOB', 'error', '$.jobName', `${name} has no task for ${missing.join(', ')}: a job certifies only the entities in its tasks.`, fix);
    return;
  }
  const m = name.match(/^(DAJ|DUJ|DDJ)_(\w+)$/);
  if (!m) { f('SDP-LOAD-JOB', 'error', '$.jobName', `${name} is not a certification job of the data product.`, fix); return; }
  const [, prefix, suffix] = m;
  const stepper = prefix === 'DAJ' ? all(ws, 'Stepper').find(({ doc }) => doc._name === suffix)?.doc : null;
  const own = prefix === 'DAJ' ? names.get(stepper?.entity) ?? null : (entities.has(suffix) ? suffix : null);
  const others = loaded.filter(n => n !== own);
  const generated = `${name} is the job the platform generates for ${GENERATED[prefix]}`;
  if (stepper?.modelJob) {
    f('SDP-LOAD-JOB', 'error', '$.jobName', `Stepper ${suffix} names its job (${short(stepper.modelJob)}), so no ${name} is generated.`, fix);
  } else if (!own) {
    f('SDP-LOAD-JOB', 'error', '$.jobName', `${generated}, and no ${prefix === 'DAJ' ? 'stepper' : 'entity'} of the data product is named ${suffix}.`, fix);
  } else if (others.length) {
    f('SDP-LOAD-JOB', 'error', '$.jobName', `${generated}: it certifies ${own} only, not ${others.join(', ')}.`, fix);
  } else {
    f('SDP-LOAD-JOB', 'warning', '$.jobName', `${generated}: it certifies ${own}, but a load belongs to an integration job of the data product.`, fix);
  }
}

export function loadCheck(file, ws) {
  const findings = [];
  const rel = path.relative(process.cwd(), path.resolve(file));
  const f = (ruleId, severity, where, message, fix) => findings.push({ ruleId, severity, file: rel, path: where, message, fix });
  let payload;
  try { payload = JSON.parse(fs.readFileSync(file, 'utf8')); }
  catch (e) {
    f('SDP-LOAD-ENTITY', 'error', '$', `Not a JSON payload: ${e.message.split('\n')[0]}`, 'Write the load request as JSON.');
    return { ok: false, entities: {}, findings };
  }
  const entities = model(ws);

  // Top-level keys: the API refuses a property it does not know, and the whole request with it.
  if (payload && typeof payload === 'object' && !Array.isArray(payload)) {
    for (const k of Object.keys(payload)) {
      if (PERSIST_OPTION_KEYS.has(k)) f('SDP-LOAD-REQUEST-KEY', 'error', `$.${k}`, `${k} belongs under persistOptions: at the top level the API answers 400 (Unrecognized properties).`, `Move it to persistOptions.${k}.`);
      else if (!REQUEST_KEYS.has(k) && !entities.has(k)) f('SDP-LOAD-REQUEST-KEY', 'warning', `$.${k}`, `${k} is not a key of the validated request (${[...REQUEST_KEYS].join(', ')}): the API refuses properties it does not know.`, 'Remove it, or check it in the create-load reference before sending.');
    }
  }

  // Records: arrays of objects under an entity name, outside persistOptions.
  const records = new Map();
  (function walk(o, where) {
    if (!o || typeof o !== 'object') return;
    for (const [k, v] of Object.entries(o)) {
      const p = Array.isArray(o) ? `${where}[${k}]` : `${where}.${k}`;
      if (k === 'persistOptions') continue;
      if (!Array.isArray(o) && entities.has(k) && Array.isArray(v) && v.every(r => r && typeof r === 'object' && !Array.isArray(r))) {
        records.set(k, { where: p, list: v });
      } else walk(v, p);
    }
  })(payload, '$');
  if (payload.persistRecords && typeof payload.persistRecords === 'object' && !Array.isArray(payload.persistRecords)) {
    for (const k of Object.keys(payload.persistRecords)) {
      if (!entities.has(k)) f('SDP-LOAD-ENTITY', 'error', `$.persistRecords.${k}`, `${k} is not an entity of the data product.`, `Use an entity name: ${[...entities.keys()].join(', ')}.`);
    }
  }
  if (!records.size) f('SDP-LOAD-ENTITY', 'error', '$', 'No records found: no array of records sits under an entity name.', 'Group the records of each entity under its name.');

  // 3.1 optionsPerEntity names every loaded entity.
  const opts = payload.persistOptions?.optionsPerEntity;
  const named = new Set();
  (function collect(o) {
    if (typeof o === 'string') named.add(o);
    else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) { if (!Array.isArray(o)) named.add(k); collect(v); }
  })(opts);
  for (const name of records.keys()) {
    if (!named.has(name)) f('SDP-LOAD-OPTIONS', 'error', '$.persistOptions.optionsPerEntity', `optionsPerEntity does not list ${name}: the load is refused ("optionsPerEntity is required").`, `Add ${name} to optionsPerEntity, with empty enrichers and validations if none apply.`);
  }

  // 3.8 the job names a certification job whose tasks cover every loaded entity.
  if (records.size) jobFindings(ws, payload, [...records.keys()], entities, f);

  const summary = {};
  for (const [name, { where, list }] of records) {
    const e = entities.get(name);
    summary[name] = list.length;
    const attrs = new Set((e.doc.attributes ?? []).map(a => a._name));
    list.forEach((rec, i) => {
      for (const [key, value] of Object.entries(rec)) {
        const at = `${where}[${i}].${key}`;
        // Source and publisher ids are strings, even when the entity key is a number.
        if (/^(SourceID|PublisherID)(_\w+)?$/.test(key) && value !== null && typeof value !== 'string') {
          f('SDP-LOAD-ID-STRING', 'error', at, `${key} is ${JSON.stringify(value)}: the API expects a string.`, `Write it as "${value}".`);
        }
        // 3.2 the publisher is the load's, never a record's.
        if (key === 'PublisherID') {
          if (e.type === 'BASIC') f('SDP-LOAD-PUBLISHER-FIELD', 'error', at, `${name} is a basic entity: PublisherID is refused in its records.`, 'Remove it; persistOptions.defaultPublisherId sets the publisher of the load.');
          continue;
        }
        if (key === 'SourceID') continue;
        // 3.4 parent references: SemQL names, never the FS_ / FP_ columns.
        let m;
        if ((m = key.match(/^F[SP]_(\w+)$/))) {
          f('SDP-LOAD-PARENT-KEY', 'error', at, `${key} is a SQL column name; the API takes SemQL names.`, `Write SourceID_${m[1]} and PublisherID_${m[1]} for a fuzzy-matched parent, FID_${m[1]} for a basic or ID-matched one.`);
          continue;
        }
        if ((m = key.match(/^(FID|SourceID|PublisherID)_(\w+)$/))) {
          const [, kind, role] = m;
          if (!e.refs.has(role)) { f('SDP-LOAD-ATTRIBUTE', 'error', at, `${name} has no reference role ${role}.`, `Use one of its roles: ${[...e.refs.keys()].join(', ') || 'none'}.`); continue; }
          const parent = e.refs.get(role);
          if (kind === 'FID' && parent === 'FUZZY_MATCHED') f('SDP-LOAD-PARENT-KEY', 'error', at, `${role} points at a fuzzy-matched entity: FID_${role} is refused.`, `Write SourceID_${role} and PublisherID_${role}.`);
          if (kind !== 'FID' && (parent === 'BASIC' || parent === 'ID_MATCHED')) f('SDP-LOAD-PARENT-KEY', 'error', at, `${role} points at ${parent === 'BASIC' ? 'a basic' : 'an ID-matched'} entity: ${key} is refused.`, `Write FID_${role} with the parent's key.`);
          if (kind === 'SourceID' && parent === 'FUZZY_MATCHED' && !(`PublisherID_${role}` in rec)) f('SDP-LOAD-PARENT-KEY', 'warning', at, `SourceID_${role} without PublisherID_${role}: the parent is not identified.`, `Add PublisherID_${role}.`);
          const pk = keyOf(ws, e.parents.get(role));
          if (kind === 'FID' && parent !== 'FUZZY_MATCHED') {
            const problem = valueProblem(pk.spec, value);
            if (problem) f('SDP-LOAD-VALUE', 'error', at, `${JSON.stringify(value)} ${problem} (the key ${pk.name} of the parent): the whole load is refused (400).`, 'Send the parent key with its own type.');
          }
          continue;
        }
        if (e.refs.has(key)) { f('SDP-LOAD-PARENT-KEY', 'error', at, `${key} is a reference role; the API takes its parent key, not the role.`, `Write FID_${key} (basic or ID-matched parent) or SourceID_${key} and PublisherID_${key} (fuzzy-matched parent).`); continue; }
        // 3.3 complex attributes as dotted keys.
        const [head, sub] = key.split('.', 2);
        const parts = complexParts(ws, e, head);
        if (parts) {
          if (sub === undefined) f('SDP-LOAD-COMPLEX', 'error', at, `${key} is a complex attribute: the API expects one dotted key per part.`, `Write ${[...parts].map(p => `"${head}.${p}"`).join(', ')}.`);
          else if (!parts.has(sub)) f('SDP-LOAD-ATTRIBUTE', 'error', at, `${head} has no part ${sub}.`, `Use one of ${[...parts].join(', ')}.`);
          else {
            const ct = ws.byFqn.get(e.doc.attributes.find(x => x._name === head).dataType)?.doc;
            const problem = valueProblem(valueSpec(ws, ct?.attributes, sub), value);
            if (problem) f('SDP-LOAD-VALUE', 'error', at, `${JSON.stringify(value)} ${problem}: the whole load is refused (400).`, 'Fix the value; the request is all or nothing.');
          }
          continue;
        }
        if (!attrs.has(key)) { f('SDP-LOAD-ATTRIBUTE', 'error', at, `${name} has no attribute ${key}.`, 'Use the attribute _name from the entity (case included).'); continue; }
        if (value && typeof value === 'object') { f('SDP-LOAD-COMPLEX', 'error', at, `${key} holds an object; only complex attributes have parts, written as dotted keys.`, 'Send a scalar value.'); continue; }
        // 3.6 a value of the wrong type, or longer than the attribute, refuses the whole request.
        const problem = valueProblem(valueSpec(ws, e.doc.attributes, key), value);
        if (problem) f('SDP-LOAD-VALUE', 'error', at, `${JSON.stringify(value)} ${problem}: the whole load is refused (400).`, 'Fix the value; the request is all or nothing.');
        // 3.5 a timestamp carries its time zone.
        if (attributeType(ws, e.doc, key) === 'Timestamp' && typeof value === 'string' && !TZ.test(value)) {
          f('SDP-LOAD-TIMESTAMP', 'error', at, `${value} has no time zone: the platform cannot parse it as a timestamp.`, 'Write it as 2025-07-02T10:00:00.000Z (plain dates are fine for Date attributes).');
        }
      }
    });
  }
  return { ok: !findings.some(x => x.severity === 'error'), entities: summary, findings };
}

// Rule catalogue for `rules` and RULES.md. The checks stay in this file.
const loadRule = (id, severity, title, why, fix) =>
  ({ id, domain: 'operations', severity, title, why, fix, skill: 'sdp-demo-data', productAsk: 'sem loads create validating its payload; one worked example per parent type in the API reference', command: 'load check' });
export const RULES = [
  loadRule('SDP-LOAD-ENTITY', 'error', 'Payload records that name no entity', 'Records grouped under a name the data product does not have are refused, and a payload without records loads nothing.', 'Group the records of each entity under its exact name.'),
  loadRule('SDP-LOAD-REQUEST-KEY', 'error', 'Request key at the wrong level or unknown', 'The API refuses a request with a property it does not know (400, "Unrecognized properties"). A field run put defaultPublisherId at the top level instead of under persistOptions and the load was refused.', 'Put defaultPublisherId, missingIdBehavior, persistMode, responsePayload and optionsPerEntity under persistOptions; keep the top level to action, programName, loadDescription, jobName, persistOptions and persistRecords.'),
  loadRule('SDP-LOAD-OPTIONS', 'error', 'Loaded entity missing from optionsPerEntity', 'The platform refuses a load whose persistOptions.optionsPerEntity does not list every entity of the payload.', 'List every loaded entity, with empty enrichers and validations if none apply.'),
  loadRule('SDP-LOAD-PUBLISHER-FIELD', 'error', 'PublisherID in a basic record', 'Fuzzy-matched and ID-matched records may name their publisher; a basic entity has none, and a PublisherID key in its records is refused.', 'Remove PublisherID; persistOptions.defaultPublisherId sets the publisher of the load.'),
  loadRule('SDP-LOAD-COMPLEX', 'error', 'Complex attribute sent as one value or an object', 'The API takes a complex attribute as dotted keys (Address.Street, Address.City), not a nested object.', 'Write one dotted key per part.'),
  loadRule('SDP-LOAD-PARENT-KEY', 'error', 'Parent reference under the wrong name', 'The API takes SemQL names: SourceID_<Role> and PublisherID_<Role> for a fuzzy-matched parent, FID_<Role> with the parent key for a basic or ID-matched one; the FS_ and FP_ column names are refused.', 'Rename the key after the parent\'s entity type.'),
  loadRule('SDP-LOAD-ATTRIBUTE', 'error', 'Key that is not an attribute of the entity', 'The platform refuses a record with a key that is not one of the entity\'s attributes.', 'Use the attribute _name from the entity, case included.'),
  loadRule('SDP-LOAD-ID-STRING', 'error', 'Source or publisher id that is not a string', 'SourceID, PublisherID and their _<Role> forms are strings, even when the entity key is a number: the API refuses 1001 ("expecting STRING").', 'Quote the value: "1001".'),
  loadRule('SDP-LOAD-TIMESTAMP', 'error', 'Timestamp without a time zone', 'A timestamp without a zone cannot be parsed; plain dates are accepted.', 'Write 2025-07-02T10:00:00.000Z.'),
  loadRule('SDP-LOAD-VALUE', 'error', 'Value of the wrong type or too long', 'One text value in a numeric attribute, one string longer than the attribute (or its user-defined type), or (field report) a whole number sent as a string to an Integer or LongInteger attribute, a key or an FID_ toward it, makes the platform refuse the whole request with a 400; nothing is loaded.', 'Send numbers as JSON numbers, source ids as strings, and keep strings within the attribute length.'),
  loadRule('SDP-LOAD-JOB', 'error', 'Load without a job that certifies its entities', 'CREATE_LOAD_AND_SUBMIT requires jobName (API reference, create-load), and a job certifies only the entities in its tasks. The platform also generates jobs that are not in the SEML: DAJ_<Stepper> for a stepper without modelJob, DUJ_<Entity> for duplicates, DDJ_<Entity> for deletion (names from a read-only job listing on a sandbox; DAJ_ jobs also appear in the MCP guide\'s load history). Each certifies its own entity: a grouped load sent to a duplicates job was accepted and left the other entities empty (field report).', 'Name a CertificationJob whose tasks cover every entity of the payload (sdp-certification-jobs, SDP-JOB-INTEGRATION), or split the payload by job.'),
];
