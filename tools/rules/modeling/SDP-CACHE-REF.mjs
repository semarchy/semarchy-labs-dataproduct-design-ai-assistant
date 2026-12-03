import { all, short } from '../../bridge/workspace.mjs';

export default {
  id: 'SDP-CACHE-REF',
  domain: 'modeling',
  severity: 'error',
  title: 'Enricher cache that names the wrong client',
  why: 'EnricherCache.pluginIdOrRestClientName is never checked: it must be C + the REST client name (or P + the plugin id) of the enricher that uses the cache. A typo leaves the cache empty and every call goes out.',
  fix: 'Write C<RestClient> for a REST client enricher, P<pluginId> for a plugin enricher.',
  skill: 'sdp-enrichers',
  productAsk: 'P4',
  check(ws, report) {
    const users = new Map();
    for (const type of ['RestClientEnricher', 'JavaPluginEnricher']) {
      for (const { doc } of all(ws, type)) if (doc.enricherCache) {
        if (!users.has(doc.enricherCache)) users.set(doc.enricherCache, []);
        users.get(doc.enricherCache).push(doc);
      }
    }
    for (const { file, doc } of all(ws, 'EnricherCache')) {
      const name = String(doc.pluginIdOrRestClientName ?? '');
      if (!/^[CP]./.test(name)) {
        report(file, '$.pluginIdOrRestClientName', `Cache ${doc._name} names ${name || 'nothing'}: the value needs its C (REST client) or P (plugin) prefix.`);
        continue;
      }
      for (const e of users.get(`${doc._package}.${doc._name}`) ?? []) {
        const expected = `${e._type === 'RestClientEnricher' ? 'C' : 'P'}${e.pluginId}`;
        if (e.pluginId && name !== expected) {
          report(file, '$.pluginIdOrRestClientName', `Cache ${doc._name} names ${name}, but enricher ${e._name} calls ${e.pluginId}: the cache stays empty.`,
            { fix: `Write pluginIdOrRestClientName: ${expected}.` });
        }
      }
    }
  },
};
