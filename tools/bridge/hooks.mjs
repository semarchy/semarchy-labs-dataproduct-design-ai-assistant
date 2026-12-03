// Hooks: the plugin's gates, enforced by the host instead of left to the agent's memory.
// `sdp-bridge hook <event>` reads the host's JSON on stdin and answers in the host's format.
// The decisions are host-neutral (decide*); each host only has an adapter (toClaude).
//
// Every hook fails open: an internal error allows the action silently. The only hard deny is a
// secret written on a command line; the only allow is a narrow list of read-only `sem` commands.
// Each hook stays well under two seconds.
//
//   session-start  one line about the data product, the CLI and DESIGN.md
//   pre-tool       spec gate on the first SEML write of a session; command guard on Bash
//   post-tool      lint after SEML writes (new errors only); records build results
//   stop           block once while SEML changed since the last green build

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { loadWorkspace } from './workspace.mjs';
import { runLint } from '../rules/index.mjs';
import { designFindings, readDesign, parseDesign } from './design.mjs';
import { compatibility, declared } from './doctor.mjs';

// Optional modules add a hint to the session-start line, when present.
const FEEDBACK = new URL('../feedback.mjs', import.meta.url);
const { sessionHint = '' } = fs.existsSync(FEEDBACK) ? await import(FEEDBACK) : {};

// ---------------------------------------------------------------- session state

const stateFile = id => path.join(os.tmpdir(), 'sdp-hooks', `${String(id ?? 'none').replace(/[^\w-]/g, '_')}.json`);
export function loadState(id) { try { return JSON.parse(fs.readFileSync(stateFile(id), 'utf8')); } catch { return {}; } }
export function saveState(id, s) { fs.mkdirSync(path.dirname(stateFile(id)), { recursive: true }); fs.writeFileSync(stateFile(id), JSON.stringify(s)); }

// ---------------------------------------------------------------- where the data product is

// The data product folder a file belongs to (…/src/<DP>/…), or the one under cwd/src.
export function dataProductOf(file, cwd) {
  const p = path.resolve(cwd ?? '.', file ?? '');
  const m = p.split(path.sep).lastIndexOf('src');
  if (file && m >= 0 && p.split(path.sep).length > m + 1) return p.split(path.sep).slice(0, m + 2).join(path.sep);
  const src = path.join(cwd ?? '.', 'src');
  if (!fs.existsSync(src)) return null;
  const dp = fs.readdirSync(src).find(d => fs.existsSync(path.join(src, d)) && fs.statSync(path.join(src, d)).isDirectory()
    && fs.readdirSync(path.join(src, d)).some(f => /\.(DataProductProfile|Model)\.seml$/.test(f)));
  return dp ? path.join(src, dp) : null;
}

const isSemlWrite = (tool, input) => /^(Write|Edit|MultiEdit|create|edit|str_replace_editor)$/.test(tool ?? '') && /\.seml$/.test(input?.file_path ?? input?.path ?? '');
const BRIDGE_WRITE = /\bsdp-bridge(?:\.mjs)?\s+(?:apply\b(?![^\n]*--dry-run)|scaffold\b[^\n]*--apply)/;
const BUILD = /\bsem-design\s+data-product\s+build\b|\bsdp-bridge(?:\.mjs)?\s+build\b/;
const unattended = root => /accepted by default/i.test(parseDesign(readDesign(root)?.text ?? '').status ?? '');

// ---------------------------------------------------------------- decisions

