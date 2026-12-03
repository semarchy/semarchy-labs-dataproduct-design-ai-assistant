// The refined screens `scaffold` writes by default (`--plain` keeps the Design extension's shapes):
// form fields grouped in sections by what they hold, two columns above six fields, help texts
// from the attribute descriptions, computed values read-only and matching keys off the form;
// six visible table columns; sorted views; one stepper step per section of three fields or more;
// a search form. Every property here was build-validated with sem-design 2.0.0 (evals 10h), and
// the rendering was checked on a SaaS sandbox with 2.1.0 (14 Oct 2026).

import { all, short } from './workspace.mjs';
import { fill, lowerFirst, pluralLabel } from './language.mjs';

export const DATA = { String: 'STRING', LongText: 'LONG_TEXT', Date: 'DATE', Timestamp: 'TIMESTAMP', Decimal: 'DECIMAL', Integer: 'INTEGER', LongInteger: 'LONG_INTEGER', ShortInteger: 'SHORT_INTEGER', ByteInteger: 'BYTE_INTEGER', Boolean: 'BOOLEAN', Binary: 'BINARY', UUID: 'UUID' };
export const TEXT = new Set(['String', 'LongText']);
const DATES = new Set(['Date', 'Timestamp']);
const NUMBERS = new Set(['Decimal', 'Integer', 'LongInteger', 'ShortInteger', 'ByteInteger']);
const PICKABLE = new Set(['String', 'Integer', 'LongInteger', 'ShortInteger', 'Decimal', 'UUID', 'Date', 'Timestamp']);
const fqn = doc => `${doc._package}.${doc._name}`;

// What an attribute shows as: its built-in type, or a list of values, a complex type, a vector.
export function kindOf(ws, attr) {
  const target = ws.byFqn.get(attr.dataType)?.doc;
  if (!target) return { builtin: attr.dataType, length: attr.length };
  if (target._type === 'LOVType') return { builtin: 'String', lov: true, typeName: target._name };
  if (target._type === 'UserDefinedType') return { builtin: target.dataType, length: attr.length ?? target.length, precision: target.precision, typeName: target._name };
  if (target._type === 'ComplexType') return { builtin: null, complex: true, typeName: target._name };
  return { builtin: null };
}

// The part of a description written for people: "AI agent instructions:" and what follows is for
// agents (sdp-ai-readiness); a long text keeps its first sentence.
const forPeople = text => {
  const t = String(text ?? '').split(/AI agent instructions:/i)[0].replace(/\s+/g, ' ').trim();
  return t.length > 160 ? t.split(/(?<=[.!?])\s/)[0] : t;
};
const TECHNICAL = /AI agent instructions:[\s\S]*\b(technical|do not display|never display)\b/i;
// Personal data, marked [PII] in the description: never a visible column, a search field or the sort.
const PRIVATE = /^\s*\[PII\]/i;
// A birth date sorts the list on the youngest people first, which reads as a defect (field report).
const BIRTH = /birth|dob$|^dob|born|naissance/i;

// A key the user never types: a fuzzy-matched golden id, or a source id the platform generates.
export const generatedKey = ent => ent.entityType === 'FUZZY_MATCHED' || ['SEQUENCE', 'UUID', 'SEMQL'].includes(ent.sourceIdGeneration?.mode);
// An integer that holds a year reads "2,024" with the default grouping.
const YEAR = /year|ann[ée]e|^yr|yr$/i;
const numberFormat = d => (['Integer', 'ShortInteger', 'LongInteger'].includes(d.kind.builtin) && YEAR.test(d.attr._name) ? '0' : null);

