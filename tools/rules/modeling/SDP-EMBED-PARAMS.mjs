import { all } from '../../bridge/workspace.mjs';
import { EMBEDDING_PLUGIN, paramsOf } from '../vectors.mjs';

const PROVIDERS = ['OPENAI', 'AZURE_OPENAI', 'BEDROCK', 'GEMINI', 'OLLAMA', 'HUGGING_FACE'];
const NEEDS_KEY = new Set(['OPENAI', 'AZURE_OPENAI', 'GEMINI', 'HUGGING_FACE']);
// HUGGING_FACE too: its default host (api-inference.huggingface.co) no longer answers.
const NEEDS_URL = new Set(['AZURE_OPENAI', 'OLLAMA', 'HUGGING_FACE']);
const placeholder = v => /^<.*>$/.test(v.trim()) || /^\$\{.*\}$/.test(v.trim());

export default {
  id: 'SDP-EMBED-PARAMS',
  domain: 'modeling',
  severity: 'error',
  title: 'Embedding enricher whose parameters fail at load',
  why: 'Nothing checks the GenAI embedding plugin\'s parameters: a missing provider, model, key or URL, or a URL without its trailing slash, builds and deploys green; the plugin then fails on every record, and with SKIP_RECORDS the load still reports success with every vector null.',
  fix: 'Set PARAM_PROVIDER and PARAM_MODEL, the provider\'s key (PARAM_API_KEY) or region (PARAM_AWS_REGION), and PARAM_URL as a base URL ending in / where the provider needs one (sdp-enrichers › embedding-enricher).',
  skill: 'sdp-enrichers',
  productAsk: 'P4',
  check(ws, report) {
    for (const { file, doc } of all(ws, 'JavaPluginEnricher')) {
      if (String(doc.pluginId ?? '').replace(/^P(?=com\.)/, '') !== EMBEDDING_PLUGIN) continue;
      const p = paramsOf(doc), name = doc._name, at = '$.pluginParams';
      const provider = p.get('PARAM_PROVIDER');
      if (!provider) report(file, at, `${name}: PARAM_PROVIDER is missing.`);
      else if (!PROVIDERS.includes(provider)) report(file, at, `${name}: PARAM_PROVIDER ${provider} is not one of ${PROVIDERS.join(', ')}.`);
      if (!p.get('PARAM_MODEL')) report(file, at, `${name}: PARAM_MODEL is missing (the deployment name on Azure OpenAI, the model ID on Bedrock).`);
      if (NEEDS_KEY.has(provider) && !p.get('PARAM_API_KEY')) report(file, at, `${name}: ${provider} needs PARAM_API_KEY.`);
      if (provider === 'BEDROCK' && !p.get('PARAM_AWS_REGION')) report(file, at, `${name}: BEDROCK needs PARAM_AWS_REGION.`);
      const url = p.get('PARAM_URL');
      if (NEEDS_URL.has(provider) && !url) report(file, at, `${name}: ${provider} needs PARAM_URL${provider === 'HUGGING_FACE' ? ' (the default host api-inference.huggingface.co no longer answers; use https://router.huggingface.co/hf-inference/)' : ''}.`);
      if (url && !placeholder(url) && !url.endsWith('/')) report(file, at, `${name}: PARAM_URL ${url} must end in / (the plugin appends its own path and refuses it otherwise).`);
      if ((provider === 'HUGGING_FACE' || provider === 'OLLAMA') && p.has('PARAM_DIMENSIONS')) report(file, at, `${name}: ${provider} ignores PARAM_DIMENSIONS; the vector has the model's own size.`, { severity: 'warning' });
      if (provider === 'GEMINI' && p.get('PARAM_TASK_TYPE') !== 'SEMANTIC_SIMILARITY') report(file, at, `${name}: on GEMINI, set PARAM_TASK_TYPE SEMANTIC_SIMILARITY to compare records with each other.`, { severity: 'warning' });
      if (provider === 'HUGGING_FACE' && p.get('PARAM_WAIT_FOR_MODEL') !== 'true') report(file, at, `${name}: on HUGGING_FACE, set PARAM_WAIT_FOR_MODEL true, or a cold model fails the record.`, { severity: 'warning' });
      const key = p.get('PARAM_API_KEY');
      if (key && !placeholder(key)) report(file, at, `${name}: PARAM_API_KEY is a literal key, stored in clear in the SEML. Keep a <placeholder> in the repository and set the key only in the deployed copy, or use a self-hosted endpoint without a key.`, { severity: 'warning' });
      const outs = new Set((doc.pluginOutputs ?? []).map(o => o?.outputName));
      if (!outs.has('OUT_EMBEDDING')) report(file, '$.pluginOutputs', `${name}: OUT_EMBEDDING is not mapped to a Vector attribute.`);
      for (const o of ['OUT_MODEL', 'OUT_DIMENSION']) if (!outs.has(o)) report(file, '$.pluginOutputs', `${name}: map ${o} to an attribute: changing the model or its size invalidates every stored vector, and only these show it.`, { severity: 'warning' });
    }
  },
};