export function decideSessionStart(input) {
  const dp = dataProductOf(null, input.cwd);
  if (!dp) return {};
  const root = path.dirname(path.dirname(dp));
  const compat = compatibility();
  const d = readDesign(root) ? parseDesign(readDesign(root).text) : null;
  const pending = d ? d.hypotheses.filter(h => /pending/i.test(h.status) && !/accepted by default/i.test(h.status)).length : 0;
  const cli = compat.status === 'missing' ? 'sem-design not found (sdp-bridge doctor)' : `sem-design ${compat.version} (${compat.status})`;
  const design = d ? `DESIGN.md ${d.status || 'without status'}${pending ? `, ${pending} suggestion(s) pending` : ''}` : 'no DESIGN.md';
  const { notice } = declared();
  return { context: `${notice ? `${notice} Tell the user this once. ` : ''}Semarchy data product ${path.basename(dp)}: ${cli}; ${design}. Skills: sdp-design (changes), sdp-discover (design), sdp-prove (deploy)${sessionHint}.` };
}

export function decidePreTool(input, state) {
  const tool = input.tool_name, ti = input.tool_input ?? {};
  if (tool === 'Bash' || tool === 'bash' || tool === 'shell') return guardCommand(String(ti.command ?? ''), state);
  if (!isSemlWrite(tool, ti) || state.gateAsked) return {};
  const dp = dataProductOf(ti.file_path ?? ti.path, input.cwd);
  if (!dp) return {};
  state.gateAsked = true;
  const errors = designFindings(path.dirname(path.dirname(dp)), null).findings.filter(f => f.severity === 'error' && f.ruleId !== 'SDP-DESIGN-MISSING');
  if (!errors.length) return {};
  return { decision: 'ask', reason: `The design is not validated yet (${errors.map(f => f.message).join(' ')}). Writing SEML now encodes guesses: validate DESIGN.md with sdp-discover first, or confirm to go on.` };
}