// What the model says about each attribute: computed by an enricher (an enricher that rewrites an
// attribute from itself only normalizes what users type), read by the matcher, flagged technical.
export function describe(ws, ent) {
  const e = fqn(ent), pk = short(ent.primaryKey);
  const computed = new Set();
  for (const { doc } of all(ws, 'SemQLEnricher')) if (doc.entity === e) {
    for (const x of doc.semQlEnricherExpressions ?? []) {
      const name = String(x.attributeName ?? '').split('.')[0];
      if (name && !new RegExp(`\\b${name}\\b`).test(x.expression ?? '')) computed.add(name);
    }
  }
  for (const t of ['RestClientEnricher', 'JavaPluginEnricher']) for (const { doc } of all(ws, t)) if (doc.entity === e) {
    for (const o of doc.pluginOutputs ?? []) if (o.attributeName) computed.add(String(o.attributeName).split('.')[0]);
  }
  const names = new Set((ent.attributes ?? []).map(a => a._name));
  const matched = new Set();
  for (const r of ent.matcher?.matchRules ?? []) {
    for (const m of String(r.condition ?? '').matchAll(/\bRecord[12]\.(\w+)/g)) matched.add(m[1]);
    for (const b of r.binningExpressions ?? []) for (const m of String(b.expression ?? '').matchAll(/\b[A-Za-z_]\w*\b/g)) if (names.has(m[0])) matched.add(m[0]);
  }
  return (ent.attributes ?? []).map(a => {
    const kind = kindOf(ws, a);
    const isComputed = computed.has(a._name), key = isComputed && matched.has(a._name);
    // searchable: false keeps an attribute out of the search form only: an odometer is not searched
    // but is a useful column. A [PII] description hides it everywhere.
    return { attr: a, kind, pk: a._name === pk, generated: a._name === pk && generatedKey(ent), computed: isComputed, matched: matched.has(a._name), matchingKey: key, technical: key || TECHNICAL.test(a.description ?? ''), personal: PRIVATE.test(a.description ?? ''), unsearchable: a.searchable === false };
  }).filter(d => d.kind.builtin !== 'Vector');
}

// The text attribute that names a record: the first mandatory one, else the first one.
export function nameAttribute(ws, ent) {
  const pk = short(ent.primaryKey);
  const texts = (ent.attributes ?? []).filter(a => a._name !== pk && !kindOf(ws, a).lov && TEXT.has(kindOf(ws, a).builtin));
  return texts.find(a => a.mandatory) ?? texts[0] ?? null;
}

// Newest first when the entity has a date (not a birth date, not personal data), else by name.
const sortDate = d => DATES.has(d.kind?.builtin) && !d.technical && !d.personal && !BIRTH.test(d.attr._name);
export function sortOf(ws, ent) {
  const dates = describe(ws, ent).filter(sortDate).map(d => d.attr);
  const date = dates.find(a => a.mandatory) ?? dates[0];
  if (date) return `${date._name} desc`;
  return `${(nameAttribute(ws, ent) ?? { _name: short(ent.primaryKey) })._name} asc`;
}

const CONTACT = /e-?mail|courriel|phone|t[ée]l[ée]phone|mobile|fax|address|adresse|street|city|ville|postal|postcode|zip|website|url/i;
const STATUS = /status|statut|state|[ée]tat|consent|gdpr|rgpd|opt_?in|opt_?out|complian|conformit/i;
const NAMEISH = /(name|nom|code|title|titre|label|libell[ée]|number|num[ée]ro|id)$/i;
export const SECTIONS = ['identity', 'details', 'contact', 'preferences', 'compliance', 'links'];

function classOf(d, cardAttrs) {
  const a = d.attr, k = d.kind;
  if (d.pk) return 'identity';
  if (CONTACT.test(`${a._name} ${k.typeName ?? ''}`)) return 'contact';
  if (k.builtin === 'Boolean' || STATUS.test(a._name)) return 'compliance';
  if (k.lov) return 'preferences';
  if (DATES.has(k.builtin)) return 'identity';
  if (TEXT.has(k.builtin) && (NAMEISH.test(a._name) || d.matched || cardAttrs.has(a._name))) return 'identity';
  return 'details';
}

