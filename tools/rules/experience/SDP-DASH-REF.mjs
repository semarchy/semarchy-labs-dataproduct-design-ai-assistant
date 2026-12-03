import { dashboardRefFindings } from '../../dashboards.mjs';
import { resourceDir } from '../../bridge/workspace.mjs';

export default {
  id: 'SDP-DASH-REF',
  domain: 'experience',
  severity: 'error',
  title: 'Dashboard name that does not resolve',
  why: 'Application, dashboard, tab, chart and parameter names are plain strings: nothing resolves them at build or import, and a form chart whose parameter does not resolve renders nothing.',
  fix: 'Use a name that exists in dashboards/<App>/.',
  skill: 'sdp-dashboards',
  productAsk: 'P4',
  command: 'lint, dashboards check',
  // The checks live with the dashboard model in dashboards.mjs; they return whole findings.
  check(ws) {
    return dashboardRefFindings(ws, resourceDir(ws.projectRoot, 'dashboards'));
  },
};
