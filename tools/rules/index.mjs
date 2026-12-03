// The rule registry: every finding the helper reports, with what it catches, why it matters and
// how to fix it. Sunset: each rule is deleted when sem-design reports it (product ask in the rule).
//
// - Data product rules: one file per rule, rules/<domain>/<RULE-ID>.mjs. A rule with check() runs
//   in `lint`; a rule without one documents a finding another command emits.
// - Rules of other commands (brand check, dashboards check, design check, load check, prove, and
//   the optional commands) are declared next to their code and listed here.
//
// Adding a rule = adding one file. The file name must be the rule id and its folder its domain.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { RULES as BRAND_RULES } from '../brand.mjs';
import { RULES as DASHBOARD_RULES } from '../dashboards.mjs';
import { RULES as DESIGN_RULES } from '../bridge/design.mjs';
import { RULES as LOAD_RULES } from '../load.mjs';
import { RULES as PROVE_RULES } from '../prove.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
// Optional: present only where the plugin ships the feedback command.
const FEEDBACK = new URL('../feedback.mjs', import.meta.url);
const FEEDBACK_RULES = fs.existsSync(FEEDBACK) ? (await import(FEEDBACK)).RULES : [];
export const DOMAINS = ['core', 'modeling', 'experience', 'operations'];
export const SEVERITIES = ['error', 'warning', 'info'];

const fileRules = [];
for (const domain of DOMAINS) {
  const dir = path.join(HERE, domain);
  if (!fs.existsSync(dir)) continue;
  for (const name of fs.readdirSync(dir).filter(n => n.endsWith('.mjs')).sort()) {
    const rule = (await import(pathToFileURL(path.join(dir, name)))).default;
    if (rule?.id !== name.slice(0, -4) || rule.domain !== domain) {
      throw new Error(`rules/${domain}/${name}: its id and domain must match its file name and folder`);
    }
    fileRules.push({ command: rule.check ? 'lint' : undefined, ...rule });
  }
}

export const RULES = [...fileRules, ...BRAND_RULES, ...DASHBOARD_RULES, ...DESIGN_RULES, ...LOAD_RULES, ...FEEDBACK_RULES, ...PROVE_RULES].sort((a, b) => a.id.localeCompare(b.id));

// The catalogue as data, without the check functions.
export const catalogue = ({ domain } = {}) => RULES
  .filter(r => !domain || r.domain === domain)
  .map(({ check, ...meta }) => meta);

// Runs the lint rules on a loaded workspace. A check reports through report(), or returns whole
// findings (rules whose checks live with another module).
export function runLint(ws, { domain, rule } = {}) {
  const selected = RULES.filter(r => typeof r.check === 'function' && (!domain || r.domain === domain) && (!rule || r.id === rule));
  const findings = [];
  for (const r of selected) {
    const report = (file, where, message, extra = {}) =>
      findings.push({ ruleId: r.id, severity: extra.severity ?? r.severity, file, path: where, message, fix: extra.fix ?? r.fix });
    const returned = r.check(ws, report);
    if (Array.isArray(returned)) findings.push(...returned);
  }
  return { rulesRun: selected.map(r => r.id), findings };
}
