# Recipe: the embedding enricher

**Evidence:** runtime-validated on a SaaS sandbox, September 2026 (HuggingFace and the
reference data product's three vectors); shape build-validated with sem-design 2.1.0.

**When:** a Vector attribute must be filled ([vector-attribute](../../../sdp-entities/references/recipes/vector-attribute.md)).

**Shape:** a SemQL enricher stores the text, then a `JavaPluginEnricher` embeds it:
```yaml
_type: JavaPluginEnricher
label: Name embedding
enricherExecutionScope: PRE_CONSO
afterEnrichers: [<DP>.entities.<E>.enrichers.<the SemQL enricher writing NameText>]
pluginId: com.semarchy.engine.plugins.genai.embedding
pluginInputs: [{ inputName: IN_TEXT, expression: NameText }]
pluginOutputs:
- { outputName: OUT_EMBEDDING, attributeName: NameEmbedding }
- { outputName: OUT_MODEL, attributeName: NameEmbModel }
- { outputName: OUT_DIMENSION, attributeName: NameEmbDim }
pluginParams:
- { paramName: PARAM_PROVIDER, value: OLLAMA }   # or OPENAI, AZURE_OPENAI, BEDROCK, GEMINI, HUGGING_FACE
- { paramName: PARAM_MODEL, value: nomic-embed-text }
- { paramName: PARAM_URL, value: 'http://<host>:11434/' }   # a base URL ending in /
onErrorBehavior: SKIP_RECORDS
```
Per provider (SDP-EMBED-PARAMS): a key for OpenAI, Azure, Gemini and HuggingFace; a URL for
Azure, Ollama and HuggingFace (`https://router.huggingface.co/hf-inference/`); a region for
Bedrock.

**Traps:**
- Never attach an `EnricherCache`: the plugin then runs without its parameters, computes
  nothing and reports DONE (SDP-CACHE-PLUGIN-PARAMS).
- A key is stored in clear in the SEML: keep `<placeholder>` in the repository, or use a
  self-hosted endpoint.
- With SKIP_RECORDS, an unreachable provider leaves every vector null and the load still
  succeeds: after a load, count records whose model attribute is null.
- One provider call per record: size the first load.
- A new model or size invalidates every stored vector: re-embed them all.

**Docs:** guides/design/enrichers/genai-embedding
