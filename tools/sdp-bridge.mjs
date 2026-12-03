#!/usr/bin/env node
// sdp-bridge — interim helper for the Semarchy Data Product Accelerator plugin.
//
// Each command answers with the JSON contract that the Semarchy Design CLI is expected to
// provide later. The `capabilities` command tells the agent, per capability, whether
// sem-design or this helper provides it, and passes on the plugin's notice when its manifest
// declares one. When sem-design ships a capability, the matching command here is deleted
// (sunset noted on each command).
//
// No dependency besides Node >= 20 and the vendored js-yaml. Reads no environment variable.
// Reads and writes only under the project it is given (src/, branding/, dashboards/, its locks
// in .sdp/), except `docs`, which reads docs.semarchy.com and keeps a fallback copy under
// ~/.cache/sdp-data-product/docs.

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { brandCheck, brandPack, brandVerify } from './brand.mjs';
import { sqlCatalog, catalogText, dashboardCheck, dashboardPack } from './dashboards.mjs';
import { applyBundle } from './apply.mjs';
import { loadCheck } from './load.mjs';
import { proveCheck, proveWait, waitText, platformRoles, roleFindings, provePlan, writePlan, planText, proveDatasources, datasourcesText } from './prove.mjs';
import { hintFor } from './hints.mjs';
import { semqlEntities, semqlContext, contextText, databaseType } from './semql.mjs';
import { loadWorkspace, all, short, collectRoles, resolveFolder, findProjectRoot } from './bridge/workspace.mjs';
import { RULES, DOMAINS, catalogue, runLint } from './rules/index.mjs';
import { designFindings } from './bridge/design.mjs';
import { doctor as runDoctor, doctorText, compatibility, declared } from './bridge/doctor.mjs';
import { scaffold as planScaffold } from './bridge/scaffold.mjs';
import { runHook, toClaude } from './bridge/hooks.mjs';
import { guide as loadGuide, GROUPS, MAX_BYTES as GUIDE_MAX_BYTES } from './bridge/guide.mjs';
import { effective as effectiveGuidelines, text as guidelinesText, sourceLine as guidelinesSource } from './guidelines.mjs';
import { acquire, holderText, lockFile } from './bridge/lock.mjs';
import os from 'node:os';

// Optional commands: each module, when present, adds its commands, capability and usage line.
const OPTIONAL = [];
for (const f of ['./feedback.mjs', './experimental/commands.mjs']) {
  const url = new URL(f, import.meta.url);
  if (fs.existsSync(url)) OPTIONAL.push(await import(url));
}

const BRIDGE_VERSION = '0.8.0';
const SCHEMA_VERSION = '0.1';

// ---------------------------------------------------------------- CLI plumbing

function parseArgs(argv) {
  const [command, ...rest] = argv;
  const opts = { _: [] };
  for (let i = 0; i < rest.length; i++) {
    const a = rest[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const next = rest[i + 1];
      let value = true;
      if (next !== undefined && !next.startsWith('--')) { value = next; i++; }
      opts[key] = key in opts ? [].concat(opts[key], value) : value;
    } else opts._.push(a);
  }
  if (typeof opts['data-product-folder'] === 'string') opts['data-product-folder'] = resolveFolder(opts['data-product-folder']);
  return { command, opts };
}

// Writes synchronously: process.exit() right after an asynchronous write to a pipe (which is
// what an agent's shell gives us) drops everything past the first 8 KB.
function out(text) {
  const buf = Buffer.from(text);
  let off = 0;
  while (off < buf.length) {
    try { off += fs.writeSync(1, buf, off); }
    catch (e) { if (e.code !== 'EAGAIN') throw e; Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 5); }
  }
}

function emit(obj, opts, exitCode = 0) {
  out((opts.json ? JSON.stringify(obj, null, 2) : humanize(obj)) + '\n');
  process.exit(exitCode);
}

function fail(message, opts) {
  emit({ schemaVersion: SCHEMA_VERSION, ok: false, error: message }, opts, 2);
}

function humanize(obj) {
  if (obj.findings) {
    const lines = obj.findings.map(f => `${f.severity.toUpperCase()} ${f.ruleId} ${f.file ?? ''}${f.line ? ':' + f.line : ''}\n  ${f.message}${f.fix ? `\n  fix: ${f.fix}` : ''}`);
    return [`${obj.ok ? 'OK' : 'NOT OK'} — ${obj.findings.length} finding(s)`, ...lines].join('\n');
  }
  return JSON.stringify(obj, null, 2);
}

