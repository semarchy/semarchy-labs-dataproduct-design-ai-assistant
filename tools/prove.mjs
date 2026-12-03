// prove check / prove wait: read-only questions to the tenant around a deploy, through
// `sem … --read-only --json`. Nothing here writes to the tenant, and the session token that
// `sem auth token` returns is decoded in memory for the signed-in user's name and access type,
// never printed, logged or written.
//
//   prove check --data-location <DL> --data-product-folder src/<DP> [--profile <p>]
//     before a deploy and before a load: platform roles, data location state, image library,
//     and what the signed-in user can do (deploy, import, load, see the personas' screens)
//   prove wait --data-location <DL> [--since <iso-date>] [--timeout <s>] [--interval <s>] [--profile <p>]
//     after every deploy, whatever it printed: polls the data location until it is ready
//   prove plan --data-product-folder src/<DP> [--write] [--offline] [--profile <p>]
//     the platform objects the data product needs (roles, REST clients, image libraries,
//     dashboard applications), which of them the tenant lacks, and the command that creates each
//   prove datasources [--data-location <DL>] [--profile <p>]
//     which datasources can take a new data location, and why the others cannot
//
// Sunset: prove check → `sem-design data-product validate --target <tenant>` (P7) and a `sem`
// "who am I" read; prove wait → a deploy that waits for the real outcome instead of printing
// FAILED after a gateway timeout.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { unzip } from './zip.mjs';
import { all, collectRoles, short, resourceDir } from './bridge/workspace.mjs';
import { readDesign, parseDesign } from './bridge/design.mjs';

export const BUILTIN_ROLES = ['semarchyConnect', 'semarchyAdmin', 'semarchySystemAdmin'];
const BUILTIN_LIBRARIES = new Set(['mdi', 'default']);
// Data location statuses (data locations API reference): the deploy walks the transient ones.
const TRANSIENT = new Set(['MAINTENANCE', 'CREATING_REPO_OBJECTS', 'INSTALLING_STATIC_DDL', 'DEPLOYING_ME_AND_JOBS', 'INSTALL_JOB_RUNNING', 'UPGRADING']);
const FAILED = new Set(['INSTALL_JOB_FAILED', 'UPGRADE_FAILED', 'NEEDS_UPGRADE']);
const BATCH_RUNNING = new Set(['PENDING', 'RUNNING', 'SCHEDULED', 'SUSPENDED']);
// Platform privileges (role grants, dm-roles docs page) and what each one lets the user do.
const PRIVILEGES = [
  ['APP_MANAGEMENT', 'Application Management', 'deploy the data product', () => true],
  ['APP_DESIGN', 'Application Design', 'deploy, and import an image library', () => true],
  ['DASHBOARD_MANAGEMENT', 'Dashboard Management', 'import a dashboard application', ctx => fs.existsSync(resourceDir(ctx.projectRoot, 'dashboards'))],
];

// ---------------------------------------------------------------- reading `sem` output

