import { all } from '../../bridge/workspace.mjs';
import { vectorAttributes } from '../vectors.mjs';

export default {
  id: 'SDP-VEC-UNWRITTEN',
  domain: 'modeling',
  severity: 'error',
  title: 'Vector attribute that no enricher writes',
  why: 'A vector is only ever computed by an enricher (the GenAI embedding plugin). Without one it stays null on every record, and a similarity rule that reads it matches nothing: build, deploy and loads all stay green.',
  fix: 'Add the embedding enricher that writes it (OUT_EMBEDDING → this attribute), or remove the attribute (sdp-enrichers › embedding-enricher).',
  skill: 'sdp-enrichers',
  productAsk: 'P4',
  check(ws, report) {
    const written = new Set();
    for (const t of ['JavaPluginEnricher', 'RestClientEnricher']) {
      for (const { doc } of all(ws, t)) for (const o of doc.pluginOutputs ?? []) if (o?.attributeName) written.add(`${doc.entity}|${String(o.attributeName).split('.')[0]}`);
    }
    for (const { doc } of all(ws, 'SemQLEnricher')) for (const x of doc.semQlEnricherExpressions ?? []) if (x?.attributeName) written.add(`${doc.entity}|${String(x.attributeName).split('.')[0]}`);
    for (const { entity, attr, file, index } of vectorAttributes(ws)) {
      if (!written.has(`${entity._package}.${entity._name}|${attr._name}`)) report(file, `$.attributes[${index}]`, `Vector ${entity._name}.${attr._name} is written by no enricher: it stays null on every record.`);
    }
  },
};