// On Windows the CLIs are .cmd shims, reached only through a shell, which splits an unquoted
// argument at its spaces: quote every argument the shell would otherwise cut or interpret.
const winQuote = a => /[\s"&|<>^()%!]/.test(a) ? `"${String(a).replace(/"/g, '""')}"` : a;

function run(cmd, args) {
  const win = process.platform === 'win32';
  const r = spawnSync(cmd, win ? args.map(winQuote) : args, { encoding: 'utf8', shell: win });
  if (r.error) return { found: false, status: null, out: '' };
  return { found: true, status: r.status, out: `${r.stdout ?? ''}${r.stderr ?? ''}` };
}

// ---------------------------------------------------------------- SEML workspace
// Loading and navigation helpers: bridge/workspace.mjs.

// ---------------------------------------------------------------- capabilities
// Sunset: replaced by `sem-design capabilities --json` (product ask P1).

function capabilities(opts) {
  const sd = run('sem-design', ['--version']);
  const semDesign = { found: sd.found && sd.status === 0, version: sd.found ? sd.out.trim().split('\n')[0] : null, commands: [] };
  if (semDesign.found) {
    const help = run('sem-design', ['data-product', '--help']).out;
    const m = help.split(/Commands:/i)[1] ?? '';
    semDesign.commands = [...m.matchAll(/^\s{2}([a-z][a-z-]*)\b/gm)].map(x => x[1]).filter(c => c !== 'help');
  }
  const sv = run('sem', ['version']);
  const sem = { found: sv.found && sv.status === 0, version: sv.found ? sv.out.trim().split('\n')[0].replace(/^Version:\s*/i, '') : null };
  const has = c => semDesign.commands.includes(c);
  const provider = (cmd, fallback) => (has(cmd) ? `sem-design data-product ${cmd}` : fallback);
  const capabilitiesMap = {
    info: provider('info', 'sdp-bridge info'),
    outline: provider('outline', 'sdp-bridge outline'),
    validate: provider('validate', 'sdp-bridge build + sdp-bridge lint'),
    lint: 'sdp-bridge lint',
    'design-check': 'sdp-bridge design check (DESIGN.md alone, or against the data product; a plugin command, not sem-design)',
    apply: 'sdp-bridge apply (writes many SEML objects from one bundle)',
    scaffold: provider('generate', 'sdp-bridge scaffold (the standard UI chain of an entity)'),
    fix: provider('fix', 'manual edits from findings'),
    generate: provider('generate', 'recipes (references/recipes)'),
    build: semDesign.found ? 'sdp-bridge build (wraps sem-design data-product build)' : 'unavailable: install sem-design',
    deploy: semDesign.found ? 'sem-design data-product deploy (see sem-design-cli)' : 'unavailable: install sem-design',
    'tenant-check': sem.found ? 'sdp-bridge tenant-check (sem --read-only)' : 'unavailable: install sem',
    'prove-check': sem.found ? 'sdp-bridge prove check (sem --read-only: roles, signed-in user, data location, image libraries)' : 'unavailable: install sem',
    'prove-wait': sem.found ? 'sdp-bridge prove wait (sem --read-only: polls the data location after a deploy)' : 'unavailable: install sem',
    'prove-plan': `sdp-bridge prove plan (the roles, REST clients, image libraries and dashboard applications the data product needs; --write scaffolds the payloads${sem.found ? ', sem --read-only marks what the tenant has' : ''})`,
    'prove-datasources': sem.found ? 'sdp-bridge prove datasources (sem --read-only: datasources free for a new data location, and why the others are not)' : 'unavailable: install sem',
    'semql-context': 'VS Code tools semql_get_entity_context / semql_list_entities, else sdp-bridge semql (read from the SEML and the documented built-ins, unverified)',
    docs: 'sdp-bridge docs get|search (live docs.semarchy.com, compact Markdown)',
    brand: 'sdp-bridge brand check|pack|verify (image library ZIP for sem dm admin image-libraries import; verify an export)',
    dashboards: 'sdp-bridge dashboards catalog|check|pack (ZIP for sem dm dashboards applications import)',
    ...Object.assign({}, ...OPTIONAL.map(m => m.capabilities ?? {})),
    guidelines: 'sdp-bridge guidelines (the house style in force: the project GUIDELINES.md, else the plugin default)',
    'load-check': 'sdp-bridge load check (a REST load payload against the model, offline); submitting stays a REST call (sdp-demo-data)',
  };
  // Below the floor plugin.json declares: stop. Newer than tested: use only what is listed here.
  const compat = compatibility();
  emit({
    schemaVersion: SCHEMA_VERSION,
    bridge: { version: BRIDGE_VERSION, node: process.version },
    semDesign, sem, compatibility: compat, capabilities: capabilitiesMap,
    ...(declared().notice ? { notice: declared().notice } : {}),
  }, opts, semDesign.found && compat.status !== 'too-old' ? 0 : 1);
}

// ---------------------------------------------------------------- doctor
//   doctor [--json]   required tools against plugin.json's requires and testedWith; agent hosts

function doctor(opts) {
  const r = runDoctor();
  if (opts.json) return emit({ schemaVersion: SCHEMA_VERSION, ...r }, opts, r.ok ? 0 : 1);
  out(doctorText(r) + '\n');
  process.exit(r.ok ? 0 : 1);
}

// ---------------------------------------------------------------- info
// Sunset: replaced by `sem-design data-product info --json` (P1).

function info(opts) {
  const ws = loadWorkspace(opts['data-product-folder']);
  const counts = {};
  for (const [t, list] of ws.byType) counts[t] = list.length;
  const p = ws.profile?.doc ?? ws.legacyModel?.doc ?? {};
  emit({
    schemaVersion: SCHEMA_VERSION,
    dataProduct: { name: p._name ?? null, label: p.label ?? null, database: p.modelConfiguration?.type ?? null },
    dialect: ws.profile ? '2.x' : ws.legacyModel ? '1.11' : 'unknown',
    files: ws.files.length, counts, parseErrors: ws.parseErrors,
  }, opts, ws.parseErrors.length ? 1 : 0);
}

// ---------------------------------------------------------------- outline
// Sunset: replaced by `sem-design data-product outline get --json` (P5).

function outline(opts) {
  const ws = loadWorkspace(opts['data-product-folder']);
  const p = ws.profile?.doc ?? {};
  const entities = all(ws, 'Entity').map(({ doc }) => ({
    name: doc._name, label: doc.label, kind: doc.entityType ?? 'BASIC',
    key: (doc.primaryKey ?? '').split('.').pop() || null,
    historize: { golden: !!doc.historizeGolden, master: !!doc.historizeMaster },
    attributes: (doc.attributes ?? []).map(a => ({ name: a._name, type: a.dataType, mandatory: !!a.mandatory })),
    matcher: doc.matcher ? {
      rules: (doc.matcher.matchRules ?? []).map(r => ({ name: r._name, score: r.matchScore })),
      mergeThreshold: doc.matcher.mergeThresholdNewGroup ?? null,
      autoConfirm: doc.matcher.autoConfirmGoldenThreshold ?? null,
    } : null,
  }));
  const references = all(ws, 'Reference').map(({ doc }) => ({
    name: doc._name, from: short(doc.fromEntity), to: short(doc.toEntity),
    fromRole: doc.fromRoleName, toRole: doc.toRoleName, deletePropagation: doc.deletePropagation,
  }));
  const businessViews = all(ws, 'BusinessView').map(({ doc }) => ({
    name: doc._name, root: short(doc.entity), rootFilter: doc.rootFilter ?? null,
    hierarchy: !!doc.enableHierarchyView,
    transitions: (doc.rootBusinessViewEntity?.transitions ?? []).map(t => t.transitionPath),
  }));
  const workflows = all(ws, 'Workflow').map(({ doc }) => ({
    name: doc._name, steps: (doc.steps ?? []).map(s => ({ name: s._name, type: s._type })),
  }));
  emit({
    schemaVersion: SCHEMA_VERSION,
    dataProduct: { name: p._name ?? null, database: p.modelConfiguration?.type ?? null },
    entities, references, businessViews, workflows,
    survivorship: [...all(ws, 'StandardSurvivorshipRule'), ...all(ws, 'IDSurvivorshipRule')].map(({ doc }) => ({
      name: doc._name, entity: short(doc.entity), strategy: doc.consolidationStrategy,
      default: !!doc.defaultRule, attributes: (doc.attributes ?? []).map(a => a.attributeName),
    })),
    applications: all(ws, 'Application').map(({ doc }) => doc._name),
    roles: collectRoles(ws).map(r => r.role),
  }, opts, 0);
}

// ---------------------------------------------------------------- lint
// The rules live in rules/, one file each (rules/index.mjs). Sunset: each rule is deleted when
// sem-design reports it (product ask P4).
//   lint --data-product-folder src/<DP> [--domain core|modeling|experience|operations] [--rule <id>]

function lint(opts) {
  const ws = loadWorkspace(opts['data-product-folder']);
  const { domain, rule } = opts;
  if (domain && !DOMAINS.includes(domain)) return fail(`unknown domain ${domain}: use ${DOMAINS.join(', ')}`, opts);
  if (rule && !RULES.some(r => r.id === rule && r.check)) return fail(`${rule} is not a lint rule: \`rules\` lists them`, opts);
  const { rulesRun, findings: found } = runLint(ws, { domain, rule });
  const findings = [...ws.parseErrors, ...found];
  const ok = !findings.some(x => x.severity === 'error');
  const failing = findings.some(x => x.severity !== 'info');
  emit({ schemaVersion: SCHEMA_VERSION, ok, rulesRun, findings }, opts, failing ? 1 : 0);
}

// ---------------------------------------------------------------- rules
//   rules [--domain <domain>] [--json]   every finding id: what it catches, why, the fix, the skill

function rules(opts) {
  if (opts.domain && !DOMAINS.includes(opts.domain)) return fail(`unknown domain ${opts.domain}: use ${DOMAINS.join(', ')}`, opts);
  const list = catalogue({ domain: opts.domain });
  if (opts.json) return emit({ schemaVersion: SCHEMA_VERSION, rules: list }, opts, 0);
  out(list.map(r => `${r.id.padEnd(27)} ${r.severity.padEnd(8)} ${r.domain.padEnd(11)} ${r.title}`).join('\n') + '\n');
  process.exit(0);
}

// ---------------------------------------------------------------- design
// Sunset: none; DESIGN.md is this plugin's process, not a product artefact.
//   design check [--data-product-folder src/<DP>]   DESIGN.md alone, or against the data product

function design(opts) {
  const [sub] = opts._;
  if (sub !== 'check') return fail('usage: design check [--data-product-folder src/<DataProduct>]', opts);
  const folder = opts['data-product-folder'];
  const ws = folder ? loadWorkspace(folder) : null;
  const root = ws ? ws.projectRoot : findProjectRoot();
  const { design: summary, findings } = designFindings(root, ws);
  const ok = !findings.some(x => x.severity === 'error');
  emit({ schemaVersion: SCHEMA_VERSION, ok, design: summary, findings }, opts, findings.some(x => x.severity !== 'info') ? 1 : 0);
}

// ---------------------------------------------------------------- build
// Sunset: replaced by `sem-design data-product build --json` with real exit codes (P1).
//   build --data-product-folder src/<DP> [--files <file|folder>,…]
// --files (= --scope mine): the files and folders this agent owns in a parallel wave. Their
// findings come in full; findings elsewhere are only counted, and the exit code follows the
// agent's own files. One build at a time per project (<project>/.sdp/build.lock): a second one
// answers "build in progress" (exit 3) instead of compiling into the same out/ folder.

const EXIT0_FAILURES = [/Invalid URL format/, /Failed to refresh token from config/, /The "path" argument must be of type string/, /=> FAILED Building your workspace/];
const BUSY_EXIT = 3;

// sem-design names a file by its path from the working directory with a leading slash
// ("/src/DP/…") or, for an absolute folder, by its absolute path ("/C:/…" on Windows).
// Answered as lint does: a path from the working directory.
function buildFile(raw) {
  const local = path.join(process.cwd(), raw.replace(/^\/+/, ''));
  const abs = [raw.replace(/^\/(?=[A-Za-z]:[\\/])/, ''), local].find(p => path.isAbsolute(p) && fs.existsSync(p))
    ?? (raw.startsWith(process.cwd()) ? raw : local);
  return path.relative(process.cwd(), abs) || abs;
}

// One build, shared by `build`, `apply --check` and `scaffold --apply --check`.
function runBuild(folder) {
  const lock = acquire(lockFile(folder, 'build'), { staleMs: 10 * 60_000, command: 'build' });
  if (!lock.ok) return { found: true, ok: false, busy: lock.holder, findings: [] };
  try { return compile(folder); } finally { lock.release(); }
}

// A data product with a Vector attribute builds only with --enable-ai-preview (sem-design 2.1+),
// on the build and on the deploy. Never --force instead: it skips the vector checks it should run.
let aiPreviewFlag = null;
function cliHasAiPreview() {
  if (aiPreviewFlag === null) { const h = run('sem-design', ['data-product', 'build', '--help']); aiPreviewFlag = h.found && /--enable-ai-preview/.test(h.out); }
  return aiPreviewFlag;
}

function compile(folder) {
  const args = ['data-product', 'build', '--data-product-folder', folder];
  let vectors = false;
  try { vectors = loadWorkspace(folder).objects.some(({ doc }) => doc._type === 'Entity' && (doc.attributes ?? []).some(a => a.dataType === 'Vector')); } catch { /* the build reports it */ }
  if (vectors && cliHasAiPreview()) args.push('--enable-ai-preview');
  const r = run('sem-design', args);
  if (!r.found) return { found: false, ok: false, findings: [] };
  const lines = r.out.split('\n');
  const findings = [];
  for (let i = 0; i < lines.length - 1; i++) {
    const m = lines[i + 1].match(/^in file: (?:file:\/\/)?(.+?)(?::(\d+))? \(type: ([A-Z_]+)\)/);
    if (m) findings.push({ ruleId: `SEM-DESIGN-${m[3]}`, severity: 'error', file: buildFile(m[1]), line: m[2] ? Number(m[2]) : undefined, message: lines[i].trim() });
  }
  const success = /Build successful/.test(r.out) && !EXIT0_FAILURES.some(rx => rx.test(r.out));
  const artifactDir = path.join(path.dirname(path.dirname(path.resolve(folder))), 'out');
  const artifact = success && fs.existsSync(artifactDir) ? fs.readdirSync(artifactDir).filter(n => n.endsWith('_DataProduct.json')).map(n => path.relative(process.cwd(), path.join(artifactDir, n)))[0] ?? null : null;
  if (!success && findings.length === 0) {
    findings.push({ ruleId: 'SEM-DESIGN-FAILURE', severity: 'error', message: lines.filter(l => l.trim()).slice(-3).join(' | ') });
  }
  let ws = null;
  try { ws = loadWorkspace(folder); } catch { /* hints without name suggestions */ }
  for (const f of findings) { const fix = hintFor(f, ws); if (fix) f.fix = fix; }
  return { found: true, ok: success, command: `sem-design ${args.join(' ')}`, cliExitCode: r.status, artifact, findings };
}

const busyText = holder => `build in progress by ${holderText(holder)}: retry when it ends`;

// ---------------------------------------------------------------- own files
// In a parallel wave each agent checks its own files: the files of its bundle (apply), or the
// files and folders it names (build --files). A finding without a file is everyone's: kept.

const isError = f => f.severity === 'error';

function ownPaths(opts) {
  if (opts.files === undefined) return null;
  const list = [].concat(opts.files);
  if (list.some(v => v === true)) return [];
  return list.flatMap(v => String(v).split(',')).map(s => s.trim()).filter(Boolean).map(p => path.resolve(resolveFolder(p)));
}

function splitOwn(findings, own) {
  const mine = f => !f.file || own.some(p => { const a = path.resolve(f.file); return a === p || a.startsWith(p + path.sep); });
  const others = findings.filter(f => !mine(f));
  return { own: findings.filter(mine), elsewhere: { errors: others.filter(isError).length, warnings: others.filter(f => f.severity === 'warning').length } };
}

// A result narrowed to the own files: `ok` stays the verdict on the whole data product,
// `ownOk` is the agent's, `findings` are the agent's, `elsewhere` counts the rest.
function narrow(result, own) {
  if (result.ok === null) return result;
  const s = splitOwn(result.findings, own);
  return { ...result, ownOk: !s.own.some(isError), findings: s.own, elsewhere: s.elsewhere };
}

const findingText = f => `${f.severity.toUpperCase()} ${f.ruleId} ${f.file ?? ''}${f.line ? ':' + f.line : ''}\n  ${f.message}${f.fix ? `\n  fix: ${f.fix}` : ''}`;

function build(opts) {
  const folder = opts['data-product-folder'];
  if (!folder) return fail('missing --data-product-folder <src/DataProduct>', opts);
  if (opts.scope !== undefined && !['mine', 'all'].includes(opts.scope)) return fail('--scope takes mine or all', opts);
  const own = opts.scope === 'all' ? null : ownPaths(opts);
  if (own?.length === 0 || (opts.scope === 'mine' && !own)) return fail('--scope mine needs --files <file or folder>,…: the files this agent owns', opts);
  const b = runBuild(folder);
  if (!b.found) return fail('sem-design not found: install it from https://docs.semarchy.com/saas/guides/design/start/install-design-cli', opts);
  if (b.busy) {
    if (!opts.json) { out(`NOT RUN — ${busyText(b.busy)}\n`); process.exit(BUSY_EXIT); }
    return emit({ schemaVersion: SCHEMA_VERSION, ok: false, busy: b.busy, error: busyText(b.busy), findings: [] }, opts, BUSY_EXIT);
  }
  const { found, ...rest } = b;
  if (!own) return emit({ schemaVersion: SCHEMA_VERSION, ...rest }, opts, b.ok ? 0 : 1);
  const n = narrow(b, own);
  const result = { schemaVersion: SCHEMA_VERSION, ...rest, ok: n.ownOk, buildOk: b.ok, scope: { files: own.map(p => path.relative(process.cwd(), p) || '.') }, findings: n.findings, elsewhere: n.elsewhere };
  if (!opts.json) {
    const head = b.ok ? 'OK — build green' : `${n.ownOk ? 'OK for your files' : 'NOT OK'} — build FAILED: ${n.findings.length} error(s) in your files`;
    const other = n.elsewhere.errors ? `${n.elsewhere.errors} error(s) in files you did not list (not yours: the owner fixes them)` : '';
    out([head, other, ...n.findings.map(findingText)].filter(Boolean).join('\n') + '\n');
    process.exit(n.ownOk ? 0 : 1);
  }
  emit(result, opts, n.ownOk ? 0 : 1);
}

// After a write: build, then lint, in the same call (`--check`), so a group costs one round trip.
// With own files (--scope mine), each result is narrowed to them.
function checkAfterWrite(folder, own = null) {
  const b = runBuild(folder);
  const ws = loadWorkspace(folder);
  const lintFindings = [...ws.parseErrors, ...runLint(ws).findings];
  let build = !b.found ? { ok: null, skipped: 'sem-design not found', findings: [] }
    : b.busy ? { ok: null, busy: b.busy, skipped: busyText(b.busy), findings: [] }
      : { ok: b.ok, findings: b.findings };
  let lint = { ok: !lintFindings.some(isError), findings: lintFindings };
  if (own) { build = narrow(build, own); lint = narrow(lint, own); }
  const okOf = r => (own ? r.ownOk ?? r.ok : r.ok);
  return { build, lint, scope: own ? 'mine' : 'all', ok: okOf(build) !== false && !build.busy && okOf(lint) };
}

// What `apply` checks without --check: lint, narrowed to the files the bundle wrote. The build
// waits for the rendezvous (sdp-design orchestration recipe).
function lintOwn(folder, own) {
  const ws = loadWorkspace(folder);
  const findings = [...ws.parseErrors, ...runLint(ws).findings];
  return narrow({ ok: !findings.some(isError), findings }, own);
}

// The text of an own-files lint (plain apply, scaffold --apply without --check).
function lintText(lint) {
  const n = sev => lint.findings.filter(f => f.severity === sev).length;
  return [lint.findings.length ? `lint of this bundle's files: ${n('error')} error(s), ${n('warning')} warning(s)` : "lint of this bundle's files: clean",
    ...lint.findings.filter(f => f.severity !== 'info').map(findingText),
    ...(lint.elsewhere.errors ? [`${lint.elsewhere.errors} lint error(s) in files this bundle did not touch (not shown: \`lint\` lists them)`] : []),
    'Not built: the full build runs at the next rendezvous (`build`), or now with `--check` (sdp-design).'];
}

function checkText(c) {
  const count = (r, sev) => r.findings.filter(f => f.severity === sev).length;
  const scoped = c.scope === 'mine';
  const elsewhere = r => (scoped && r.elsewhere?.errors ? `; ${r.elsewhere.errors} error(s) in files this bundle did not touch` : '');
  const buildLine = c.build.skipped ? `build: skipped (${c.build.skipped})`
    : c.build.ok ? 'build: green'
      : scoped && c.build.ownOk ? `build: FAILED outside this bundle: ${c.build.elsewhere.errors} error(s) in files this bundle did not touch (not yours: the orchestrator routes them); none in this bundle's files`
        : `build: FAILED, ${c.build.findings.length} error(s)${scoped ? " in this bundle's files" : ''}${elsewhere(c.build)}`;
  const lintLine = c.lint.findings.length
    ? `lint: ${count(c.lint, 'error')} error(s), ${count(c.lint, 'warning')} warning(s)${scoped ? " in this bundle's files" : ''}${elsewhere(c.lint)}`
    : `lint: clean${scoped ? " in this bundle's files" : ''}${elsewhere(c.lint)}`;
  const body = [...c.build.findings, ...c.lint.findings.filter(f => f.severity !== 'info')].map(findingText);
  return [buildLine, lintLine, ...body].join('\n');
}

// ---------------------------------------------------------------- apply
// Sunset: when `sem-design data-product generate` covers the patterns the agent writes (P3).
//   apply <bundle.yaml> --data-product-folder src/<DP> [--merge] [--check [--scope mine]] [--dry-run] [--no-overwrite]
// --merge: a document whose file exists is a patch (only what changes; see apply.mjs).
// Without --check: write, then lint the bundle's own files (fast; nothing else reported in full).
// --check: write, build the whole data product and lint it. --scope mine: findings outside the
// bundle's files are only counted, and do not change the exit code.
// Writes hold <project>/.sdp/apply.lock: a second apply waits up to 5 s, then is refused whole.

function apply(opts) {
  const [bundle] = opts._;
  const folder = opts['data-product-folder'];
  const usage = 'usage: apply <bundle.yaml> --data-product-folder src/<DataProduct> [--merge] [--check [--scope mine]] [--dry-run] [--no-overwrite]';
  if (!bundle || !folder) return fail(usage, opts);
  if (!fs.existsSync(bundle)) return fail(`no such bundle: ${bundle}`, opts);
  if (opts.merge && opts['no-overwrite']) return fail('--merge changes existing files: it cannot go with --no-overwrite', opts);
  if (opts.scope !== undefined && !['mine', 'all'].includes(opts.scope)) return fail('--scope takes mine or all', opts);
  const r = applyBundle(bundle, folder, { dryRun: !!opts['dry-run'], noOverwrite: !!opts['no-overwrite'], merge: !!opts.merge });
  const written = r.errors.length === 0;
  const own = [...r.created, ...r.updated, ...r.unchanged].map(f => path.resolve(f));
  const check = written && r.written && opts.check ? checkAfterWrite(folder, opts.scope === 'mine' ? own : null) : null;
  const lint = written && r.written && !opts.check ? lintOwn(folder, own) : null;
  const ok = written && (check ? check.ok : lint ? lint.ownOk : true);
  if (!opts.json) {
    const lines = [`${written ? (r.written ? 'written' : 'dry run') : 'NOT written'}: ${r.created.length} created, ${r.updated.length} updated${r.merged ? ` (${r.merged.length} merged)` : ''}, ${r.unchanged.length} unchanged`];
    // A patch whose _package or _name is mistyped creates a new, incomplete object: say which.
    if (r.merged) for (const c of r.created) lines.push(`  + ${c} (new: nothing to merge into)`);
    for (const n of r.notes ?? []) lines.push(`note ${n.where}: ${n.message}`);
    for (const w of r.warnings ?? []) lines.push(`WARNING ${w.where}: ${w.message}`);
    for (const e of r.errors) lines.push(`ERROR ${e.where}: ${e.message}`);
    if (check) lines.push(checkText(check));
    else if (lint) lines.push(...lintText(lint));
    out(lines.join('\n') + '\n');
    process.exit(ok ? 0 : 1);
  }
  emit({ schemaVersion: SCHEMA_VERSION, ok, ...r, ...(check ? { scope: check.scope, build: check.build, lint: check.lint } : lint ? { lint: { scope: 'bundle', ...lint } } : {}) }, opts, ok ? 0 : 1);
}

// ---------------------------------------------------------------- scaffold
// Sunset: `sem-design data-product generate` (P3).
//   scaffold <Entity>… --data-product-folder src/<DP> [--apply [--check [--scope mine]]] [--out <bundle.yaml>] [--no-children]
//            [--plain] [--lang <language>] [--application]
// Without --apply: prints the bundle (or writes it to --out) for review. With --apply: writes the
// new objects through apply, never over an existing file. Refined screens by default, labels in
// the design language (--lang, else DESIGN.md); --plain: the Design extension's shapes;
// --application: an application over these entities.

function scaffoldCommand(opts) {
  const names = opts._.flatMap(n => String(n).split(/[\s,]+/)).filter(Boolean);
  const folder = opts['data-product-folder'];
  if (!names.length || !folder) return fail('usage: scaffold <Entity>… --data-product-folder src/<DataProduct> [--apply [--check [--scope mine]]] [--out <bundle.yaml>] [--no-children] [--plain] [--lang <language>] [--application]', opts);
  const ws = loadWorkspace(folder);
  const r = planScaffold(ws, names, { children: !opts['no-children'], plain: !!opts.plain, lang: typeof opts.lang === 'string' ? opts.lang : null, application: !!opts.application });
  if (r.error) return fail(r.error, opts);
  const summary = { schemaVersion: SCHEMA_VERSION, ok: true, language: r.language, objects: r.objects, kept: r.kept, notes: r.notes };
  if (opts.apply) {
    if (!r.objects.length) {
      if (opts.json) return emit({ ...summary, created: [], applied: true }, opts, 0);
      out(`nothing to create: ${r.kept.length} existing object(s) already cover these entities\n`);
      process.exit(0);
    }
    const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'sdp-scaffold-')), 'scaffold.yaml');
    fs.writeFileSync(file, r.bundle);
    const a = applyBundle(file, folder, { noOverwrite: true });
    const written = a.errors.length === 0;
    // Like apply: without --check, lint the files just written; the build waits for the rendezvous.
    const own = a.created.map(f => path.resolve(f));
    const check = written && opts.check ? checkAfterWrite(folder, opts.scope === 'mine' ? own : null) : null;
    const lint = written && !opts.check ? lintOwn(folder, own) : null;
    const ok = written && (check ? check.ok : lint ? lint.ownOk : true);
    if (!opts.json) {
      out([`${written ? 'written' : 'NOT written'}: ${a.created.length} created, ${r.kept.length} existing object(s) reused`, ...a.created.map(c => `  + ${c}`), ...r.kept.map(k => `  = ${k}`), ...r.notes.map(n => `  note: ${n}`), ...a.errors.map(e => `ERROR ${e.message}`),
        ...(check ? [checkText(check)] : lint ? lintText(lint) : []), written ? 'Adapt: patches with only the changes, applied with apply --merge (sdp-design bundles recipe).' : ''].filter(Boolean).join('\n') + '\n');
      process.exit(ok ? 0 : 1);
    }
    return emit({ ...summary, ok, applied: written, created: a.created, errors: a.errors, ...(check ? { scope: check.scope, build: check.build, lint: check.lint } : lint ? { lint: { scope: 'bundle', ...lint } } : {}) }, opts, ok ? 0 : 1);
  }
  if (typeof opts.out === 'string') {
    fs.writeFileSync(opts.out, r.bundle);
    if (!opts.json) { out(`${r.objects.length} object(s) in ${opts.out}; ${r.kept.length} existing reused.${r.notes.map(n => `\nnote: ${n}`).join('')}\nReview it, then: apply ${opts.out} --data-product-folder ${folder}\n`); process.exit(0); }
    return emit({ ...summary, bundle: opts.out }, opts, 0);
  }
  if (opts.json) return emit({ ...summary, bundle: r.bundle }, opts, 0);
  out(r.bundle);
  process.exit(0);
}