// Deploys and tenant writes need the user's yes; secrets never go on a command line.
export function guardCommand(cmd, state = {}) {
  if (/--(client-secret|api-key|password|token)[ =](?!["']?\$)["']?[^\s"'$]{6,}/.test(cmd)) {
    return { decision: 'deny', reason: 'A secret is written on the command line, where it stays in the shell history and the transcript. Sign in with `sem-design auth login --url <tenant>` or `sem auth login <url>` instead.' };
  }
  if (readOnlySem(cmd)) return { decision: 'allow', reason: 'Read-only sem command (sem-cli).' };
  if (/--enable-ai-preview\b/.test(cmd)) {
    const v = state.cliVersion ?? (state.cliVersion = compatibility().version);
    const [maj, min] = String(v ?? '').split('.').map(Number);
    if (maj > 2 || (maj === 2 && min >= 2)) return { decision: 'deny', reason: `sem-design ${v} rejects --enable-ai-preview (it exists only in 2.1): build without it.` };
  }
  if (/\bsem-design\s+(?:data-product|dm\s+data-location)\s+deploy\b/.test(cmd)) {
    return { decision: 'ask', reason: 'This deploys to a tenant. Confirm the tenant and the data location (sdp-prove), and that no integration batch is running.' };
  }
  if (/\bsem\s+(?!.*--read-only)(?:\S+\s+)*?(?:set|set-all|delete|create|import|assign|unassign|purge|drop)\b/.test(cmd)) {
    return { decision: 'ask', reason: 'This changes the tenant. Confirm the target first (sem-cli: reads use --read-only, writes need a yes).' };
  }
  if (/\bsem-design\b[^\n]*\s--force\b/.test(cmd)) {
    return { decision: 'ask', reason: '--force buys a build, not a runtime: what the validator rejects can be dropped at deploy. Confirm only if the user asked for it.' };
  }
  return {};
}

// A single `sem` command that cannot change anything, so the host need not ask (auto modes
// refused the read-only listings sdp-prove needs). Anything else keeps the decision above.
// Local reads: `sem version`, `sem profiles`, `sem logs …`. Platform reads: `sem dm|dg …` with
// --read-only (the CLI then refuses every change) whose command is a listing (sem 1.0.2 lists
// with the bare concept: `sem dm admin roles`) or a get/list/status/jobs/loads/… read.
const SHELL_META = /[;&|<>`$\n\r\\]/; // chaining, pipes, redirection, substitution, escapes
const SEM_BOOLEAN = new Set(['--json', '--jsonr', '--read-only', '-d', '--debug', '-h', '--help', '-f', '--follow']);
const SEM_READ_VERBS = new Set(['get', 'list', 'status', 'jobs', 'loads', 'integration-batches', 'deployments', 'job-executions', 'info']);
const SEM_LISTINGS = new Set(['data-locations', 'data-location', 'datasources', 'roles', 'role', 'users', 'user', 'image-libraries', 'rest-clients', 'role-mapping', 'applications', 'continuous-loads', 'data-notifications', 'notification-policies', 'job-definitions', 'variable-providers', 'notification-servers', 'plugin-bundles', 'translations', 'repository', 'license', 'queues', 'clusters', 'workflow-definitions', 'workflow-instances', 'user-task-instances']);
const SEM_NEVER = /^(?:set(?:-.*)?|delete|create|import|export|assign|unassign|upgrade|update|reset|cancel|kill|suspend|resume|start|stop|send|release|retry.*|refresh-.*|.*-suspend-on-error|purge.*|test|harvest|use|rename|read-write|login|logout|token|-o|--output(?:=.*)?|-i|--input(?:=.*)?|--force|--api-key(?:=.*)?|--password(?:=.*)?|--client-secret(?:=.*)?)$/;

function shellWords(cmd) {
  const words = [];
  for (const m of cmd.matchAll(/"([^"]*)"|'([^']*)'|(\S+)/g)) words.push(m[1] ?? m[2] ?? m[3]);
  return /^(?:[^"']|"[^"]*"|'[^']*')*$/.test(cmd) ? words : null; // an unbalanced quote: not one command
}

export function readOnlySem(command) {
  const cmd = String(command ?? '').trim();
  if (!/^sem(?:\.exe)?(?:\s|$)/.test(cmd) || SHELL_META.test(cmd)) return false;
  const words = shellWords(cmd)?.slice(1);
  if (!words || words.some(w => SEM_NEVER.test(w) || /["']/.test(w))) return false;
  const positional = [];
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    if (!w.startsWith('-')) positional.push(w);
    else if (!SEM_BOOLEAN.has(w) && !w.includes('=') && words[i + 1] !== undefined && !words[i + 1].startsWith('-')) i++; // a flag's value
  }
  const [head, ...rest] = positional;
  if (head === 'version' || head === 'profiles' || head === 'profile') return rest.length === 0;
  if (head === 'logs' || head === 'log') return rest.length === 0;
  if ((head !== 'dm' && head !== 'dg') || !words.includes('--read-only')) return false;
  return rest.some(w => SEM_READ_VERBS.has(w)) || SEM_LISTINGS.has(rest.at(-1));
}

export function decidePostTool(input, state) {
  const tool = input.tool_name, ti = input.tool_input ?? {};
  const out = typeof input.tool_response === 'string' ? input.tool_response : JSON.stringify(input.tool_response ?? '');
  const cmd = String(ti.command ?? '');
  if (/^(Bash|bash|shell)$/.test(tool ?? '') && BUILD.test(cmd) && !/--help/.test(cmd)) {
    // A scoped answer (`--scope mine`, `build --files`) can be ok for the agent's files while the
    // data product is red (`buildOk: false`): only a green data product clears the stop gate.
    const ok = /Build successful|"ok":\s*true/.test(out) && !/NOT OK|"ok":\s*false|"buildOk":\s*false|FAILED/.test(out);
    state.lastBuildOk = ok; state.lastBuildAt = Date.now();
    if (ok) state.dirty = false;
    if (!ok && /exit code 0|"cliExitCode":\s*0/i.test(out)) return { context: 'The build FAILED although the command exited 0: read its messages (sem-design-cli).' };
    return {};
  }
  const write = isSemlWrite(tool, ti) || (/^(Bash|bash|shell)$/.test(tool ?? '') && BRIDGE_WRITE.test(cmd));
  if (!write) return {};
  state.dirty = true; state.lastWriteAt = Date.now();
  // `--check` already built and linted: record the build, add nothing the output already says.
  if (/--check\b/.test(cmd)) {
    if (/build: green|"build":\s*\{\s*"ok":\s*true/.test(out)) { state.lastBuildOk = true; state.dirty = false; }
    return {};
  }
  // A plain apply already linted the files it wrote and counted the rest: add nothing.
  if (/\bapply\b/.test(cmd)) return {};
  const written = ti.file_path ?? ti.path;
  const dp = dataProductOf(written ?? cmd.match(/--data-product-folder\s+(\S+)/)?.[1], input.cwd);
  if (!dp) return {};
  const ws = loadWorkspace(dp);
  const errors = [...ws.parseErrors, ...runLint(ws).findings].filter(f => f.severity === 'error');
  const key = f => `${f.ruleId}|${f.file}|${f.path ?? ''}`;
  const seen = new Set(state.reported ?? []);
  const fresh = errors.filter(f => !seen.has(key(f)));
  state.reported = errors.map(key);
  if (!fresh.length) return {};
  // In full for the file just written; elsewhere only counted, since a parallel agent may own
  // those files and be half-way through them (sdp-design › orchestration).
  const mine = written ? fresh.filter(f => path.resolve(input.cwd ?? '.', f.file ?? '') === path.resolve(input.cwd ?? '.', written)) : fresh;
  const elsewhere = fresh.length - mine.length;
  const tail = elsewhere ? `\n${elsewhere} new error(s) in other files (\`sdp-bridge lint\` lists them; they may belong to another agent's work).` : '';
  if (!mine.length) return { context: `sdp lint: no new error in this file.${tail}` };
  const lines = mine.slice(0, 10).map(f => `${f.ruleId} ${f.file}: ${f.message}${f.fix ? ` Fix: ${f.fix}` : ''}`);
  return { context: `sdp lint found ${mine.length} new error(s) in this file:\n${lines.join('\n')}${mine.length > 10 ? `\n… and ${mine.length - 10} more (sdp-bridge lint).` : ''}${tail}` };
}

export function decideStop(input, state) {
  if (input.stop_hook_active || state.stopBlocked || !state.dirty) return {};
  const dp = dataProductOf(null, input.cwd);
  if (dp && unattended(path.dirname(path.dirname(dp)))) return {};
  state.stopBlocked = true;
  return { decision: 'block', reason: 'SEML changed since the last green build. Run build and lint (sdp-design § 3) before finishing, or tell the user why not.' };
}

// ---------------------------------------------------------------- host adapters

const EVENTS = { 'session-start': 'SessionStart', 'pre-tool': 'PreToolUse', 'post-tool': 'PostToolUse', stop: 'Stop' };

export function toClaude(event, r) {
  const name = EVENTS[event];
  if (event === 'pre-tool' && r.decision) return { hookSpecificOutput: { hookEventName: name, permissionDecision: r.decision, permissionDecisionReason: r.reason } };
  if (event === 'stop' && r.decision) return { decision: 'block', reason: r.reason };
  if (r.context) return { hookSpecificOutput: { hookEventName: name, additionalContext: r.context } };
  return null;
}

export function runHook(event, input) {
  // Paths in messages are relative to the session's folder, as the agent sees them.
  try { if (input.cwd) process.chdir(input.cwd); } catch { /* keep the current folder */ }
  const state = loadState(input.session_id);
  const decide = { 'session-start': decideSessionStart, 'pre-tool': decidePreTool, 'post-tool': decidePostTool, stop: decideStop }[event];
  if (!decide) return null;
  const r = decide(input, state);
  saveState(input.session_id, state);
  return r;
}