// The first JSON value of a CLI output, whatever surrounds it: `sem` writes a status line
// ("REST API call successful") after the JSON, and a merged stream or a shell may add more.
// Tries each line that opens a JSON value, so a bracketed text line ("[profile] …") is skipped.
export function parseSemJson(text) {
  const s = String(text ?? '');
  for (const m of s.matchAll(/^[ \t]*([[{])/gm)) {
    const start = m.index + m[0].length - 1;
    let depth = 0, inString = false;
    for (let i = start; i < s.length; i++) {
      const c = s[i];
      if (inString) { if (c === '\\') i++; else if (c === '"') inString = false; }
      else if (c === '"') inString = true;
      else if (c === '[' || c === '{') depth++;
      else if ((c === ']' || c === '}') && --depth === 0) {
        try { return JSON.parse(s.slice(start, i + 1)); } catch { break; }
      }
    }
  }
  throw new Error('no JSON value in the output');
}

// One read-only `sem` call. `run` is sdp-bridge's spawn helper ({ found, status, out }).
function semRead(run, args, profile) {
  const r = run('sem', [...args, '--read-only', '--json', ...(profile ? ['-p', profile] : [])]);
  if (!r.found) return { found: false };
  let json = null;
  try { json = parseSemJson(r.out); } catch { /* left null */ }
  const httpStatus = Number(r.out.match(/StatusCode\s*=\s*(\d{3})/)?.[1]) || null;
  const error = r.status !== 0 || json?.error
    ? (json?.error?.errorMessage ?? r.out.split('\n').map(l => l.trim()).filter(Boolean).pop() ?? `exit ${r.status}`).slice(0, 300)
    : null;
  return { found: true, json: error ? null : json, error, httpStatus };
}

// The signed-in user, from the session token's claims, and the Data Management access type the
// token carries (DM Admin → semarchyAdmin, DM User → semarchyConnect: dm-roles docs page; the
// token lists the access types among its realm roles, observed on a SaaS sandbox, sem 1.0.2).
export function signedInUser(run, profile) {
  const r = run('sem', ['auth', 'token', ...(profile ? ['-p', profile] : [])]);
  if (!r.found || r.status !== 0) return null;
  const jwt = r.out.match(/eyJ[\w-]+\.eyJ[\w-]+\.[\w-]+/)?.[0];
  if (!jwt) return null;
  let claims;
  try { claims = JSON.parse(Buffer.from(jwt.split('.')[1], 'base64url').toString('utf8')); } catch { return null; }
  const realm = Array.isArray(claims.realm_access?.roles) ? claims.realm_access.roles : [];
  const accessRoles = [];
  if (realm.some(x => /DM Admin$/i.test(x))) accessRoles.push('semarchyAdmin');
  if (realm.some(x => /DM User$/i.test(x))) accessRoles.push('semarchyConnect');
  const user = claims.preferred_username ?? claims.email ?? null;
  return user ? { user, accessRoles } : null;
}

// ---------------------------------------------------------------- roles (tenant-check too)

const roleName = x => (typeof x === 'string' ? x : x?.name ?? x?.roleName);

// SDP-ROLE-UNDECLARED: each role the data product names must exist with the same case.
export function roleFindings(roles, platformRoles) {
  const names = platformRoles.map(roleName).filter(Boolean);
  const exact = new Set(names);
  const lower = new Map(names.map(n => [n.toLowerCase(), n]));
  const findings = [];
  for (const { role, file, where } of roles) {
    if (exact.has(role)) continue;
    const near = lower.get(role.toLowerCase());
    findings.push({ ruleId: 'SDP-ROLE-UNDECLARED', severity: 'error', file, path: `$..${where}`,
      message: near ? `Role ${role} is declared on the platform as ${near}: names are case-sensitive, so it is inoperative.` : `Role ${role} does not exist on the platform: it is inoperative.`,
      fix: near ? `Use ${near} in the data product, or rename the platform role.` : 'Create the role on the platform (with the user\'s consent) or fix the name.' });
  }
  return findings;
}

// Reads the platform roles; { roles } or { error } (not signed in, no privilege).
export function platformRoles(run, profile) {
  const r = semRead(run, ['dm', 'admin', 'roles'], profile);
  if (!r.found) return { error: 'sem not found: install the Platform CLI (sem-cli).' };
  if (r.error || !Array.isArray(r.json)) return { error: 'Could not read the platform roles. Sign in with `sem auth login --url <tenant-root>` and retry.' };
  return { roles: r.json };
}

// ---------------------------------------------------------------- prove check

// Each images://mdi/<file> the data product names, with the first file that names it.
function builtinIcons(ws) {
  const icons = new Map();
  for (const { file, doc } of ws.objects) for (const m of JSON.stringify(doc).matchAll(/images:\/\/mdi\/([^"'\s)]+)/g)) if (!icons.has(m[1])) icons.set(m[1], file);
  return icons;
}

// The file names of the tenant's built-in mdi library, from a read-only export; null when the
// export cannot be read (an older sem, no session, no right).
function tenantMdi(run, profile) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sdp-mdi-'));
  const file = path.join(dir, 'mdi.zip');
  try {
    const r = run('sem', ['dm', 'admin', 'image-libraries', 'export', 'mdi', '-o', file, '--read-only', ...(profile ? ['-p', profile] : [])]);
    if (!r.found || !fs.existsSync(file)) return null;
    return new Set([...unzip(fs.readFileSync(file)).keys()].map(n => n.split('/').pop()));
  } catch { return null; } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

function imageLibraries(ws) {
  const libs = new Set();
  for (const { doc } of ws.objects) for (const m of JSON.stringify(doc).matchAll(/images:\/\/([A-Za-z0-9_.-]+)\//g)) libs.add(m[1]);
  return [...libs].sort();
}

export function proveCheck(ws, { dataLocation, profile, run }) {
  const findings = [];
  const add = (ruleId, severity, message, fix, extra = {}) => findings.push({ ruleId, severity, message, ...(fix ? { fix } : {}), ...extra });
  const dataProduct = ws.profile?.doc?._name ?? ws.legacyModel?.doc?._name ?? null;
  const pr = platformRoles(run, profile);
  if (pr.error) return { ok: false, skipped: true, reason: pr.error, findings };
  findings.push(...roleFindings(collectRoles(ws), pr.roles));

  // The signed-in user: assigned roles, default roles of the role mapping, access type.
  const me = signedInUser(run, profile);
  let held = null, groupMapping = false, unverified = 'the session token could not be read (sign in again)';
  if (me) {
    const u = semRead(run, ['dm', 'admin', 'users', 'get', me.user], profile);
    const mapping = semRead(run, ['dm', 'admin', 'role-mapping'], profile).json ?? {};
    groupMapping = Array.isArray(mapping.entries) && mapping.entries.length > 0;
    if (u.json) held = new Set([...(u.json.roles ?? []), ...(mapping.defaultRoles ?? []), ...me.accessRoles]);
    else unverified = `\`sem dm admin users get ${me.user}\` failed (${u.error ?? 'no answer'})`;
  }
  const grants = all(ws, 'DataProductPrivGrant').map(({ file, doc }) => ({ file, role: doc.roleName, loader: doc.integrationWsRole === true })).filter(g => g.role);
  const design = readDesign(ws.projectRoot);
  const personaRoles = [...new Set((design ? parseDesign(design.text).personas.map(p => p.role) : []).filter(Boolean))];
  const personas = personaRoles.length ? personaRoles : [...new Set(grants.map(g => g.role).filter(r => !BUILTIN_ROLES.includes(r)))];
  const customLibraries = imageLibraries(ws).filter(l => !BUILTIN_LIBRARIES.has(l));
  const maybe = groupMapping ? ' The role mapping also grants roles by identity-provider group, which this check cannot see.' : '';
  const sev = s => (groupMapping && s === 'error' ? 'warning' : s);
  if (!held) {
    for (const id of ['SDP-PROVE-CALLER-RIGHTS', 'SDP-PROVE-CALLER-LOADER', 'SDP-PROVE-DEMO-ROLES']) add(id, 'info', `Not verified: ${unverified}.`);
  } else {
    const who = me.user;
    // Platform privileges: what the user's roles grant, READ_WRITE.
    const privs = new Set(pr.roles.filter(r => held.has(roleName(r))).flatMap(r => (r.grants ?? []).filter(g => g.accessType === 'READ_WRITE').map(g => g.privilege)));
    const ctx = { projectRoot: ws.projectRoot, customLibraries };
    const missing = PRIVILEGES.filter(([p, , , needed]) => needed(ctx) && !privs.has(p));
    if (missing.length) add('SDP-PROVE-CALLER-RIGHTS', 'warning', `${who} lacks ${missing.map(([, label, what]) => `${label} (to ${what})`).join(', ')}.${maybe}`,
      'Ask a tenant administrator for a platform role that grants it. Never widen a persona grant for this: data product grants hold no platform privilege.');
    const loaders = grants.filter(g => g.loader).map(g => g.role);
    if (loaders.length && !loaders.some(r => held.has(r))) add('SDP-PROVE-CALLER-LOADER', sev('error'), `${who} holds none of the roles whose grant sets integrationWsRole (${loaders.join(', ')}): the loads API answers 403.${maybe}`,
      `With the user's yes: sem dm admin users assign ${who} ${loaders.find(r => personas.includes(r)) ?? loaders[0]}, then wait a few minutes before loading: the REST API sees a new assignment late (sdp-prove › demo-access).`);
    const lacking = personas.filter(r => !held.has(r));
    if (lacking.length) add('SDP-PROVE-DEMO-ROLES', 'warning', `${who} ${lacking.length === personas.length ? 'holds none of the persona roles, so the data app will look empty' : 'lacks some persona roles, so their screens stay hidden'}: ${lacking.join(', ')}.${maybe}`,
      `After the first deploy, offer to assign them (a write: the user's yes): sem dm admin users assign ${who} ${lacking.join(' ')}; it reaches the REST API a few minutes later (sdp-prove › demo-access).`);
  }

  // The data location: exists, holds this data product, ready, nothing running.
  if (!dataLocation) add('SDP-PROVE-DL-STATUS', 'info', 'No --data-location given: its status, loads and batches were not checked.');
  else {
    const dl = semRead(run, ['dm', 'data-locations', 'get', dataLocation], profile);
    if (dl.json) {
      const { status, modelName } = dl.json;
      if (modelName && dataProduct && modelName !== dataProduct) add('SDP-PROVE-DL-STATUS', 'error', `Data location ${dataLocation} holds data product ${modelName}, not ${dataProduct}.`, 'Choose another data location with the user: deploying here replaces another data product.');
      if (FAILED.has(status)) add('SDP-PROVE-DL-STATUS', 'error', `Data location ${dataLocation} is ${status}.`, status === 'INSTALL_JOB_FAILED' ? 'Read the cause in sem logs, fix it, then sem dm data-locations retry-install-job (a write: the user\'s yes).' : 'A tenant administrator must upgrade the data location.');
      else if (status !== 'DL_READY') add('SDP-PROVE-DL-STATUS', 'warning', `Data location ${dataLocation} is ${status}: ${status === 'MAINTENANCE' ? 'a deploy is running, or one met a running batch' : 'a deploy may still be running'}.`, 'Run prove wait; never redeploy while it is busy. Still busy after 15 minutes: the stuck-data-location recipe (sdp-prove).');
      const loads = semRead(run, ['dm', 'data-locations', 'loads', '--data-location-name', dataLocation], profile).json;
      const open = Array.isArray(loads) ? loads.filter(l => l.status === 'RUNNING') : [];
      if (open.length) add('SDP-PROVE-DL-STATUS', 'error', `${open.length} load(s) still open on ${dataLocation} (${open.map(l => l.loadId).join(', ')}): a deploy fails with an opaque 500 until they end.`, 'Submit or cancel each one (the loads API, action CANCEL), with the user\'s yes.');
      const batches = semRead(run, ['dm', 'data-locations', 'integration-batches', '--data-location-name', dataLocation], profile).json;
      const busy = Array.isArray(batches) ? batches.filter(b => BATCH_RUNNING.has(b.status)) : [];
      if (busy.length) add('SDP-PROVE-DL-STATUS', 'error', `${busy.length} integration batch(es) not finished on ${dataLocation} (${busy.map(b => `${b.batchId} ${b.status}`).join(', ')}): a deploy now leaves the data location in MAINTENANCE.`, 'Wait until they end; a SUSPENDED batch needs its cause fixed first (sdp-prove).');
    } else if (dl.httpStatus === 404 || /unknown 'data-location'/.test(dl.error ?? '')) {
      add('SDP-PROVE-DL-STATUS', 'info', `Data location ${dataLocation} does not exist yet: the first deploy creates it on the datasource the user names.`);
    } else add('SDP-PROVE-DL-STATUS', 'info', `Data location ${dataLocation} could not be read: ${dl.error ?? 'no answer'}.`);
  }

  // Image libraries the data product points to, other than the built-in ones.
  if (customLibraries.length) {
    const libs = semRead(run, ['dm', 'admin', 'image-libraries'], profile).json;
    if (!Array.isArray(libs)) add('SDP-PROVE-IMAGE-LIBRARY', 'info', `Image libraries not verified: ${customLibraries.join(', ')}.`);
    else {
      const there = new Set(libs.map(roleName));
      for (const lib of customLibraries.filter(l => !there.has(l))) add('SDP-PROVE-IMAGE-LIBRARY', 'warning', `Image library ${lib} is not on the tenant: every images://${lib}/ image shows nothing.`, `Import it before the deploy (a write: the user's yes): sdp-bridge brand pack branding/${lib}, then sem dm admin image-libraries import ${lib} -i ${lib}.zip.`);
    }
  }
  // Built-in icons: build and lint accept any images://mdi/<name>; a name the library does not
  // have shows a blank icon (field report: file-sign.svg, store-edit.svg).
  const icons = builtinIcons(ws);
  if (icons.size) {
    const there = tenantMdi(run, profile);
    if (!there) add('SDP-PROVE-IMAGE-MISSING', 'info', `Built-in icons not verified (${icons.size} images://mdi/ name(s)): the mdi library could not be exported.`);
    else for (const [name, file] of icons) if (!there.has(name)) add('SDP-PROVE-IMAGE-MISSING', 'warning', `images://mdi/${name} is not in the tenant's built-in mdi library: it shows a blank icon.`, 'Pick a name the mdi library has (Material Design Icons names, kebab-case), then run prove check again.', { file });
  }
  // REST clients the enrichers call, and the input and output names they use.
  const clients = restClientsOf(ws);
  if (clients.length) {
    const listed = semRead(run, ['dm', 'admin', 'rest-clients'], profile).json;
    if (!Array.isArray(listed)) add('SDP-PROVE-REST-CLIENT', 'info', `REST clients not verified: ${clients.map(c => c.name).join(', ')}.`);
    else {
      const byName = new Map(listed.map(c => [c.name, c]));
      for (const c of clients) {
        const there = byName.get(c.name);
        if (!there) { add('SDP-PROVE-REST-CLIENT', 'error', `REST client ${c.name} is not on the tenant: ${c.enrichers.join(', ')} ${c.enrichers.length > 1 ? 'fail' : 'fails'} when ${c.enrichers.length > 1 ? 'they run' : 'it runs'} (a certification enricher suspends the batch).`, `prove plan --write scaffolds platform/rest-clients/${c.name}.json; complete it, then sem dm admin rest-clients set ${c.name} -i platform/rest-clients/${c.name}.json (a write: the user's yes).`, { file: c.files[0] }); continue; }
        const ins = new Set((there.requestInputs ?? []).map(x => x.name)), outs = new Set((there.responseOutputs ?? []).map(x => x.name));
        const badIn = [...c.inputs.keys()].filter(n => !ins.has(n)), badOut = [...c.outputs.keys()].filter(n => !outs.has(n));
        if (badIn.length || badOut.length) add('SDP-PROVE-REST-CLIENT', 'error', `REST client ${c.name} on the tenant does not declare ${[badIn.length && `input ${badIn.join(', ')}`, badOut.length && `output ${badOut.join(', ')}`].filter(Boolean).join(' nor ')}, which ${c.enrichers.join(', ')} ${c.enrichers.length > 1 ? 'use' : 'uses'}.`, `Rename them in the enricher to the client's names (inputs: ${[...ins].join(', ') || 'none'}; outputs: ${[...outs].join(', ') || 'none'}), or update the client with the user's yes.`, { file: c.files[0] });
      }
    }
  }
  return { ok: !findings.some(f => f.severity === 'error'), user: me?.user ?? null, dataLocation: dataLocation ?? null, findings };
}

// ---------------------------------------------------------------- what the platform must hold

// The REST clients the enrichers name (pluginId), with the inputs and outputs they use.
export function restClientsOf(ws) {
  const out = new Map();
  for (const { file, doc } of all(ws, 'RestClientEnricher')) {
    const name = doc.pluginId;
    if (!name || typeof name !== 'string') continue;
    const c = out.get(name) ?? { name, files: [], enrichers: [], inputs: new Map(), outputs: new Map() };
    c.files.push(file);
    c.enrichers.push(`${short(doc.entity ?? '')}.${doc._name}`.replace(/^\./, ''));
    for (const i of doc.pluginInputs ?? []) if (i?.inputName) c.inputs.set(i.inputName, i.expression ?? '');
    for (const o of doc.pluginOutputs ?? []) if (o?.outputName) c.outputs.set(o.outputName, { attribute: String(o.attributeName ?? '').split('.')[0], entity: doc.entity });
    out.set(name, c);
  }
  return [...out.values()];
}

// A REST client's data types: STRING, NUMBER, BOOLEAN (every client read on a SaaS sandbox, 2026-10-14).
const NUMERIC = new Set(['Integer', 'LongInteger', 'ShortInteger', 'ByteInteger', 'Decimal']);
function restType(ws, entity, attribute) {
  const a = (ws.byFqn.get(entity)?.doc?.attributes ?? []).find(x => x._name === attribute);
  const t = a ? (ws.byFqn.get(a.dataType)?.doc?.dataType ?? a.dataType) : null;
  return NUMERIC.has(t) ? 'NUMBER' : t === 'Boolean' ? 'BOOLEAN' : 'STRING';
}

// The skeleton of a REST client: names and types from the enrichers, the rest as <placeholders>.
export function restClientPayload(ws, c) {
  return {
    name: c.name, label: c.name, description: `Called by ${c.enrichers.join(', ')}.`,
    httpMethod: 'GET', requestUrl: `<https://api.example.com/…${[...c.inputs.keys()].map(n => `\${${n}}`).join('/')}>`,
    requestHeaders: 'Accept: application/json', requestBodyFormat: 'NONE', requestBody: '',
    requestInputs: [...c.inputs.keys()].map(n => ({ name: n, label: n, dataType: 'STRING', description: `From ${c.inputs.get(n) || 'the enricher'}.` })),
    responseOutputs: [...c.outputs].map(([n, o]) => ({ name: n, label: n, dataType: restType(ws, o.entity, o.attribute), valueSelector: '<$.json.path>', defaultValue: null, onAbsentValueBehavior: 'USE_DEFAULT_VALUE', onDataTypeMismatchBehavior: 'USE_DEFAULT_VALUE', description: `Fills ${o.attribute}.` })),
    // A search or match endpoint often answers "no result" with a 404: list it here, or the
    // enricher fails on an ordinary empty answer (platform-ops, 2026-09-07).
    successStatusCodes: '2xx', errorSelector: null, timeout: 30000, maxRetries: 2,
  };
}

const grantOf = (ws, role) => all(ws, 'DataProductPrivGrant').map(o => o.doc).find(d => d.roleName === role);

// The platform objects the data product names, what each one is for, and the command that
// creates it. With a tenant read: which ones are already there.
export function provePlan(ws, { run, profile, offline = false } = {}) {
  const dataProduct = ws.profile?.doc?._name ?? 'the data product';
  const objects = [];
  const where = list => [...new Set(list.map(x => x.file))];
  const roles = new Map();
  for (const r of collectRoles(ws)) if (!BUILTIN_ROLES.includes(r.role)) roles.set(r.role, [...(roles.get(r.role) ?? []), r]);
  for (const [name, refs] of roles) {
    const g = grantOf(ws, name);
    objects.push({ kind: 'role', name, required: true, usedBy: where(refs),
      reason: g ? `granted by ${dataProduct}${g.integrationWsRole ? ', can load through the REST API' : ''}` : `named by ${[...new Set(refs.map(x => x.where))].join(', ')} without a grant: its holders see nothing`,
      file: `platform/roles/${name}.json`, payload: { name, description: g?.description ?? g?.label ?? `Role named by ${dataProduct}.`, emails: [], grants: [] },
      command: `sem dm admin roles set ${name} -i platform/roles/${name}.json` });
  }
  for (const c of restClientsOf(ws)) objects.push({ kind: 'rest-client', name: c.name, required: true, usedBy: c.files,
    reason: `called by ${c.enrichers.join(', ')}`, file: `platform/rest-clients/${c.name}.json`, payload: restClientPayload(ws, c),
    command: `sem dm admin rest-clients set ${c.name} -i platform/rest-clients/${c.name}.json` });
  for (const lib of imageLibraries(ws).filter(l => !BUILTIN_LIBRARIES.has(l))) objects.push({ kind: 'image-library', name: lib, required: true,
    usedBy: [], reason: `images://${lib}/ images`, file: `branding/${lib}/`,
    command: `<bridge> brand pack branding/${lib}, then sem dm admin image-libraries import ${lib} -i ${lib}.zip` });
  const apps = new Map();
  for (const { file, doc } of ws.objects) for (const m of JSON.stringify(doc).matchAll(/"dashboardApplication":"([^"]+)"/g)) apps.set(m[1], [...(apps.get(m[1]) ?? []), file]);
  for (const [name, files] of apps) objects.push({ kind: 'dashboard-application', name, required: true, usedBy: [...new Set(files)],
    reason: 'linked from the data app (tile, form chart or form dashboard): import it before the deploy', file: `dashboards/${name}/`,
    command: `<bridge> dashboards pack dashboards/${name}, then sem dm dashboards applications import ${name} -i ${name}.zip` });

  const notes = [];
  const integration = all(ws, 'DataProductPrivGrant').map(o => o.doc).filter(d => d.integrationWsRole === true && !BUILTIN_ROLES.includes(d.roleName)).map(d => d.roleName);
  if (integration.length) notes.push(`A system that loads without a person (an ETL, a scheduled script) needs an API key holding ${integration.join(' or ')}: the user creates it in the platform administration, and the key is shown once. Never ask for it.`);
  if (roles.size) notes.push('Users reach the roles through assignments (sem dm admin users assign <user> <Role>) or the role mapping of their identity-provider groups: merge into the current mapping, never replace it.');

  let tenant = null;
  if (!offline) {
    const read = (args, key = 'name') => { const r = semRead(run, args, profile); return Array.isArray(r.json) ? new Set(r.json.map(x => x?.[key]).filter(Boolean)) : null; };
    const sets = { role: read(['dm', 'admin', 'roles']), 'rest-client': read(['dm', 'admin', 'rest-clients']), 'image-library': read(['dm', 'admin', 'image-libraries']), 'dashboard-application': read(['dm', 'dashboards', 'applications']) };
    tenant = Object.values(sets).some(Boolean);
    for (const o of objects) o.onTenant = sets[o.kind] ? sets[o.kind].has(o.name) : null;
    if (!tenant) notes.push('The tenant was not read (sign in with sem auth login --url <tenant-root>): every object is listed, none is marked present.');
  }
  const missing = objects.filter(o => o.onTenant === false);
  return { ok: !missing.length, dataProduct, tenantRead: !!tenant, objects, missing: missing.map(o => `${o.kind} ${o.name}`), notes };
}

// Writes the payloads of the roles and REST clients under platform/, never over an existing file.
export function writePlan(projectRoot, plan) {
  const written = [], kept = [];
  for (const o of plan.objects) if (o.payload) {
    const target = path.join(projectRoot, o.file);
    if (fs.existsSync(target)) { kept.push(o.file); continue; }
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, JSON.stringify(o.payload, null, 2) + '\n');
    written.push(o.file);
  }
  return { written, kept };
}

export function planText(r, w) {
  const mark = o => (o.onTenant === true ? 'present ' : o.onTenant === false ? 'MISSING ' : '        ');
  const lines = [`${r.dataProduct}: ${r.objects.length} platform object(s)${r.tenantRead ? `, ${r.missing.length} missing on the tenant` : ''}`];
  for (const o of r.objects) lines.push(`  ${mark(o)}${o.kind} ${o.name}: ${o.reason}`, `           ${o.onTenant === true ? 'nothing to do' : `create (a write: the user's yes): ${o.command}`}`);
  if (w) lines.push(...w.written.map(f => `written: ${f}`), ...w.kept.map(f => `kept (exists): ${f}`));
  if (r.objects.some(o => o.kind === 'rest-client' && o.onTenant !== true)) lines.push('Complete each REST client file (<placeholders>) with the user before creating it.');
  return [...lines, ...r.notes.map(n => `note: ${n}`)].join('\n');
}

// ---------------------------------------------------------------- prove datasources

// An alias or description an administrator wrote to keep a datasource out of use.
const RESERVED = /reserved|cannot be used|can'?t be used|do not use|don'?t use|do not delete|contains tables|in use|not available|réservé|ne pas utiliser/i;

export function proveDatasources({ run, profile, dataLocation } = {}) {
  const ds = semRead(run, ['dm', 'admin', 'datasources'], profile);
  const dls = semRead(run, ['dm', 'data-locations'], profile);
  if (!Array.isArray(ds.json) || !Array.isArray(dls.json)) {
    return { ok: false, skipped: true, reason: `Could not read the ${!Array.isArray(ds.json) ? 'datasources' : 'data locations'} (${(ds.error ?? dls.error) ?? 'no answer'}). Sign in with sem auth login --url <tenant-root>.`, findings: [] };
  }
  const byDs = new Map();
  for (const d of dls.json) if (d.dataSource) byDs.set(d.dataSource, [...(byDs.get(d.dataSource) ?? []), d]);
  const rows = ds.json.map(d => {
    const users = byDs.get(d.name) ?? [];
    const note = [d.alias, d.description].filter(x => x && RESERVED.test(x)).join(' / ');
    const forDl = (d.allowedUsages ?? ['DATA_LOCATION']).includes('DATA_LOCATION');
    const why = users.length ? `holds ${users.map(u => `${u.name} (${u.modelName ?? 'no data product'})`).join(', ')}`
      : !forDl ? 'not allowed for data locations' : note ? `marked by an administrator: "${note}"` : null;
    // Named after a project but holding no data location: often a deleted one's tables, or a
    // reservation in a name only. Not free: ask whoever named it.
    const named = !why && String(d.alias ?? '').trim() ? `named "${d.alias}" with no data location: ask its owner first` : null;
    return { name: d.name, alias: d.alias || null, free: !why && !named, why: why ?? named, askFirst: !!named, dataLocations: users.map(u => ({ name: u.name, dataProduct: u.modelName ?? null, status: u.status })) };
  }).sort((a, b) => (b.free - a.free) || (b.askFirst - a.askFirst) || a.name.localeCompare(b.name, undefined, { numeric: true }));
  const findings = [];
  let target = null;
  if (dataLocation) {
    const d = dls.json.find(x => x.name === dataLocation);
    target = d ? { name: d.name, exists: true, dataSource: d.dataSource, dataProduct: d.modelName ?? null, status: d.status } : { name: dataLocation, exists: false };
    if (d) findings.push({ ruleId: 'SDP-PROVE-DL-STATUS', severity: 'info', message: `Data location ${d.name} exists on ${d.dataSource} with ${d.modelName ?? 'no data product'} (${d.status}): a deploy upgrades it in place. Confirm with the user that this is the product to replace or upgrade.` });
  }
  const free = rows.filter(r => r.free);
  if (!free.length) findings.push({ ruleId: 'SDP-PROVE-DATASOURCE', severity: 'warning', message: 'No datasource is free: a new data location needs one that holds no data location and carries no reservation.', fix: 'Ask a tenant administrator for a datasource, or upgrade a data location of this same data product.' });
  return { ok: true, free: free.map(r => r.name), askFirst: rows.filter(r => r.askFirst).map(r => r.name), datasources: rows, target, findings,
    note: 'Free means no data location points at it and no administrator note reserves it. A schema left with tables by a deleted data location still refuses a new one (a bare 500): try the first free one and read sem logs if it fails.' };
}

export function datasourcesText(r) {
  if (r.skipped) return r.reason;
  const lines = [`free for a new data location: ${r.free.join(', ') || 'none'}`, ...(r.askFirst.length ? [`ask first (named, no data location): ${r.askFirst.join(', ')}`] : [])];
  for (const d of r.datasources.filter(x => !x.free && !x.askFirst)) lines.push(`  ${d.name}${d.alias ? ` (${d.alias})` : ''}: ${d.why}`);
  if (r.target) lines.push(r.target.exists ? `target ${r.target.name}: exists on ${r.target.dataSource} with ${r.target.dataProduct ?? 'no data product'} (${r.target.status})` : `target ${r.target.name}: new, choose a free datasource with the user`);
  return [...lines, `note: ${r.note}`].join('\n');
}

// ---------------------------------------------------------------- prove wait

export async function proveWait({ dataLocation, since, timeout = 100, interval = 15, settle = 60, profile, run, sleep = ms => new Promise(r => setTimeout(r, ms)) }) {
  const start = Date.now();
  const sinceMs = since ? Date.parse(since) : null;
  const seen = [];
  let dl = null, status = null, error = null, timedOut = false;
  let readySince = null; // first read of DL_READY with a deployment date that has not moved
  for (;;) {
    const r = semRead(run, ['dm', 'data-locations', 'get', dataLocation], profile);
    if (!r.found) { error = 'sem not found: install the Platform CLI (sem-cli).'; break; }
    if (r.json?.status) { dl = r.json; status = dl.status; }
    else if (r.httpStatus === 404 || /unknown 'data-location'/.test(r.error ?? '')) status = 'NOT_FOUND';
    else { error = `${r.error ?? 'unreadable answer'}${r.httpStatus === 401 ? ' (sign in again: sem auth login --url <tenant-root>)' : ''}`; break; }
    const elapsed = Math.round((Date.now() - start) / 1000);
    if (seen.at(-1)?.status !== status) seen.push({ status, afterSeconds: elapsed });
    const moved = sinceMs === null ? null : !!dl?.deploymentDate && Date.parse(dl.deploymentDate) > sinceMs;
    if (FAILED.has(status)) break;
    if (status === 'DL_READY') {
      if (moved !== false) break;
      // Ready with the old date: the deploy has not started, or it ended without applying.
      if (seen.some(s => s.status !== 'DL_READY' && s.status !== 'NOT_FOUND')) break;
      readySince ??= Date.now();
      if ((Date.now() - readySince) / 1000 >= Math.min(settle, timeout)) break;
    }
    if (elapsed + interval > timeout) { timedOut = true; break; }
    await sleep(interval * 1000);
  }
  const elapsedSeconds = Math.round((Date.now() - start) / 1000);
  const deploymentDate = dl?.deploymentDate ?? null;
  const deploymentDateMoved = sinceMs === null || !deploymentDate ? null : Date.parse(deploymentDate) > sinceMs;
  const ready = status === 'DL_READY';
  const findings = [];
  const add = (severity, message, fix) => findings.push({ ruleId: 'SDP-PROVE-DL-STATUS', severity, message, fix });
  if (error) add('error', `Could not read data location ${dataLocation}: ${error}`, 'Sign in with sem auth login --url <tenant-root>, then run prove wait again. Do not redeploy meanwhile.');
  else if (FAILED.has(status)) add('error', `Data location ${dataLocation} is ${status}.`, status === 'INSTALL_JOB_FAILED' ? 'Read the cause in sem logs (deploy-diagnosis), fix it, then sem dm data-locations retry-install-job (a write: the user\'s yes).' : 'A tenant administrator must upgrade the data location.');
  else if (status === 'NOT_FOUND') add('error', `Data location ${dataLocation} does not exist after ${elapsedSeconds} s: the deploy did not create it.`, 'Read the cause in sem logs (deploy-diagnosis); deploy again to the same name once it is fixed.');
  else if (!ready) add('warning', `Data location ${dataLocation} is still ${status} after ${elapsedSeconds} s: the deploy is running.`, 'Run prove wait again with the same --since; never redeploy while it is busy. Still busy after 15 minutes: stuck-data-location (sdp-prove).');
  else if (deploymentDateMoved === false) add('error', `Data location ${dataLocation} is DL_READY, but its deployment date (${deploymentDate}) is not after ${since}: this deploy did not apply.`, 'Read the cause in sem logs (deploy-diagnosis), fix it, then deploy again to the same data location.');
  return { ok: ready && deploymentDateMoved !== false && !error, ready, dataLocation, status, deploymentDate, since: since ?? null, deploymentDateMoved, seen, elapsedSeconds, timedOut, findings };
}

export function waitText(r) {
  const path_ = r.seen.map(s => `${s.status} (${s.afterSeconds} s)`).join(' → ');
  const head = r.ok
    ? `READY: ${r.dataLocation} deployed ${r.deploymentDate}${r.since ? ` (after ${r.since})` : ''}`
    : `NOT READY: ${r.dataLocation} ${r.status ?? 'unread'}`;
  const body = r.findings.map(f => `${f.severity.toUpperCase()} ${f.ruleId}\n  ${f.message}${f.fix ? `\n  fix: ${f.fix}` : ''}`);
  return [head, path_ && `statuses: ${path_}`, ...body].filter(Boolean).join('\n');
}

// ---------------------------------------------------------------- rule catalogue
// For `rules` and RULES.md; the checks stay in this file. SDP-ROLE-UNDECLARED, shared with
// tenant-check, is declared in rules/operations/.
const proveRule = (id, severity, title, why, fix, productAsk, command = 'prove check') =>
  ({ id, domain: 'operations', severity, title, why, fix, skill: 'sdp-prove', productAsk, command });
const WHOAMI = 'sem: a read of the signed-in user with effective roles and privileges ("who am I")';
export const RULES = [
  proveRule('SDP-PROVE-CALLER-LOADER', 'error', 'Signed-in user cannot load', 'The REST loads API checks integrationWsRole through the caller\'s roles: without a role whose grant sets it, every load answers 403, a platform administrator\'s included.', 'Assign one of those roles (a write: the user\'s yes), then wait a few minutes: the REST API sees a new assignment late, and signing in again does not speed it up (sdp-prove › demo-access).', `${WHOAMI}; a 403 naming the missing grant`),
  proveRule('SDP-PROVE-DEMO-ROLES', 'warning', 'Signed-in user holds no persona role', 'An application shows only what the user\'s roles are granted: without the persona roles, the demo app looks empty after a green deploy.', 'After the first deploy, assign the persona roles to the demo user (a write: the user\'s yes), then reload the application a few minutes later (sdp-prove › demo-access).', WHOAMI),
  proveRule('SDP-PROVE-CALLER-RIGHTS', 'warning', 'Signed-in user lacks a platform privilege to deploy or import', 'Deploying needs Application Management and Application Design (which also covers image libraries); importing a dashboard application, Dashboard Management. These come from platform roles, never from a data product grant.', 'Ask a tenant administrator for a platform role that grants it; never widen a persona grant to make a deploy or an import work.', `${WHOAMI}; deploy and import errors that name the missing privilege`),
  proveRule('SDP-PROVE-DL-STATUS', 'error', 'Data location busy, stuck, failed or holding another data product', 'A deploy on a busy data location fails or leaves it stuck; a 504 on the deploy often hides one that is still running; deploying over another data product replaces it.', 'Wait with prove wait, cancel open loads, let batches end; a stuck data location: the stuck-data-location recipe.', 'deploy: wait for the real outcome instead of FAILED on a gateway timeout; roll the data location back after a refused deploy; a DEPLOYING_ME_AND_JOBS → MAINTENANCE transition', 'prove check, prove wait'),
  proveRule('SDP-PROVE-REST-CLIENT', 'error', 'REST client an enricher calls is missing or does not declare its inputs and outputs', 'A RestClientEnricher names a platform REST client by its pluginId and maps inputs and outputs by name. Build and deploy stay green when the client is absent or names differ; the enricher fails when it runs, and a certification enricher suspends the batch.', 'prove plan --write scaffolds the client from the enricher; create it with the user (sem dm admin rest-clients set), or rename the enricher\'s inputs and outputs to the client\'s names.', 'sem-design deploy: check that every REST client an enricher names exists on the tenant with the input and output names the enricher uses'),
  proveRule('SDP-PROVE-DATASOURCE', 'warning', 'No free datasource for a new data location', 'A datasource that holds a data location, or that an administrator reserved in its alias, refuses a new one; the deploy fails with a bare 500 and creates nothing.', 'Ask a tenant administrator for a datasource, or upgrade a data location of this same data product.', 'the platform: a "free for a data location" flag on datasources, and a deploy error that names the datasource problem', 'prove datasources'),
  proveRule('SDP-PROVE-IMAGE-MISSING', 'warning', 'Built-in icon the tenant does not have', 'Build and lint accept any images://mdi/<name>; a name missing from the tenant\'s built-in mdi library shows a blank icon in menus, tabs and tiles (field report). Checked against a read-only export of the library.', 'Use an icon name the mdi library has.', 'sem-design build: check images://mdi/ names against the built-in library'),
  proveRule('SDP-PROVE-IMAGE-LIBRARY', 'warning', 'Image library the data product uses is not on the tenant', 'An images://<Library>/ URL whose library was never imported shows nothing; build and deploy stay green.', 'Import the library before the deploy (sdp-branding), with the user\'s yes.', 'sem-design deploy: check that the image libraries the data product references exist on the tenant'),
];