// ---------------------------------------------------------------- hook
//   hook session-start|pre-tool|post-tool|stop   reads the host's hook JSON on stdin
// Always exits 0: a hook that fails must never block the user (Copilot CLI denies a tool when a
// pre-tool hook exits non-zero). Claude Code format; see tools/bridge/hooks.mjs.

function hook(opts) {
  const [event] = opts._;
  try {
    const input = JSON.parse(fs.readFileSync(0, 'utf8') || '{}');
    const r = runHook(event, input);
    const answer = r && toClaude(event, r);
    if (answer) out(JSON.stringify(answer) + '\n');
  } catch { /* fail open */ }
  process.exit(0);
}

// ---------------------------------------------------------------- guide
// Not a product capability: how this plugin hands its own knowledge to the agent.
//   guide [<skill>|<skill>/<recipe>…] [--group model|quality|screens|apps|look|extras|cli|process]
//         [--compact] [--no-recipes] [--part <n>] [--max-bytes <n>] [--json]
// Every answer fits in --max-bytes (default 16000): over it, skill bodies and a recipe index.

function guideCommand(opts) {
  const names = opts._.flatMap(n => String(n).split(/[\s,]+/)).filter(Boolean);
  const group = typeof opts.group === 'string' ? opts.group : undefined;
  const part = opts.part === undefined ? 1 : Number(opts.part);
  const maxBytes = opts['max-bytes'] === undefined ? undefined : Number(opts['max-bytes']);
  if (!Number.isInteger(part) || (maxBytes !== undefined && !(maxBytes >= 2000))) return fail('--part takes a number from 1, --max-bytes a number from 2000', opts);
  const again = ['guide', ...names, ...(group ? ['--group', group] : []), ...(opts.compact ? ['--compact'] : []), ...(opts['no-recipes'] ? ['--no-recipes'] : []), ...(maxBytes ? ['--max-bytes', maxBytes] : [])].join(' ');
  // Screens, applications and the look follow the house style: it opens the group's first part,
  // inside the same byte budget.
  let tail = '';
  if (['screens', 'apps', 'look'].includes(group)) {
    const g = effectiveGuidelines(findProjectRoot());
    tail = `<!-- guidelines (${g.source}) -->\n${guidelinesSource(g)} Follow them; ask the user before going against one (sources: \`guidelines\`).\n\n${guidelinesText(g, group, { brief: true })}\n\n---\n\n`;
  }
  const budget = (maxBytes ?? GUIDE_MAX_BYTES) - Buffer.byteLength(tail);
  const r = loadGuide({ names, group, withRecipes: !opts['no-recipes'], compact: !!opts.compact, part, again, maxBytes: budget });
  if (r.error) return fail(r.error, opts);
  if (tail && r.part === 1) r.text = tail + r.text;
  if (opts.json) return emit({ schemaVersion: SCHEMA_VERSION, ok: true, mode: r.mode, part: r.part, parts: r.parts, skills: r.skills, recipes: r.recipes, text: r.text }, opts, 0);
  out(r.text + '\n');
  process.exit(0);
}

