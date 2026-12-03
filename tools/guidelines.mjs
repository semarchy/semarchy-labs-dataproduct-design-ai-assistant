// `guidelines`: the house style in force for a project. The plugin ships GUIDELINES.md; a
// GUIDELINES.md at the project root replaces it, or changes some rules when it starts with
// `Extends: plugin`. Rules are lines `- **<GL-ID>** [`k=v, …`] text`; `{k}` in the text is the
// parameter. Lint rules that check a guideline read its parameters here and stay silent when
// the guideline is not in force.
// Not a product capability: how this plugin hands its default style to the agent.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalise } from './bridge/frontmatter.mjs';

export const PLUGIN_FILE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../GUIDELINES.md');
const RULE = /^- \*\*(GL-[A-Z0-9-]+)\*\*(?:\s+`([^`]*)`)?\s*(.*)$/;
const SECTION = /^##\s+(.+?)(?:\s+\(groups:\s*([^)]*)\))?\s*$/;

function parseParams(s) {
  const params = {};
  for (const part of (s ?? '').split(',').map(x => x.trim()).filter(Boolean)) {
    const m = part.match(/^([a-zA-Z]\w*)\s*=\s*(.+)$/);
    if (m) params[m[1]] = /^-?\d+(\.\d+)?$/.test(m[2]) ? Number(m[2]) : m[2];
  }
  return params;
}

// A guidelines file as sections of rules. A rule's text runs on over its indented lines.
export function parse(text) {
  const lines = normalise(text).split('\n');
  const extendsPlugin = lines.some(l => /^Extends:\s*plugin\s*$/i.test(l.trim()));
  const sections = [];
  const problems = [];
  let section = null;
  let rule = null;
  for (const [i, line] of lines.entries()) {
    const s = line.match(SECTION);
    if (s) {
      section = { title: s[1].trim(), groups: (s[2] ?? '').split(',').map(g => g.trim()).filter(Boolean), rules: [] };
      sections.push(section);
      rule = null;
      continue;
    }
    const r = line.match(RULE);
    if (r) {
      if (!section) { section = { title: 'Rules', groups: [], rules: [] }; sections.push(section); }
      const off = /^off\.?$/i.test(r[3].trim());
      rule = { id: r[1], params: parseParams(r[2]), text: r[3].trim(), off, line: i + 1 };
      section.rules.push(rule);
      continue;
    }
    if (rule && /^\s{2,}\S/.test(line)) rule.text += ' ' + line.trim();
    else if (/^- \*\*GL/.test(line)) problems.push(`line ${i + 1}: not read as a rule (expected - **GL-ID** text)`);
    else rule = null;
  }
  const seen = new Set();
  for (const sec of sections) for (const r of sec.rules) {
    if (seen.has(r.id)) problems.push(`line ${r.line}: ${r.id} appears twice`);
    seen.add(r.id);
  }
  return { extendsPlugin, sections, problems };
}

// The project's own file, from the project root, else the plugin's.
export function effective(projectRoot) {
  const plugin = parse(fs.readFileSync(PLUGIN_FILE, 'utf8'));
  const own = projectRoot && path.join(projectRoot, 'GUIDELINES.md');
  if (!own || !fs.existsSync(own)) return { source: 'plugin', file: PLUGIN_FILE, ...plugin };
  const project = parse(fs.readFileSync(own, 'utf8'));
  if (!project.extendsPlugin) return { source: 'project', file: own, ...project };
  // Extends: each project rule replaces the plugin rule of the same id, or joins its own section.
  const byId = new Map(project.sections.flatMap(s => s.rules.map(r => [r.id, { rule: r, section: s }])));
  const sections = plugin.sections.map(s => ({ ...s, rules: s.rules.map(r => byId.get(r.id)?.rule ?? r) }));
  const known = new Set(plugin.sections.flatMap(s => s.rules.map(r => r.id)));
  for (const s of project.sections) {
    const added = s.rules.filter(r => !known.has(r.id));
    if (!added.length) continue;
    const same = sections.find(x => x.title === s.title);
    if (same) same.rules.push(...added);
    else sections.push({ ...s, rules: added });
  }
  return { source: 'project extends plugin', file: own, extendsPlugin: true, sections, problems: project.problems };
}

// A rule in force, with its parameters; null when absent or off.
export function guideline(projectRoot, id) {
  for (const s of effective(projectRoot).sections) {
    const r = s.rules.find(x => x.id === id);
    if (r) return r.off ? null : r;
  }
  return null;
}

const render = r => r.text.replace(/\{(\w+)\}/g, (m, k) => (k in r.params ? String(r.params[k]) : m));

// Markdown of the rules in force, for one group (`guide --group`) or all. `brief` drops the
// closing source of each rule: `guidelines` shows them, `guide` only needs the rule.
export function text(g, group, { brief = false } = {}) {
  const parts = [];
  for (const s of g.sections) {
    if (group && s.groups.length && !s.groups.includes(group)) continue;
    const rules = s.rules.filter(r => !r.off);
    const line = r => (brief ? render(r).replace(/\s*\((?:[^()]|\([^()]*\))*\)\.?$/, '.') : render(r));
    if (rules.length) parts.push(`**${s.title}**\n${rules.map(r => `- ${r.id}: ${line(r)}`).join('\n')}`);
  }
  return parts.join('\n\n');
}

export function sourceLine(g) {
  return g.source === 'plugin'
    ? 'Guidelines in force: the plugin default (no GUIDELINES.md at the project root).'
    : `Guidelines in force: ${path.basename(g.file)} at the project root${g.extendsPlugin ? ', over the plugin default' : ''}.`;
}