// A long text (above 200 characters) is multiline, except names, codes and contact details.
function fieldOf(d, cls) {
  const { attr: a, kind: k } = d;
  const base = { _name: a._name, value: a._name, useCustomLabel: false };
  let f = null;
  if (d.pk && DATA[k.builtin]) f = { _type: 'IdField', ...base, dataType: DATA[k.builtin] };
  else if (k.lov) f = { _type: a.multiValued ? 'ChipsField' : 'MenuField', ...base, dataType: 'STRING' };
  else if (k.complex) f = { _type: 'TextField', ...base, dataType: 'STRING' };
  else if (k.builtin === 'Boolean') f = { _type: 'CheckboxField', ...base, dataType: 'BOOLEAN' };
  else if (k.builtin === 'Binary') f = { _type: 'HyperlinkField', ...base, dataType: 'BINARY' };
  else if (k.builtin === 'UUID') f = { _type: 'IdField', ...base, dataType: 'UUID' };
  else if (DATES.has(k.builtin)) f = { _type: 'DateField', ...base, dataType: DATA[k.builtin] };
  else if (DATA[k.builtin]) {
    f = { _type: 'TextField', ...base, dataType: DATA[k.builtin] };
    const format = numberFormat(d);
    if (format) f.componentProperties = { displayFormat: format, displayFormatValueInterpreter: 'LITERAL' };
    if (k.builtin === 'LongText' || (TEXT.has(k.builtin) && (k.length ?? 0) > 200 && !['identity', 'contact'].includes(cls))) {
      f.componentProperties = { isMultiline: '1', isMultilineValueInterpreter: 'LITERAL', multilineMinLines: '3', multilineMinLinesValueInterpreter: 'LITERAL' };
    }
  }
  if (!f) return null;
  if (d.computed) Object.assign(f, { authoringMode: 'force-browsing', authoringModeValueInterpreter: 'LITERAL' });
  const help = d.computed || d.technical || d.generated ? '' : forPeople(a.description);
  if (help && help !== a.label) Object.assign(f, { helperText: help, helperTextValueInterpreter: 'LITERAL' });
  return f;
}