// ---------------------------------------------------------------- guidelines
// Not a product capability: the house style this plugin proposes, replaced by the project's.
//   guidelines [--group <group>] [--json]

function guidelinesCommand(opts) {
  const g = effectiveGuidelines(findProjectRoot());
  const group = typeof opts.group === 'string' ? opts.group : undefined;
  if (group && !GROUPS.includes(group)) return fail(`unknown group ${group}: use ${GROUPS.join(', ')}`, opts);
  const ok = g.problems.length === 0;
  if (opts.json) return emit({ schemaVersion: SCHEMA_VERSION, ok, source: g.source, file: g.file, problems: g.problems,
    rules: g.sections.flatMap(s => s.rules.map(r => ({ id: r.id, section: s.title, groups: s.groups, params: r.params, off: r.off, text: r.text }))) }, opts, ok ? 0 : 1);
  out(`${guidelinesSource(g)}\n${g.problems.map(p => `PROBLEM ${p}\n`).join('')}\n${guidelinesText(g, group)}\n`);
  process.exit(ok ? 0 : 1);
}

// ---------------------------------------------------------------- tenant-check
// Sunset: replaced by `sem-design data-product validate --target <tenant>` (P7).

function tenantCheck(opts) {
  const ws = loadWorkspace(opts['data-product-folder']);
  const roles = collectRoles(ws);
  const pr = platformRoles(run, typeof opts.profile === 'string' ? opts.profile : undefined);
  if (pr.error) {
    return emit({ schemaVersion: SCHEMA_VERSION, ok: false, skipped: true, reason: pr.error,
      rolesNamed: [...new Set(roles.map(x => x.role))] }, opts, 1);
  }
  const findings = roleFindings(roles, pr.roles);
  emit({ schemaVersion: SCHEMA_VERSION, ok: findings.length === 0, findings }, opts, findings.length ? 1 : 0);
}

