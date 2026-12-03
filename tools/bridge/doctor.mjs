// Readiness: the tools this plugin needs, checked against the versions plugin.json declares
// (extensions["com.semarchy"].requires and testedWith). Read-only: it runs version commands only.
// Below the floor a tool is blocking; above the declared range or the tested versions it works in
// capabilities-only mode (use what `capabilities` lists, report what breaks).

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const PLUGIN = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const INSTALL = {
  node: 'https://nodejs.org',
  'sem-design': 'https://docs.semarchy.com/saas/guides/design/start/install-design-cli',
  sem: 'https://docs.semarchy.com/saas/guides/admin/install-platform-cli',
};

export function declared() {
  const m = JSON.parse(fs.readFileSync(path.join(PLUGIN, 'plugin.json'), 'utf8'));
  const ext = m.extensions?.['com.semarchy'] ?? {};
  return { plugin: m.version, requires: ext.requires ?? {}, testedWith: ext.testedWith ?? {}, status: ext.status ?? null, notice: ext.notice ?? null };
}

const parse = v => (String(v ?? '').match(/(\d+)(?:\.(\d+))?(?:\.(\d+))?/) ?? []).slice(1, 4).map(x => Number(x ?? 0));
const cmp = (a, b) => { for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] - b[i]; return 0; };

// ">=2.0.0 <2.5.0", ">=20", "*": every comparator must hold.
export function satisfies(version, range) {
  if (!range || range.trim() === '*') return true;
  const v = parse(version);
  return range.trim().split(/\s+/).every(c => {
    const [, op, want] = c.match(/^(>=|<=|>|<|=)?(.+)$/) ?? [];
    const d = cmp(v, parse(want));
    return { '>=': d >= 0, '<=': d <= 0, '>': d > 0, '<': d < 0, '=': d === 0, undefined: d === 0 }[op];
  });
}

function version(cmd, args) {
  const r = spawnSync(cmd, args, { encoding: 'utf8', shell: process.platform === 'win32' });
  if (r.error || r.status !== 0) return null;
  return `${r.stdout ?? ''}${r.stderr ?? ''}`.trim().split('\n')[0].replace(/^Version:\s*/i, '').trim();
}

// One required tool: missing or too old (blocking); too new or untested (warning); or ok.
export function verdict(name, found, range, tested = []) {
  if (!found) return { name, status: 'missing', version: null, required: range ?? '*', fix: `Install it: ${INSTALL[name] ?? name}` };
  if (!satisfies(found, range)) {
    const floor = (range.match(/>=?\s*([\d.]+)/) ?? [])[1];
    if (!floor || cmp(parse(found), parse(floor)) < 0) return { name, status: 'too-old', version: found, required: range, fix: `This plugin needs ${name} ${range}: ${INSTALL[name] ?? 'upgrade it'}` };
    return { name, status: 'too-new', version: found, required: range, fix: `Newer than this plugin supports (${range}): use only what \`capabilities\` lists, and check for a plugin update.` };
  }
  const newest = tested.map(parse).sort(cmp).pop();
  if (newest && cmp(parse(found), newest) > 0) return { name, status: 'untested', version: found, required: range, fix: `Tested up to ${tested.join(', ')}: use what \`capabilities\` lists and report what breaks.` };
  return { name, status: 'ok', version: found, required: range ?? '*' };
}

export function compatibility() {
  const { requires, testedWith } = declared();
  return verdict('sem-design', version('sem-design', ['--version']), requires['sem-design'], testedWith['sem-design']);
}

export function doctor() {
  const { plugin, requires, testedWith } = declared();
  const checks = [
    verdict('node', process.version, requires.node),
    verdict('sem-design', version('sem-design', ['--version']), requires['sem-design'], testedWith['sem-design']),
    verdict('sem', version('sem', ['version']), requires.sem, testedWith.sem),
  ];
  const optional = [['git', 'git', ['--version']], ['Claude Code', 'claude', ['--version']], ['GitHub Copilot CLI', 'copilot', ['--version']], ['Codex CLI', 'codex', ['--version']], ['VS Code', 'code', ['--version']]]
    .map(([name, cmd, args]) => ({ name, version: version(cmd, args) }))
    .map(o => ({ ...o, status: o.version ? 'ok' : 'absent' }));
  const blocking = checks.filter(c => ['missing', 'too-old'].includes(c.status)).length;
  const hosts = optional.filter(o => o.name !== 'git' && o.status === 'ok').length;
  return { plugin, ok: blocking === 0, blocking, checks, optional, agentHosts: hosts };
}

export function doctorText(r) {
  const rows = [...r.checks, ...r.optional];
  const width = Math.max(...rows.map(x => x.name.length));
  const lines = rows.map(x => `${x.status.padEnd(9)} ${x.name.padEnd(width)}  ${x.version ?? 'not found'}${x.required && x.required !== '*' ? `  (needs ${x.required})` : ''}${x.fix ? `\n${' '.repeat(11 + width)}→ ${x.fix}` : ''}`);
  if (!r.agentHosts) lines.push('', 'No agent host found: install Claude Code, GitHub Copilot CLI, Codex or VS Code.');
  lines.push('', r.blocking ? `${r.blocking} required tool(s) missing or too old.` : `Ready (plugin ${r.plugin}).`);
  return lines.join('\n');
}
