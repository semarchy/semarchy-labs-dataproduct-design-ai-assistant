// `guide`: the skills and recipes of a whole group in one call, so the agent loads what a
// group of changes needs at once instead of one skill and one recipe per round trip. Groups
// come from each skill's `metadata.group`; the text is the skill files themselves.
//
// Every answer fits in MAX_BYTES: hosts keep only so much of one tool output (Copilot CLI
// saves anything over about 20 KB to a file, Claude Code over 30 KB), and an agent that gets a
// file path instead of the text spends round trips reading it in pieces. Over the cap, the
// answer is compact: skill bodies and an index of their recipes, recipes on request
// (`guide <skill>/<recipe>…`), in parts when even that is too long.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalise, splitFrontmatter } from './frontmatter.mjs';

const SKILLS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../skills');
// Build order of a new data product; `extras` and `cli` are loaded when a change needs them.
export const GROUPS = ['model', 'quality', 'screens', 'apps', 'look', 'extras', 'cli', 'process'];
export const MAX_BYTES = 16000;

// A clone made on Windows may hold CRLF line endings: every skill file is read as LF, and its
// frontmatter is parsed as YAML, the way hosts read it (bridge/frontmatter.mjs).
export function parseSkill(name, raw) {
  const { raw: fm, body, data } = splitFrontmatter(raw);
  return { name, group: data?.metadata?.group ?? fm.match(/^\s+group:\s*(\S+)/m)?.[1] ?? null, body: body.trim() };
}

export function skills() {
  return fs.readdirSync(SKILLS).filter(n => fs.existsSync(path.join(SKILLS, n, 'SKILL.md'))).sort()
    .map(name => parseSkill(name, fs.readFileSync(path.join(SKILLS, name, 'SKILL.md'), 'utf8')));
}

function recipes(name) {
  const dir = path.join(SKILLS, name, 'references/recipes');
  return fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.md')).sort().map(f => {
    const text = normalise(fs.readFileSync(path.join(dir, f), 'utf8')).trim();
    return { name: f.slice(0, -3), title: text.match(/^#\s+(?:Recipe:\s*)?(.+)$/m)?.[1].trim() ?? f.slice(0, -3), text };
  }) : [];
}

const bytes = s => Buffer.byteLength(s);
const SEP = '\n\n---\n\n';
const skillHead = s => `<!-- skill ${s.name} (group ${s.group}) -->`;
const recipeText = (skill, r) => `<!-- recipe ${skill}/${r.name} -->\n${r.text}`;

// names: skills (`sdp-forms`) and recipes (`sdp-forms/dynamic-read-only`).
// again: the command that asked, to name the next part.
export function guide({ names = [], group, withRecipes = true, compact = false, maxBytes = MAX_BYTES, part = 1, again = 'guide' } = {}) {
  const all = skills();
  if (group && !GROUPS.includes(group)) return { error: `unknown group ${group}: use ${GROUPS.join(', ')}` };
  const skillNames = names.filter(n => !n.includes('/'));
  const unknown = skillNames.filter(n => !all.some(s => s.name === n));
  if (unknown.length) return { error: `no skill named ${unknown.join(', ')}` };
  const asked = [];
  for (const n of names.filter(x => x.includes('/'))) {
    const [skill, recipe] = n.split('/');
    const known = all.some(s => s.name === skill);
    const r = known && recipes(skill).find(x => x.name === recipe);
    if (!r) return { error: `no recipe ${n}${known ? `: ${skill} has ${recipes(skill).map(x => x.name).join(', ') || 'none'}` : ''}` };
    asked.push({ skill, ...r });
  }
  const picked = all.filter(s => skillNames.includes(s.name) || (group && s.group === group)).map(s => ({ ...s, recipes: recipes(s.name) }));
  // Nothing asked: the index of groups and their skills, so the next call can pick one.
  if (!picked.length && !asked.length && !names.length && !group) {
    const index = GROUPS.map(g => `- \`--group ${g}\`: ${all.filter(s => s.group === g).map(s => s.name).join(', ')}`).join('\n');
    return { mode: 'index', part: 1, parts: 1, skills: all.map(s => ({ name: s.name, group: s.group, recipes: recipes(s.name).map(r => r.name) })), recipes: [],
      text: `# Groups\n\nLoad one with \`guide --group <group>\`, or name skills and recipes (\`guide sdp-forms sdp-forms/form-tabs\`).\n\n${index}` };
  }
  if (!picked.length && !asked.length) return { error: 'name skills, recipes (<skill>/<recipe>) or a --group' };
  const summary = {
    skills: picked.map(s => ({ name: s.name, group: s.group, recipes: s.recipes.map(r => r.name) })),
    recipes: asked.map(r => `${r.skill}/${r.name}`),
  };

  // Full: every body with its recipes, then the recipes asked for by name.
  const fullText = [
    ...picked.map(s => [skillHead(s), s.body, ...(withRecipes ? s.recipes.map(r => recipeText(s.name, r)) : [])].join('\n\n')),
    ...asked.map(r => recipeText(r.skill, r)),
  ].join(SEP);
  if (!compact && bytes(fullText) <= maxBytes) return { ...summary, mode: 'full', part: 1, parts: 1, text: fullText };

  // Compact: bodies with a recipe index; recipes asked for by name stay whole. A unit is never
  // split across parts.
  const units = [
    ...picked.map(s => [skillHead(s), s.body, ...(withRecipes && s.recipes.length
      ? [`Recipes of ${s.name}, on request (several in one call: \`… guide ${s.name}/<recipe> …\`):\n${s.recipes.map(r => `- ${s.name}/${r.name}: ${r.title}`).join('\n')}`]
      : [])].join('\n\n')),
    ...asked.map(r => recipeText(r.skill, r)),
  ];
  const pages = [];
  for (const u of units) {
    const last = pages.at(-1);
    if (last && bytes([...last, u].join(SEP)) <= maxBytes - 400) last.push(u);
    else pages.push([u]);
  }
  const parts = pages.length;
  if (part < 1 || part > parts) return { error: `part ${part} does not exist: this answer has ${parts} part(s)` };
  const why = compact ? 'as asked' : `the full text is ${Math.round(bytes(fullText) / 1024)} KB, more than a host shows at once`;
  const next = parts > 1 ? ` Part ${part} of ${parts}${part < parts ? `; next: \`… ${again} --part ${part + 1}\`` : ''}.` : '';
  const note = `<!-- guide: compact, ${why}.${withRecipes ? ' Recipes on request: `… guide <skill>/<recipe> …`.' : ''}${next} -->`;
  return { ...summary, mode: 'compact', part, parts, text: `${note}\n\n${pages[part - 1].join(SEP)}` };
}