// ---------------------------------------------------------------- semql
// What a SemQL expression can name (tools/semql.mjs): unverified, from the SEML and the docs.
//   semql entities | dbtype | context <EntityQN> [<componentType> [<property>]] [--view GD|MD|SD|…]

function semql(opts) {
  const [sub, entity, componentType] = opts._;
  if (!['entities', 'dbtype', 'context'].includes(sub) || (sub === 'context' && !entity)) return fail('usage: semql entities | dbtype | context <EntityQN> [<componentType> [<property>]] [--view GD|MD|SD|…] --data-product-folder src/<DataProduct>', opts);
  if (!opts['data-product-folder']) return fail('missing --data-product-folder src/<DataProduct>', opts);
  const ws = loadWorkspace(opts['data-product-folder']);
  const view = typeof opts.view === 'string' ? opts.view.toUpperCase() : 'GD';
  const result = sub === 'entities' ? { entities: semqlEntities(ws) } : sub === 'dbtype' ? { databaseType: databaseType(ws) } : semqlContext(ws, entity, { componentType: componentType ?? null, view });
  if (!result) return fail(`${entity} is not an entity of this data product: semql entities lists them.`, opts);
  if (opts.json) return emit({ schemaVersion: SCHEMA_VERSION, ok: true, source: 'seml', verified: false, result }, opts, 0);
  out((sub === 'entities' ? result.entities.map(x => `${x.name} (${x.entityType})`).join('\n') : sub === 'dbtype' ? String(result.databaseType ?? 'unknown: the DataProductProfile sets no modelConfiguration.type') : contextText(result)) + '\n');
  process.exit(0);
}

