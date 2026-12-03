import { all } from '../../bridge/workspace.mjs';

export default {
  id: 'SDP-ENR-REST-PLUGINID',
  domain: 'modeling',
  severity: 'warning',
  title: 'REST client enricher whose pluginId carries a cache prefix',
  why: 'A RestClientEnricher names its REST client bare (MyClient). The C or P prefix belongs to EnricherCache.pluginIdOrRestClientName only; a prefixed pluginId builds and deploys, then fails when the enricher runs.',
  fix: 'Write the REST client name without the prefix.',
  skill: 'sdp-enrichers',
  productAsk: 'P4',
  check(ws, report) {
    for (const { file, doc } of all(ws, 'RestClientEnricher')) {
      const id = String(doc.pluginId ?? '');
      if (/^[CP][A-Z]/.test(id)) {
        report(file, '$.pluginId', `pluginId ${id} looks like a cache name (${id[0]} + ${id.slice(1)}): a REST client enricher takes the bare client name.`,
          { fix: `Write pluginId: ${id.slice(1)} if that is the REST client's name.` });
      }
    }
  },
};
