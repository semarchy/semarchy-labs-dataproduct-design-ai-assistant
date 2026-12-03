import { all } from '../../bridge/workspace.mjs';

export default {
  id: 'SDP-CACHE-PLUGIN-PARAMS',
  domain: 'modeling',
  severity: 'warning',
  title: 'Cache on a plugin enricher that has parameters',
  why: 'With an EnricherCache, a Java plugin enricher runs without its pluginParams, and its task still reports DONE.',
  fix: 'Remove the cache from this enricher, or move the parameters out of pluginParams.',
  skill: 'sdp-enrichers',
  productAsk: 'P4',
  check(ws, report) {
    for (const { file, doc } of all(ws, 'JavaPluginEnricher')) {
      if (doc.enricherCache && (doc.pluginParams ?? []).length) {
        report(file, '$.enricherCache', `Enricher ${doc._name} has a cache and ${doc.pluginParams.length} plugin parameter(s): with the cache, the plugin runs without them.`);
      }
    }
  },
};