// ---------------------------------------------------------------- prove
// Read-only questions to the tenant around a deploy (tools/prove.mjs). Sunset: prove check →
// `sem-design data-product validate --target <tenant>` (P7) and a `sem` "who am I" read; prove
// wait → a deploy that waits for the real outcome instead of FAILED after a gateway timeout.
//   prove check --data-location <DL> --data-product-folder src/<DP> [--profile <sem profile>]
//   prove wait --data-location <DL> [--since <iso-date>] [--timeout <s>] [--interval <s>] [--profile <p>]
//   prove plan --data-product-folder src/<DP> [--write] [--offline] [--profile <p>]
//   prove datasources [--data-location <DL>] [--profile <p>]

async function prove(opts) {
  const [sub] = opts._;
  const dataLocation = typeof opts['data-location'] === 'string' ? opts['data-location'] : undefined;
  const profile = typeof opts.profile === 'string' ? opts.profile : undefined;
  if (sub === 'plan') {
    if (!opts['data-product-folder']) return fail('usage: prove plan --data-product-folder src/<DataProduct> [--write] [--offline] [--profile <sem profile>]', opts);
    const ws = loadWorkspace(opts['data-product-folder']);
    const r = provePlan(ws, { run, profile, offline: !!opts.offline });
    const w = opts.write ? writePlan(ws.projectRoot, r) : null;
    if (!opts.json) { out(planText(r, w) + '\n'); process.exit(r.ok ? 0 : 1); }
    return emit({ schemaVersion: SCHEMA_VERSION, ...r, ...(w ? { written: w.written, kept: w.kept } : {}) }, opts, r.ok ? 0 : 1);
  }
  if (sub === 'datasources') {
    const r = proveDatasources({ run, profile, dataLocation });
    if (!opts.json) { out(datasourcesText(r) + '\n'); process.exit(r.skipped ? 1 : 0); }
    return emit({ schemaVersion: SCHEMA_VERSION, ...r }, opts, r.skipped ? 1 : 0);
  }
  if (sub === 'check') {
    if (!opts['data-product-folder']) return fail('usage: prove check --data-location <DL> --data-product-folder src/<DataProduct> [--profile <sem profile>]', opts);
    const r = proveCheck(loadWorkspace(opts['data-product-folder']), { dataLocation, profile, run });
    return emit({ schemaVersion: SCHEMA_VERSION, ...r }, opts, r.skipped || r.findings.some(f => f.severity !== 'info') ? 1 : 0);
  }
  if (sub !== 'wait' || !dataLocation) return fail('usage: prove wait --data-location <DL> [--since <iso-date>] [--timeout <seconds>] [--interval <seconds>] [--profile <sem profile>] | prove check … | prove plan … | prove datasources …', opts);
  const num = (k, d) => (opts[k] === undefined ? d : Number(opts[k]));
  const timeout = num('timeout', 100), interval = num('interval', 15);
  if (!(timeout >= 0) || !(interval >= 0)) return fail('--timeout and --interval take a number of seconds', opts);
  const since = typeof opts.since === 'string' ? opts.since : undefined;
  if (opts.since !== undefined && (since === undefined || Number.isNaN(Date.parse(since)))) return fail('--since takes a date, for example 2026-10-14T09:30:00Z (the time just before the deploy)', opts);
  const r = await proveWait({ dataLocation, since, timeout, interval, profile, run });
  if (!opts.json) { out(waitText(r) + '\n'); process.exit(r.ok ? 0 : 1); }
  emit({ schemaVersion: SCHEMA_VERSION, ...r }, opts, r.ok ? 0 : 1);
}

