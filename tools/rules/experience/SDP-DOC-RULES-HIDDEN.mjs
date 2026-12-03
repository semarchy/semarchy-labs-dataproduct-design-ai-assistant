import { all } from '../../bridge/workspace.mjs';

// The rule types behind each grant flag (sem-design 2.1.0 schema: "Provide access to the
// validation / enrichment side sheets in the application documentation", default false).
const KINDS = [
  { flag: 'allowDataQualityDocumentation', what: 'validation', types: ['SemQLValidation', 'PluginValidation', 'UniqueKey'] },
  { flag: 'allowEnrichmentDocumentation', what: 'enricher', types: ['SemQLEnricher', 'JavaPluginEnricher', 'RestClientEnricher'] },
];

export default {
  id: 'SDP-DOC-RULES-HIDDEN',
  domain: 'experience',
  severity: 'warning',
  title: 'Documented rules that no role can read',
  why: 'Validation and enricher side sheets show in the application documentation only for a role whose grant sets allowDataQualityDocumentation / allowEnrichmentDocumentation (default false). Rules written with full descriptions stayed invisible to every user (field report).',
  fix: 'Set allowDataQualityDocumentation: true and allowEnrichmentDocumentation: true on the grants of the readers and stewards who need to understand the rules.',
  skill: 'sdp-security',
  productAsk: 'P4',
  check(ws, report) {
    const grants = all(ws, 'DataProductPrivGrant');
    if (!grants.length) return; // SDP-GRANT-INTEGRATION-ROLE reports it
    for (const { flag, what, types } of KINDS) {
      const documented = types.flatMap(t => all(ws, t)).filter(({ doc }) => typeof doc.description === 'string' && doc.description.trim());
      if (!documented.length || grants.some(({ doc }) => doc[flag] === true)) continue;
      report(grants[0].file, `$.${flag}`, `${documented.length} ${what}${documented.length === 1 ? ' carries' : 's carry'} a description, but no privilege grant sets ${flag}: no user can open their side sheets.`);
    }
  },
};
