// Turns Design CLI build messages into a fix the agent can apply in one step.
// Each hint names the cause and where the answer is (a recipe, a docs section, the closest
// existing name). Sunset: when `sem-design data-product validate --json` returns fixes (P1).

import fs from 'node:fs';
import path from 'node:path';

// The CLI reports the line where the failing element starts; the reference can be a few lines below.
function linesFrom(file, line, count = 15) {
  for (const p of [file, `/${file}`]) {
    try { return fs.readFileSync(p, 'utf8').split('\n').slice(Math.max(0, line - 1), line - 1 + count); } catch { /* next */ }
  }
  return [];
}

function textOf(file) {
  if (!file) return '';
  for (const p of [file, `/${file}`]) {
    try { return fs.readFileSync(p, 'utf8'); } catch { /* next */ }
  }
  return '';
}

function typeOf(file) {
  return (textOf(file).match(/^_type:\s*(\S+)/m) ?? [])[1] ?? null;
}

// The mode of a top-level id generation block, in block or flow style.
function modeOf(text, key) {
  const block = text.match(new RegExp(`^${key}:[ \\t]*(\\{[^}]*\\}|\\n(?:[ \\t]+.*(?:\\n|$))*)`, 'm'))?.[1] ?? '';
  return (block.match(/mode:\s*(\w+)/) ?? [])[1] ?? null;
}

// The key datatype each id generation mode accepts (product source: the entity attribute validator).
const KEY_TYPES = { SEQUENCE: 'LongInteger', UUID: 'UUID' };

// Every qualified name in the workspace, nested elements included
// (an application's folders, a business view's transitions, a workflow's steps).
export function qualifiedNames(ws) {
  const names = new Set();
  for (const { doc } of ws.objects) {
    if (!doc?._package || !doc._name) continue;
    const top = `${doc._package}.${doc._name}`;
    names.add(top);
    (function walk(o, prefix) {
      if (Array.isArray(o)) return o.forEach(x => walk(x, prefix));
      if (!o || typeof o !== 'object') return;
      const here = o._name && o !== doc ? `${prefix}.${o._name}` : prefix;
      if (here !== prefix) names.add(here);
      for (const v of Object.values(o)) if (v && typeof v === 'object') walk(v, here);
    })(doc, top);
  }
  return [...names];
}

function distance(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  }
  return d[a.length][b.length];
}

export function closest(name, names, n = 3) {
  const lower = name.toLowerCase();
  return names.map(q => ({ q, d: distance(lower, q.toLowerCase()) }))
    .sort((x, y) => x.d - y.d).filter(x => x.d <= Math.max(4, Math.round(name.length * 0.35))).slice(0, n).map(x => x.q);
}