// The form, collection columns, stepper steps and search form of one entity.
//   ctx: { ws, ent, labels (labelsFor), lang, formRef, tabName, card (its display card object),
//          cardOf(entityFqn) → display card ref of a referenced entity, or null }
export function screens(ctx) {
  const { ws, ent, labels, lang } = ctx;
  const e = fqn(ent);
  const cardAttrs = new Set([ctx.card?.primaryTextExpression, ctx.card?.secondaryTextExpression].filter(Boolean));
  const described = describe(ws, ent);
  const entries = [];
  for (const d of described) {
    const cls = classOf(d, cardAttrs), field = fieldOf(d, cls);
    if (field) entries.push({ ...d, field, cls, onForm: !d.matchingKey });
  }
  for (const { doc: r } of all(ws, 'Reference')) {
    if (r.fromEntity !== e || !r.foreignAttribute?._name) continue;
    const name = `FDN_${r.foreignAttribute._name}`;
    const card = ctx.cardOf(r.toEntity);
    const help = forPeople(r.description);
    entries.push({
      ref: r, cls: 'links', onForm: true, attr: { _name: name },
      field: {
        _type: 'ReferenceField', _name: name, value: name, useCustomLabel: true, label: r.toRoleLabel ?? r.foreignAttribute.label ?? r.foreignAttribute._name,
        dataType: 'STRING', referencedEntity: r.toEntity ?? '', ...(card ? { displayCard: card } : {}),
        ...(help ? { helperText: help, helperTextValueInterpreter: 'LITERAL' } : {}),
      },
    });
  }

  // Sections, in a fixed order, and two columns above six fields.
  const formEntries = entries.filter(x => x.onForm);
  const taken = new Set([ctx.tabName, ...entries.map(x => x.field._name)]);
  const unique = n => { while (taken.has(n)) n = `${n}_`; taken.add(n); return n; };
  // A generated key closes its section: the fields people type come first.
  const sections = SECTIONS.map(cls => ({ cls, items: formEntries.filter(x => x.cls === cls).sort((x, y) => !!x.generated - !!y.generated) })).filter(s => s.items.length).map(s => {
    const [label, description] = labels.sections[s.cls];
    return { ...s, name: unique(s.cls[0].toUpperCase() + s.cls.slice(1)), label, description };
  });
  const sectionDoc = s => ({ _type: 'FormSection', _name: s.name, label: s.label, layoutDirection: 'COLUMN', content: s.items.map(x => x.field) });
  const twoColumns = formEntries.length > 6 && sections.length > 1;
  let content, prefix = {};
  if (twoColumns) {
    // Half a page leaves the left label too little room ("First registrati…"): labels go on top,
    // aligned left (on top they keep the right alignment of a side label otherwise).
    for (const x of formEntries) x.field.labelProperties = { position: 'top', positionValueInterpreter: 'LITERAL', alignment: 'left', alignmentValueInterpreter: 'LITERAL' };
    const total = formEntries.length;
    let best = 1, bestGap = Infinity, left = 0;
    for (let k = 1; k < sections.length; k++) {
      left += sections[k - 1].items.length;
      const gap = Math.abs(total - 2 * left);
      if (gap < bestGap) { bestGap = gap; best = k; }
    }
    const [row, l, r] = [unique('Columns'), unique('LeftColumn'), unique('RightColumn')];
    content = [{ _type: 'FormContainer', _name: row, layoutDirection: 'ROW', content: [
      { _type: 'FormContainer', _name: l, layoutDirection: 'COLUMN', relativeWidth: 50, content: sections.slice(0, best).map(sectionDoc) },
      { _type: 'FormContainer', _name: r, layoutDirection: 'COLUMN', relativeWidth: 50, content: sections.slice(best).map(sectionDoc) },
    ] }];
    sections.forEach((s, i) => { prefix[s.name] = `${row}.${i < best ? l : r}`; });
  } else content = sections.map(sectionDoc);
  const sectionPath = s => [ctx.formRef, ctx.tabName, prefix[s.name], s.name].filter(Boolean).join('.');

  // Table: the display card and five more columns (a status, a date, business fields); the rest
  // can be shown by the user. Booleans, technical attributes, personal data and long texts start hidden.
  const visible = new Set();
  const can = x => !x.technical && !x.personal && x.kind?.builtin !== 'Boolean' && x.kind?.builtin !== 'Binary' && !x.kind?.complex
    && !x.field.componentProperties?.isMultiline && !cardAttrs.has(x.attr._name)
    && (!x.pk || (TEXT.has(x.kind.builtin) && ['MANUAL', undefined].includes(ent.sourceIdGeneration?.mode)));
  const pick = list => { for (const x of list) if (visible.size < 5 && can(x)) visible.add(x); };
  const singleLov = entries.filter(x => x.kind?.lov && !x.attr.multiValued);
  pick([...singleLov.filter(x => x.cls === 'compliance'), ...singleLov].slice(0, 1));
  const dates = entries.filter(sortDate);
  pick([...dates.filter(x => x.attr.mandatory), ...dates].slice(0, 1));
  for (const cls of ['identity', 'links', 'details', 'contact', 'preferences', 'compliance']) pick(entries.filter(x => x.cls === cls));
  const column = x => {
    const f = x.field;
    const col = {
      _type: f._type.replace(/Field$/, 'Column'), _name: f._name, value: f.value, useCustomLabel: f.useCustomLabel, ...(f.label ? { label: f.label } : {}),
      dataType: f.dataType, columnAlign: NUMBERS.has(x.kind?.builtin) ? 'RIGHT' : 'LEFT', visibleByDefault: visible.has(x),
    };
    // hideIfReferenceToParent ("0"/"1" in the schema) does not hide the column in a business view's
    // child tab (sandbox, 14 Oct 2026): scaffold gives each child tab a collection without it.
    if (x.ref) Object.assign(col, { referencedEntity: f.referencedEntity, componentProperties: { hideIfReferenceToParent: '1', hideIfReferenceToParentValueInterpreter: 'LITERAL' } });
    else if (f._type === 'MenuField') col.componentProperties = { displayFormat: 'label', displayFormatValueInterpreter: 'LITERAL' };
    else if (f.componentProperties?.displayFormat) col.componentProperties = { displayFormat: f.componentProperties.displayFormat, displayFormatValueInterpreter: 'LITERAL' };
    return col;
  };
  const tableColumns = [...entries.filter(x => visible.has(x)), ...entries.filter(x => !visible.has(x))].map(column);

  // Stepper: one step per section when the form has two columns and every section holds three
  // fields or more; else one step on the tab (8 fields over 4 steps, two of one field, read badly). Each reference
  // field gets a sorted picker, at its full path (sections and containers are part of it).
  const picker = (x, path) => {
    const target = ws.byFqn.get(x.ref.toEntity)?.doc;
    const sort = target ? (nameAttribute(ws, target) ?? { _name: short(target.primaryKey) })._name : null;
    return { fdnFormField: `${path}.${x.field._name}`, referencePickerType: 'AUTO_COMPLETE', enableUserSort: true, ...(sort ? { sortExpression: sort } : {}) };
  };
  const step = (name, label, extra, pickers) => ({
    _type: 'FormStep', _name: name, label, canFinishSubLevel: true, enabledOnParentCreate: true, enabledOnParentEdit: true,
    formFieldsMode: 'AUTO', enableMasterValuePicking: false, ...extra, ...(pickers.length ? { referenceFormFieldConfigs: pickers } : {}),
  });
  const steps = twoColumns && sections.every(s => s.items.length >= 3)
    ? sections.map(s => step(`${s.name}Step`, s.label, { description: s.description, formSection: sectionPath(s) }, s.items.filter(x => x.ref).map(x => picker(x, sectionPath(s)))))
    : [step(ent._name, ent.label, { formTab: `${ctx.formRef}.${ctx.tabName}` }, sections.flatMap(s => s.items.filter(x => x.ref).map(x => picker(x, sectionPath(s)))))];

  // Search form: text on the names and the key, a drop-down per list of values, a picker per reference.
  const params = [], conditions = [];
  const bind = new Set(), paramNames = new Set();
  const bindName = n => { let b = n.toUpperCase(); while (bind.has(b)) b = `${b}_`; bind.add(b); return b; };
  const paramName = n => { while (paramNames.has(n)) n = `${n}_`; paramNames.add(n); return n; };
  const texts = entries.filter(x => x.cls === 'identity' && !x.technical && !x.personal && !x.unsearchable && !x.ref && TEXT.has(x.kind.builtin) && !x.kind.lov).slice(0, 3);
  if (texts.length) {
    const b = bindName('SEARCH_TEXT');
    params.push({ _type: 'SearchParameter', _name: paramName('SearchText'), label: labels.searchText, bindVariableName: b, dataType: 'String', length: 200, displayType: 'TEXT_FIELD' });
    conditions.push(`(:${b} IS NULL OR ${texts.map(x => `UPPER(${x.attr._name}) LIKE '%' || UPPER(:${b}) || '%'`).join(' OR ')})`);
  }
  for (const x of singleLov.filter(x => !x.technical)) {
    const b = bindName(x.attr._name);
    params.push({ _type: 'SearchParameter', _name: paramName(x.attr._name), label: x.attr.label, bindVariableName: b, dataType: x.attr.dataType, displayType: 'DROP_DOWN', lovDisplayMode: 'LABEL', lovSortMode: 'LABEL' });
    conditions.push(`(:${b} IS NULL OR ${x.attr._name} = :${b})`);
  }
  for (const x of entries.filter(y => y.ref)) {
    const target = ws.byFqn.get(x.ref.toEntity)?.doc;
    const tpk = target && (target.attributes ?? []).find(a => a._name === short(target.primaryKey));
    const tk = tpk && kindOf(ws, tpk);
    if (!tk || !PICKABLE.has(tk.builtin) || tk.lov) continue;
    const role = x.ref.foreignAttribute._name;
    const b = bindName(`${role}_ID`);
    const name = nameAttribute(ws, target);
    params.push({
      _type: 'SearchParameter', _name: paramName(role), label: x.field.label, bindVariableName: b, dataType: tk.builtin,
      ...(tk.builtin === 'String' ? { length: tk.length ?? 128 } : {}), ...(tk.builtin === 'Decimal' || tk.builtin === 'LongInteger' ? { precision: tpk.precision ?? tk.precision ?? 18 } : {}),
      displayType: 'VALUE_PICKER', lookupEntity: x.ref.toEntity, boundSelectExpression: tpk._name, primaryTextExpression: name ? name._name : tpk._name,
      ...(name ? { sortExpression: name._name } : {}),
    });
    conditions.push(`(:${b} IS NULL OR FID_${role} = :${b})`);
  }
  const plural = lowerFirst(ent.pluralLabel ?? pluralLabel(ent.label, lang));
  const searchForm = params.length ? { label: fill(labels.searchForm, { plural }), searchTip: labels.searchTip, semQlCondition: conditions.join(' AND '), searchParameters: params } : null;

  return { tab: content, tableColumns, steps, searchForm, names: taken };
}
