// Object types whose schema requires `label` (sem-design 2.1.0), and the list-of-values items.
const NEEDS_LABEL = new Set(['ActionSet', 'ComplexType', 'Entity', 'FuzzyLookupRule', 'IDSurvivorshipRule',
  'JavaPluginEnricher', 'LOVType', 'ModelDiagram', 'PluginValidation', 'Publisher', 'Reference',
  'RestClientEnricher', 'SearchForm', 'SemQLEnricher', 'SemQLValidation', 'StandardSurvivorshipRule',
  'UniqueKey', 'UserDefinedType', 'Workflow']);

const missing = v => typeof v !== 'string' || !v.trim();

export default {
  id: 'SDP-LABEL-MISSING',
  domain: 'core',
  severity: 'error',
  title: 'Object without the label its type requires',
  why: 'Validations, enrichers and survivorship rules need a label like entities do. The build refuses the missing label, but plain apply in a parallel wave does not build: twelve rules written without one only failed at the rendezvous (field report).',
  fix: 'Add a short business `label` to the object (and to each lovValues item).',
  skill: 'sdp-design',
  productAsk: 'Per-file schema validation in sem-design, so a wave can check its files without a full build.',
  check(ws, report) {
    for (const { file, doc } of ws.objects) {
      if (NEEDS_LABEL.has(doc._type) && missing(doc.label)) report(file, '$.label', `${doc._type} ${doc._name ?? ''} has no label.`);
      if (doc._type === 'LOVType') (doc.lovValues ?? []).forEach((v, i) => {
        if (v && typeof v === 'object' && missing(v.label)) report(file, `$.lovValues[${i}].label`, `List value ${v.code ?? i} has no label.`);
      });
    }
  },
};