export function hintFor(finding, ws) {
  const m = finding.message;
  const type = finding.file ? typeOf(finding.file) : null;
  const docs = prop => `\`docs get reference/design/objects/${type ?? '<Type>'} --section ${prop}\``;
  let r;
  if (/^Unknown reference/.test(m)) {
    // A unique key names a reference part through its reference, never through the entity.
    const uk = type === 'UniqueKey' ? ' In a unique key, a reference part is `<DP>.references.<Reference>.<toRoleName>` (sdp-entities › multi-attribute-unique-key).' : '';
    const names = ws ? qualifiedNames(ws) : [];
    const known = new Set(names);
    const candidates = linesFrom(finding.file, finding.line)
      .map(l => (l.match(/:\s*['"]?([A-Za-z][A-Za-z0-9_]*(?:\.[A-Za-z0-9_]+){2,})['"]?\s*$/) ?? [])[1]).filter(Boolean);
    const value = candidates.find(v => !known.has(v)) ?? candidates[0];
    if (!value) return `A qualified name in this element does not resolve: check each segment against the outline.${uk}`;
    // A survivorship rule ranking a publisher nobody declared (a matched entity written before its publishers).
    if ((r = value.match(/^(.+)\.publishers\.([A-Za-z][A-Za-z0-9_]*)$/))) {
      const declared = names.filter(q => q.startsWith(`${r[1]}.publishers.`)).map(q => q.slice(r[1].length + 12));
      return `Publisher ${r[2]} is not declared: add \`publishers/${r[2]}.Publisher.seml\` (\`_type: Publisher\`, \`code: ${r[2]}\`, \`label\`, \`active: true\`), one per source feed (sdp-matching › one-publisher-per-feed)${declared.length ? `, or rank only the declared ones: ${declared.join(', ')}` : ''}.`;
    }
    const near = closest(value, names);
    return (near.length ? `\`${value}\` does not exist. Closest: ${near.map(x => `\`${x}\``).join(', ')}.` : `\`${value}\` does not exist and nothing close does: create the object first, or check the folder segments (\`entities.<E>.<E>\`).`) + uk;
  }
  // Vector needs sem-design 2.1+ and --enable-ai-preview, which `build` passes when the CLI has it.
  if (/Vector is an experimental AI data type|enable-ai-preview/.test(m)) return 'A Vector attribute needs sem-design 2.1 or later: sdp-bridge build passes --enable-ai-preview by itself, and a deploy needs the flag too. Never --force instead: it skips the vector checks (sdp-entities › vector-attribute).';
  if ((r = m.match(/^Property (\S+) is not allowed/))) {
    if (['dimensions', 'vectorDataType', 'vectorStorageType'].includes(r[1])) return `\`${r[1]}\` is a Vector property: this sem-design predates Vector (2.1). Upgrade the CLI rather than remove it; sdp-bridge build then passes --enable-ai-preview by itself (sdp-entities › vector-attribute).`;
    const extra = type === 'Workflow' && r[1] === 'description' ? ' A Workflow takes no `description` with this CLI, although the reference page lists one.'
      : type === 'NamedQuery' && r[1] === 'description' ? ' In a named query only the query and its query objects take a `description`; a query parameter or an object property does not: describe them in the query\'s description.' : '';
    return `Remove \`${r[1]}\` or fix its spelling: ${docs(r[1])}.${extra}`;
  }
  if ((r = m.match(/^Missing property '(\w+)' which is required when '(\w+)' is '(\w+)'/))) return `Set \`${r[1]}\` because \`${r[2]}\` is ${r[3]}, or set \`${r[2]}\` to the other value: ${docs(r[1])}.`;
  if ((r = m.match(/^Missing property "?([^"\s]+)"?/))) return `Add \`${r[1]}\` (required): ${docs(r[1])}, or copy it from the concern's recipe.`;
  // The function list follows the database type of the DataProductProfile: without one, every
  // function "does not exist" (product source: semql-companion, database_type_semql).
  if ((r = m.match(/^function (\S+) does not exist/))) {
    if (r[1] === 'TRIM') return 'SemQL has no TRIM: write `RTRIM(LTRIM(X))`.';
    return `If several functions fail at once, the build has no database type: check that the DataProductProfile parses and sets \`modelConfiguration.type\` (POSTGRESQL, ORACLE, SQLSERVER, SNOWFLAKE); the function list follows it. Otherwise ${r[1]} is not a SemQL function on that database (sdp-semql).`;
  }
  if (/must define at least one retention policy/.test(m)) return 'Add a DataRetentionPolicy: the build needs at least one (sdp-certification-jobs › retention-and-history).';
  if ((r = m.match(/^The (?:physical )?name (\S+) conflicts with the foreign attribute defined in the reference (\S+)/))) return `An attribute is named like the foreign attribute of reference ${r[2].split('.').pop()} (its toRoleName). The reference already holds the value: remove the attribute, or rename it.`;
  if (/At least one display type must be enabled/.test(m)) return 'Set one of checkoutDisplayGridAllowed, checkoutDisplayListAllowed or checkoutDisplayTableAllowed to true on the duplicates manager (sdp-matching › duplicate-stewardship).';
  if (/Nested mappings are not allowed in compact mappings/.test(m)) return 'A plain value contains a colon followed by a space (often a `description` or a `label`), which YAML reads as a nested mapping: quote the value, or write it as a block (`description: >-`).';
  if (/Map keys must be unique/.test(m)) return 'A key appears twice in one YAML mapping (often a repeated `label:` or a pasted block): keep one.';
  // The same message covers the source and the golden id generation: on a fuzzy-matched entity
  // the key holds the golden id, and the source ids travel in SourceID.
  if ((r = m.match(/^The primaryKey (\S+) is backed by an? (\S+) column which is not compatible with mode (\S+)/)) && modeOf(textOf(finding.file), 'goldenIdGeneration') === r[3]) {
    return `The golden ids are in conflict: a fuzzy-matched key holds the golden id, and \`goldenIdGeneration\` ${r[3]} needs a ${KEY_TYPES[r[3]] ?? 'matching'} key, not ${r[2]}. Change the key's \`dataType\`; the sources' own ids travel in \`SourceID\` and stay text (sdp-entities › keys-and-ids).`;
  }
  if (/primaryKey .* String column .* SEQUENCE/i.test(m)) return 'A SEQUENCE id needs a LongInteger key: change the key type, or keep it String with `sourceIdGeneration.mode: SEMQL` and an `idExpression` (sdp-entities › semql-source-id).';
  if ((r = m.match(/primaryKey .* backed by an? (\S+) column .* mode (\S+)/))) {
    const need = KEY_TYPES[r[2]] ?? 'String, Integer or LongInteger';
    return `Mode ${r[2]} needs a ${need} key, not ${r[1]}: change the key's \`dataType\`, or pick the mode that fits it (sdp-entities).`;
  }
  if ((r = m.match(/^Duplicated inner element name: (\S+)/))) return `Two elements in this file are named \`${r[1]}\` (often a folder and a global search entry, or two actions): give one a different \`_name\`; labels can stay the same.`;
  if ((r = m.match(/invalid qualified name: (\S+?), your expression must contains? an array/))) {
    return `\`${r[1]}\` is a to-many navigation here: use \`any ${r[1]} have (…)\` or \`lookup … from ${r[1]} end\` (sdp-semql). In a workflow router the records are not reachable: route with two user-task transitions guarded by validations (sdp-workflows).`;
  }
  if ((r = m.match(/invalid qualified name: (\S+?), can't access/))) {
    if (/Confidence|Confirm|SuggestedMerge|^Match|MastersCount/.test(r[1])) return `\`${r[1]}\` is a built-in matching attribute: a sort expression cannot use it. Sort on an entity attribute, and show the score as a column instead (sdp-collections).`;
    return `\`${r[1]}\` is not visible where this expression runs: check the entity it evaluates on (sdp-semql › Ground every expression).`;
  }
  if (/must define at least one display card/.test(m)) return 'Add a DisplayCard for this entity with `default: true` and a text `primaryTextExpression`: `… scaffold <Entity>` writes one (sdp-design › scaffold), or see sdp-collections.';
  if (/must define one id survivorship rule/.test(m)) return 'A matched (fuzzy or ID) entity needs exactly one IDSurvivorshipRule, which picks the golden ID: add one under `survivorship_rules/`, for example PREFERRED_PUBLISHER with a publisher ranking (sdp-matching › matched-entity-minimum).';
  // What a matched entity needs before it builds at all (sdp-matching › matched-entity-minimum).
  if ((r = m.match(/^Fuzzy matched entity (\S+) must define a matcher/))) return `${r[1]} is fuzzy-matched, so it needs a \`matcher\` (a SemQLMatcher with at least one rule and every merge threshold) from its first build, with its ID and default survivorship rules (sdp-matching › matched-entity-minimum, tiered-matcher). If its records never need merging, make it ID-matched or basic.`;
  if (/^For 'DETECT_DUPS' validation, the entity '\S+' should have a matcher defined/.test(m)) return 'A DETECT_DUPS validation looks for duplicates with the entity\'s matcher: add the matcher (sdp-matching › tiered-matcher), or remove the validation.';
  if ((r = m.match(/must define a (goldenIdGeneration|sourceIdGeneration)\b/))) {
    return r[1] === 'goldenIdGeneration'
      ? 'A fuzzy-matched entity generates its golden ids: add `goldenIdGeneration: {mode: SEQUENCE, startWith: 1}` with a LongInteger key, or `{mode: UUID}` with a UUID key (sdp-entities › keys-and-ids).'
      : 'Add `sourceIdGeneration`: `{mode: MANUAL}` when the feeds send their own ids, otherwise SEQUENCE, UUID or SEMQL with an `idExpression` (sdp-entities › keys-and-ids).';
  }
  if (/^The master id survivorship rule consolidation strategy is not valid/.test(m)) return 'An ID survivorship rule takes CUSTOM_RANKING (with `consolidationOrderByExpression`) or PREFERRED_PUBLISHER (with `publisherRankings`) (sdp-matching › matched-entity-minimum).';
  if ((r = m.match(/uses (?:consolidation strategy (\S+)|no consolidation strategy) which does not support default rule/))) return `A default survivorship rule takes CUSTOM_RANKING or PREFERRED_PUBLISHER${r[1] ? `, not ${r[1]}` : ''}: change its strategy, and give an attribute that needs another strategy its own rule (sdp-matching › survivorship-mix).`;
  // A CASCADE reference deletes the children of a deleted parent: the child must allow deletion.
  // The build counts a missing enableDelete as false, although the reference page's default is true.
  if ((r = m.match(/^Deletion is not supported by entity (\S+)/))) return `This CASCADE reference deletes the ${r[1]} records of a deleted parent, and ${r[1]} does not allow deletion: set \`enableDelete: true\` on ${r[1]} (a missing enableDelete counts as false here), or use RESTRICT (sdp-references › ownership-vs-lookup).`;
  if (/^Reference is mandatory/.test(m)) {
    if (/^deletePropagation:\s*CASCADE\b/m.test(textOf(finding.file))) return 'Printed with "Deletion is not supported by entity …" on a CASCADE reference: set `enableDelete: true` on the child entity and both messages go.';
    return 'NULLIFY needs an optional reference: set `oneToMany: false`, or use CASCADE for an owned child or RESTRICT for a lookup (sdp-references › ownership-vs-lookup).';
  }
  if ((r = m.match(/uses (?:consolidation strategy (\S+)|no consolidation strategy) which does not support skip nulls/))) return `Only CUSTOM_RANKING and PREFERRED_PUBLISHER skip nulls${r[1] ? `, not ${r[1]}` : ''}. For the smallest or largest value write CUSTOM_RANKING with \`<Attribute> ASC NULLS LAST\` or \`DESC NULLS LAST\` and \`consolidationSkipNulls: false\` (sdp-matching › null-safe-ranking).`;
  if ((r = m.match(/^Value must be (.+?)\.?$/))) return `Use one of ${r[1]} exactly: enum values are upper case, even where a docs page prints them in lower case.`;
  if (/should be an FDN Attribute/.test(m)) return 'A reference field points at the reference\'s `FDN_<Role>` attribute, not the role or `FID_<Role>`; reference columns and SINGLE_RECORD named-query outputs do too.';
  if (/Invalid borderColor format/.test(m)) return 'A diagram shape takes a plain CSS color: a quoted hex such as `\'#004170\'`, `rgb(…)`, `hsl(…)` or a color name; not the `css:` or `md:` tokens a publisher accepts.';
  if ((r = m.match(/Expected referenced value to have type '(\w+)', but found '(\w+)'/))) {
    if (r[1] === 'RootEntity') return 'This property points at the root of the workflow\'s data scope, `<DP>.workflows.<Workflow>.<Root>`, not at the entity (a user task\'s `entity` stays the model entity).';
    return `The name resolves to a ${r[2]}; this property needs a ${r[1]}: check the outline for the right object.`;
  }
  return undefined;
}