// ---------------------------------------------------------------- docs
// Sunset: `get` becomes a plain fetch once docs.semarchy.com serves Markdown pages (docs ask).
//   docs get <page> [<page> …] [--section <heading words>]…   pages are URLs or paths
//   docs search <words>                                        titles and paths from llms.txt

async function docs(opts) {
  const [sub, ...args] = opts._;
  const { docsGet, docsSearch, setCacheDir } = await import('./docs.mjs');
  if (typeof opts['cache-dir'] === 'string') setCacheDir(opts['cache-dir']);
  if (sub === 'search') {
    if (!args.length) return fail('usage: docs search <words>', opts);
    const r = await docsSearch(args, Number(opts.limit) || 8);
    if (opts.json) return emit({ schemaVersion: SCHEMA_VERSION, ok: true, ...r }, opts, 0);
    const lines = r.results.map(e => `${e.path}  ${e.title}${e.description ? ` — ${e.description}` : ''}`);
    out(`${r.index.error ? `STALE index: ${r.index.error}\n` : ''}${lines.join('\n') || 'no match'}\n`);
    process.exit(0);
  }
  if (sub !== 'get' || !args.length) return fail('usage: docs get <page> [<page> …] [--section <heading words>] | docs search <words>', opts);
  const sections = [].concat(opts.section ?? []).filter(s => typeof s === 'string');
  const pages = await docsGet(args, sections);
  const ok = pages.every(p => p.status === 'live' || p.status === 'stale');
  if (opts.json) return emit({ schemaVersion: SCHEMA_VERSION, ok, pages }, opts, ok ? 0 : 1);
  const text = pages.map(p => {
    const head = p.status === 'live'
      ? `<!-- ${p.url} · live ${p.fetchedAt}${p.changedSinceLastCopy ? ' · changed since the last copy' : ''} -->`
      : p.status === 'stale'
        ? `<!-- ${p.url} · STALE: ${p.error}. Tell the user this page may be outdated. -->`
        : `<!-- ${p.url} · ${p.status.toUpperCase()}: ${p.error} -->`;
    const title = p.title && !/^# /.test(p.text ?? '') ? `# ${p.title}` : '';
    return [head, title, p.text ?? ''].filter(Boolean).join('\n');
  });
  out(text.join('\n\n') + '\n');
  process.exit(ok ? 0 : 1);
}

// ---------------------------------------------------------------- brand
// Sunset: when the product validates images and imports a library from the data product.
//   brand check <branding/Library>    brand pack <branding/Library> [--out <zip>]
//   brand verify <branding/Library> --archive <zip exported from the platform>

