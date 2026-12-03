// DESIGN.md as data: the status, the label language, the personas and their role names, the
// entities, the hypotheses still pending, the decision log and the demo components, read from the template that
// sdp-discover writes. design check compares it with the SEML, which replaces a generator ↔ src
// drift report when SEML is the only source: the design record is what can fall behind.

import fs from 'node:fs';
import path from 'node:path';
import { all, collectRoles, resourceDir } from './workspace.mjs';
import { normalise } from './frontmatter.mjs';

export function readDesign(projectRoot) {
  const file = path.join(projectRoot, 'DESIGN.md');
  return fs.existsSync(file) ? { file, text: normalise(fs.readFileSync(file, 'utf8')) } : null;
}

// Sections by their level-2 heading, the first word(s) before any spacing note.
function sections(text) {
  const out = {};
  const parts = text.split(/^## +/m).slice(1);
  for (const p of parts) {
    const [head, ...rest] = p.split('\n');
    out[head.trim().split(/\s{2,}|\s+\(/)[0].toLowerCase()] = rest.join('\n');
  }
  return out;
}

// The first Markdown table of a section, as objects keyed by lower-case header.
function table(sectionText = '') {
  const rows = sectionText.split('\n').map(l => l.trim()).filter(l => l.startsWith('|'));
  if (rows.length < 2) return [];
  const cells = l => l.replace(/^\||\|$/g, '').split('|').map(c => c.trim());
  const header = cells(rows[0]).map(h => h.toLowerCase());
  return rows.slice(1).filter(l => !/^\|?\s*:?-{3,}/.test(l)).map(l => Object.fromEntries(cells(l).map((c, i) => [header[i] ?? `col${i}`, c])));
}

const column = (row, pattern) => Object.entries(row).find(([h]) => pattern.test(h))?.[1] ?? '';
// Markdown around a cell's text, not inside it: backticks and asterisks never belong to an
// identifier, underscores do (A_B stays A_B); only a leading and trailing _ or __ pair goes.
export const strip = s => s.replace(/[`*]/g, '').trim().replace(/^(_{1,2})(?=\S)(.*?\S)\1$/, '$2').trim();

export function parseDesign(text) {
  const s = sections(text);
  const status = (text.match(/^Status:\s*(.+)$/mi)?.[1] ?? '').trim();
  const labelLanguage = (s['structuring decisions'] ?? '').match(/label language\s*[:|]\s*([^\n|(<]+)/i)?.[1]?.trim() ?? null;
  const personas = table(s.personas).map(r => ({ persona: strip(column(r, /persona/)), role: strip(column(r, /role/)) })).filter(p => p.role);
  const entities = table(s.entities).map(r => strip(column(r, /^entity/))).filter(Boolean);
  const hypotheses = table(s.hypotheses).map(r => ({ id: strip(column(r, /^id/)), status: strip(column(r, /status/)) }));
  const decisions = (s['decision log'] ?? '').split('\n').map(l => l.trim()).filter(l => l && !/^\|?\s*:?-{3,}/.test(l) && !/^\|\s*date\b/i.test(l));
  // null when DESIGN.md has no Demo components section (written before the table existed).
  const components = 'demo components' in s
    ? table(s['demo components']).map(r => ({ component: strip(column(r, /^component/)), decision: strip(column(r, /in or out|decision/)) })).filter(c => c.component)
    : null;
  // Navigation: a table of domain folders and the entities each one browses (read by scaffold
  // --application); free text there is left to the agent.
  const navigation = table(s.navigation).map(r => ({ folder: strip(column(r, /^folder/)), entities: strip(column(r, /entit/)).split(/[,;]/).map(x => x.trim()).filter(Boolean) })).filter(r => r.folder && r.entities.length);
  return { status, labelLanguage, personas, entities, hypotheses, decisions, components, navigation };
}

// What each Demo components row needs in the project when it is In. Demo data has no fixed
// place, so the reviewer checks it. The first check whose name matches the row wins.
const dirHasChild = dir => fs.existsSync(dir) && fs.readdirSync(dir, { withFileTypes: true }).some(e => e.isDirectory());
const COMPONENT_CHECKS = [
  { name: /job/i, needs: 'a CertificationJob', has: ws => all(ws, 'CertificationJob').length > 0 },
  { name: /ai readiness|named quer/i, needs: 'a NamedQuery and a data product description with an "AI agent instructions:" paragraph', has: ws => all(ws, 'NamedQuery').length > 0 && /AI agent instructions:/i.test(String(ws.profile?.doc?.description ?? '')) },
  { name: /workflow/i, needs: 'a Workflow', has: ws => all(ws, 'Workflow').length > 0 },
  { name: /stepper|form/i, needs: 'a Stepper', has: ws => all(ws, 'Stepper').length > 0 },
  { name: /application/i, needs: 'an Application', has: ws => all(ws, 'Application').length > 0 },
  { name: /dashboard/i, needs: 'a dashboards/<App>/ folder', has: (ws, root) => dirHasChild(resourceDir(root, 'dashboards')) },
  { name: /brand/i, needs: 'a branding/<Library>/ folder', has: (ws, root) => dirHasChild(resourceDir(root, 'branding')) },
];

// Findings, in the findings contract. ws is null before any SEML exists.
export function designFindings(projectRoot, ws) {
  const found = readDesign(projectRoot);
  const findings = [];
  const f = (ruleId, severity, message, fix) => findings.push({ ruleId, severity, file: found ? path.relative(process.cwd(), found.file) : 'DESIGN.md', message, fix });
  if (!found) {
    f('SDP-DESIGN-MISSING', 'error', 'No DESIGN.md at the project root: nothing records what the data product must do.', 'Run sdp-discover.');
    return { design: null, findings };
  }
  const d = parseDesign(found.text);
  if (/^validated\b/i.test(d.status)) { /* the gate is open */ }
  else if (/accepted by default/i.test(d.status)) f('SDP-DESIGN-STATUS', 'warning', `Status is "${d.status}": the suggestions were accepted without the user.`, 'Walk the user through the hypotheses, then set Status: Validated.');
  else f('SDP-DESIGN-STATUS', 'error', `Status is "${d.status || 'missing'}": the design is not validated yet.`, 'Close the hypothesis gate (sdp-discover), then set Status: Validated.');
  const pending = d.hypotheses.filter(h => /pending/i.test(h.status) && !/accepted by default/i.test(h.status));
  if (pending.length) f('SDP-DESIGN-PENDING', 'error', `${pending.length} suggestion(s) still pending: ${pending.map(h => h.id || '?').join(', ')}.`, 'Ask the user: one theme per question, up to four questions per ask, each item decided on its own (sdp-discover).');
  if (!d.components) f('SDP-DESIGN-COMPONENT', 'warning', 'DESIGN.md has no Demo components table: nobody decided which components the data product must have.', 'Add the table from the sdp-discover template and decide each row In or Out with the user.');
  for (const c of d.components ?? []) if (!/^(in|out)\b/i.test(c.decision)) f('SDP-DESIGN-COMPONENT', 'error', `Demo component "${c.component}" is neither In nor Out.`, 'Decide it with the user (sdp-discover), with a reason.');
  if (!d.labelLanguage) f('SDP-DESIGN-LANGUAGE', 'warning', 'Structuring decisions do not name the label language.', 'Add "- Label language: <language>".');
  if (d.hypotheses.some(h => /accepted|rejected|validated/i.test(h.status)) && !d.decisions.length) {
    f('SDP-DESIGN-DECISION-LOG', 'warning', 'Suggestions were decided, but the decision log is empty.', 'Add one line per decision: date, decision, reason.');
  }
  if (ws) {
    const semlRoles = new Set(collectRoles(ws).map(r => r.role));
    const designRoles = new Set(d.personas.map(p => p.role));
    // Role names are compared exactly; a near miss (underscores, case) is named as such.
    const loose = r => r.replace(/_/g, '').toLowerCase();
    for (const p of d.personas) if (!semlRoles.has(p.role)) {
      const near = [...semlRoles].find(r => loose(r) === loose(p.role));
      f('SDP-DESIGN-ROLE', 'warning', `Persona ${p.persona || '?'} has role "${p.role}", which no grant, workflow or application of the data product uses${near ? `; the data product uses "${near}", which differs only in underscores or case` : ''}.`, near ? 'Make both spellings the same: the platform compares role names exactly.' : 'Grant the role (sdp-security), or fix its spelling in DESIGN.md.');
    }
    for (const r of semlRoles) if (!designRoles.has(r)) f('SDP-DESIGN-ROLE', 'warning', `The data product uses role ${r}, which no persona in DESIGN.md has.`, 'Add the persona, or remove the role.');
    // A person loads the demo data through the REST API: one of the personas' roles needs the flag.
    const loaders = new Set(all(ws, 'DataProductPrivGrant').filter(({ doc }) => doc.integrationWsRole === true).map(({ doc }) => doc.roleName));
    if (d.personas.length && !d.personas.some(p => loaders.has(p.role))) {
      f('SDP-DESIGN-LOADER', 'warning', `No persona's role carries integrationWsRole${loaders.size ? ` (only ${[...loaders].join(', ')})` : ''}: no person can load data through the REST API.`, 'Ask which persona loads the demo data (often the steward or the administrator), then set integrationWsRole: true on its grant, with READ_WRITE and createAllowed on every entity it loads (sdp-security).');
    }
    const semlEntities = new Set(all(ws, 'Entity').map(({ doc }) => doc._name));
    for (const e of d.entities) if (!semlEntities.has(e)) f('SDP-DESIGN-ENTITY', 'warning', `DESIGN.md lists entity ${e}, which the data product does not have.`, 'Create it, or update DESIGN.md and its decision log.');
    for (const e of semlEntities) if (!d.entities.includes(e)) f('SDP-DESIGN-ENTITY', 'warning', `The data product has entity ${e}, which DESIGN.md does not list.`, 'Add it to DESIGN.md › Entities and log the decision.');
    for (const c of (d.components ?? []).filter(x => /^in\b/i.test(x.decision))) {
      const rule = COMPONENT_CHECKS.find(k => k.name.test(c.component));
      if (rule && !rule.has(ws, projectRoot)) f('SDP-DESIGN-COMPONENT', 'warning', `Demo component "${c.component}" is In, but the project has no ${rule.needs} yet.`, 'Build it (sdp-design), or set it Out with the user\'s reason and log the decision.');
    }
  }
  return { design: { status: d.status, labelLanguage: d.labelLanguage, personas: d.personas.length, entities: d.entities.length, pending: pending.length, decisions: d.decisions.length, components: d.components?.length ?? 0 }, findings };
}

// Rule catalogue for `rules` and RULES.md: what each finding of `design check` means.
const designRule = (id, severity, title, why, fix) =>
  ({ id, domain: 'core', severity, title, why, fix, skill: 'sdp-discover', productAsk: 'none (plugin process)', command: 'design check' });
export const RULES = [
  designRule('SDP-DESIGN-MISSING', 'error', 'No DESIGN.md', 'Without a design record nothing says what the data product must do, so no change can be checked against it.', 'Run sdp-discover.'),
  designRule('SDP-DESIGN-STATUS', 'error', 'Design not validated', 'SEML written before the user validated the design encodes guesses. "Accepted by default (pending user review)", written by unattended runs, is a warning.', 'Close the hypothesis gate, then set Status: Validated.'),
  designRule('SDP-DESIGN-PENDING', 'error', 'Suggestion still pending', 'Each AI suggestion needs the user\'s answer before the design is validated.', 'Ask the user: one theme per question, up to four questions per ask, each item decided on its own.'),
  designRule('SDP-DESIGN-COMPONENT', 'error', 'Demo component undecided or missing', 'The Demo components table says what the data product must have. An undecided row is an error. A missing table, or an In component with nothing behind it (a job, a named query with agent instructions, a workflow, a stepper, an application, a dashboards or branding folder), is a warning: it is how a thin demo passes a green build.', 'Decide each row In or Out with the user; build each In component, or set it Out with a reason.'),
  designRule('SDP-DESIGN-LANGUAGE', 'warning', 'Label language not declared', 'The label language decides every user-facing text, and SDP-LANG-MIXED reads it.', 'Add "- Label language: <language>" under Structuring decisions.'),
  designRule('SDP-DESIGN-DECISION-LOG', 'warning', 'Decisions without a log', 'A decided suggestion without a log line loses its reason.', 'Add one line per decision: date, decision, reason.'),
  designRule('SDP-DESIGN-ROLE', 'warning', 'Persona role and data product roles disagree', 'A persona whose role the data product never uses has no access; a role no persona has is unexplained.', 'Align the role names in DESIGN.md › Personas and in the grants.'),
  { ...designRule('SDP-DESIGN-LOADER', 'warning', 'No persona can load data', 'The REST loads API refuses a user whose roles lack integrationWsRole, even a platform administrator. When only a technical role carries it, nobody can load the demo data.', 'Set integrationWsRole: true on the grant of the persona who loads data, with READ_WRITE and createAllowed on every entity it loads.'), skill: 'sdp-security' },
  designRule('SDP-DESIGN-ENTITY', 'warning', 'DESIGN.md and the data product list different entities', 'The design record falls behind the SEML, or the SEML misses a designed entity.', 'Update whichever is wrong and log the decision.'),
];
