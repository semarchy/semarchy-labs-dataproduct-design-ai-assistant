import fs from 'node:fs';
import path from 'node:path';
import { resourceDir } from '../../bridge/workspace.mjs';
import { loadApp } from '../../dashboards.mjs';
import { guideline } from '../../guidelines.mjs';

// House style (GL-DASH-TITLE-SHORT, GL-DASH-TAB-SHORT), silent when the project's guidelines
// drop them. Reads the dashboard applications kept as YAML next to src/.
export default {
  id: 'SDP-DASH-TITLE-LENGTH',
  domain: 'experience',
  severity: 'info',
  title: 'Chart title or dashboard tab label longer than the guidelines allow',
  why: 'Long chart titles and question-length tab labels crowd the charts and the tab bar (GUIDELINES.md › GL-DASH-TITLE-SHORT and GL-DASH-TAB-SHORT, field report).',
  fix: 'Write a noun phrase ("Stores by format"); move the question to the chart documentation or a text item of the tab.',
  skill: 'sdp-dashboards',
  productAsk: 'none (house style, GUIDELINES.md)',
  guideline: 'GL-DASH-TITLE-SHORT, GL-DASH-TAB-SHORT',
  check(ws) {
    const findings = [];
    const maxChars = guideline(ws.projectRoot, 'GL-DASH-TITLE-SHORT')?.params.max;
    const maxWords = guideline(ws.projectRoot, 'GL-DASH-TAB-SHORT')?.params.words;
    const root = resourceDir(ws.projectRoot, 'dashboards');
    if (!fs.existsSync(root)) return findings;
    const f = (file, where, message) => findings.push({ ruleId: 'SDP-DASH-TITLE-LENGTH', severity: 'info', file: path.relative(process.cwd(), file), path: where, message, fix: this.fix });
    for (const name of fs.readdirSync(root).sort()) {
      const dir = path.join(root, name);
      if (!fs.statSync(dir).isDirectory()) continue;
      const app = loadApp(dir);
      if (Number.isFinite(maxChars)) {
        for (const [chart, { rel, doc }] of Object.entries(app.charts)) {
          if (typeof doc.label === 'string' && doc.label.length > maxChars) f(path.join(dir, rel), '$.label', `Chart ${chart} is titled "${doc.label}" (${doc.label.length} characters, over ${maxChars}).`);
        }
        for (const [dash, { rel, doc }] of Object.entries(app.dashboards)) {
          (doc.tabs ?? []).forEach((t, i) => (t.content ?? []).forEach((c, j) => {
            if (c.type === 'CHART' && typeof c.label === 'string' && c.label.length > maxChars) f(path.join(dir, rel), `$.tabs[${i}].content[${j}].label`, `Chart ${c.name} of dashboard ${dash} is titled "${c.label}" (${c.label.length} characters, over ${maxChars}).`);
          }));
        }
      }
      if (Number.isFinite(maxWords)) {
        for (const [dash, { rel, doc }] of Object.entries(app.dashboards)) {
          (doc.tabs ?? []).forEach((t, i) => {
            const words = String(t.label ?? '').trim().split(/\s+/).filter(Boolean).length;
            if (words > maxWords) f(path.join(dir, rel), `$.tabs[${i}].label`, `Tab ${t.name} of dashboard ${dash} is labelled "${t.label}" (${words} words, over ${maxWords}).`);
          });
        }
      }
    }
    return findings;
  },
};