function brand(opts) {
  const [sub, folder] = opts._;
  if (!['check', 'pack', 'verify'].includes(sub) || !folder) return fail('usage: brand check|pack|verify <branding/Library> [--out <zip>] [--archive <exported zip>]', opts);
  if (sub === 'verify' && typeof opts.archive !== 'string') return fail('usage: brand verify <branding/Library> --archive <zip exported with sem dm admin image-libraries export>', opts);
  const r = sub === 'pack' ? brandPack(folder, typeof opts.out === 'string' ? opts.out : undefined) : sub === 'verify' ? brandVerify(folder, opts.archive) : brandCheck(folder);
  const failing = r.findings.some(x => x.severity !== 'info') || (sub === 'pack' && !r.packed);
  const result = { schemaVersion: SCHEMA_VERSION, ok: r.ok, library: r.library, files: r.files, findings: r.findings };
  if (sub === 'pack') Object.assign(result, { packed: r.packed, archive: r.archive, importCommand: r.importCommand });
  if (!opts.json && r.packed) out(`packed ${r.archive}\nimport (asks first, writes to the tenant): ${r.importCommand}\n`);
  emit(result, opts, failing ? 1 : 0);
}

// ---------------------------------------------------------------- dashboards
// Sunset: when the product validates dashboard applications and the names a data product uses.
//   dashboards catalog --data-product-folder src/<DP>
//   dashboards check|pack <dashboards/App> [--data-product-folder src/<DP>] [--out <zip>]

function dashboards(opts) {
  const [sub, folder] = opts._;
  const ws = opts['data-product-folder'] ? loadWorkspace(opts['data-product-folder']) : null;
  if (sub === 'catalog') {
    if (!ws) return fail('usage: dashboards catalog --data-product-folder src/<DataProduct>', opts);
    const c = sqlCatalog(ws);
    if (opts.json) return emit({ schemaVersion: SCHEMA_VERSION, ok: true, ...c }, opts, 0);
    out(catalogText(c) + '\n');
    process.exit(0);
  }
  if (!['check', 'pack'].includes(sub) || !folder) return fail('usage: dashboards catalog|check|pack <dashboards/App> [--data-product-folder src/<DP>] [--out <zip>]', opts);
  const r = sub === 'pack' ? dashboardPack(folder, typeof opts.out === 'string' ? opts.out : undefined, ws) : dashboardCheck(folder, ws);
  if (!ws) r.findings.push({ ruleId: 'SDP-DASH-SQL-NAME', severity: 'info', message: 'SQL table and column names were not checked: pass --data-product-folder src/<DataProduct>.' });
  const failing = r.findings.some(x => x.severity !== 'info') || (sub === 'pack' && !r.packed);
  const result = { schemaVersion: SCHEMA_VERSION, ok: r.ok, application: r.app, findings: r.findings };
  if (sub === 'pack') Object.assign(result, { packed: r.packed, archive: r.archive, importCommand: r.importCommand });
  if (!opts.json && r.packed) out(`packed ${r.archive}\nimport (asks first, writes to the tenant): ${r.importCommand}\n`);
  emit(result, opts, failing ? 1 : 0);
}

// ---------------------------------------------------------------- load
// Sunset: `sem dm data-locations loads create` validating its payload (product ask: sem loads).
//   load check <payload.json> --data-product-folder src/<DP>      offline; never calls the tenant

function load(opts) {
  const [sub, file] = opts._;
  if (sub !== 'check' || !file || !opts['data-product-folder']) return fail('usage: load check <payload.json> --data-product-folder src/<DataProduct>', opts);
  const r = loadCheck(file, loadWorkspace(opts['data-product-folder']));
  emit({ schemaVersion: SCHEMA_VERSION, ok: r.ok, entities: r.entities, findings: r.findings }, opts, r.ok ? 0 : 1);
}

// ---------------------------------------------------------------- main

const { command, opts } = parseArgs(process.argv.slice(2));
const commands = { capabilities, doctor, hook, guide: guideCommand, guidelines: guidelinesCommand, info, outline, lint, rules, design, build, apply, scaffold: scaffoldCommand, 'tenant-check': tenantCheck, prove, semql, docs, brand, dashboards, load };
for (const m of OPTIONAL) Object.assign(commands, m.commands?.({ fail, emit, out, loadWorkspace, SCHEMA_VERSION }) ?? {});
if (!commands[command]) {
  out(`sdp-bridge ${BRIDGE_VERSION}
Usage: node sdp-bridge.mjs <command> [--data-product-folder src/<DataProduct>] [--json]
       node sdp-bridge.mjs lint --data-product-folder src/<DataProduct> [--domain <domain>] [--rule <id>]
       node sdp-bridge.mjs rules [--domain <domain>]
       node sdp-bridge.mjs guide [<skill>|<skill>/<recipe>…] [--group <group>] [--compact] [--part <n>]
       node sdp-bridge.mjs guidelines [--group <group>]
       node sdp-bridge.mjs design check [--data-product-folder src/<DataProduct>]
       node sdp-bridge.mjs apply <bundle.yaml> --data-product-folder src/<DataProduct> [--merge] [--check] [--dry-run]
       node sdp-bridge.mjs scaffold <Entity>… --data-product-folder src/<DataProduct> [--apply] [--out <bundle.yaml>] [--plain] [--lang <language>] [--application]
       node sdp-bridge.mjs docs get <page>… [--section <heading>]… | docs search <words>
       node sdp-bridge.mjs brand check|pack|verify branding/<Library> [--archive <exported zip>]
       node sdp-bridge.mjs dashboards catalog|check|pack [dashboards/<App>] --data-product-folder src/<DataProduct>
       node sdp-bridge.mjs load check <payload.json> --data-product-folder src/<DataProduct>
${OPTIONAL.map(m => m.usage ?? '').join('')}       node sdp-bridge.mjs prove check --data-location <DL> --data-product-folder src/<DataProduct>
       node sdp-bridge.mjs prove wait --data-location <DL> [--since <iso-date>] [--timeout <seconds>]
       node sdp-bridge.mjs prove plan --data-product-folder src/<DataProduct> [--write] [--offline]
       node sdp-bridge.mjs prove datasources [--data-location <DL>]
       node sdp-bridge.mjs semql entities | dbtype | context <EntityQN> [<componentType>] [--view GD|MD|SD|…]
Commands: ${Object.keys(commands).join(', ')}
`);
  process.exit(command ? 2 : 0);
}
try { await commands[command](opts); } catch (e) { fail(e.message, opts); }
