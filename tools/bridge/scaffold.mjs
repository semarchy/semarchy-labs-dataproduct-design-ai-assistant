// `scaffold <Entity>…`: the standard per-entity UI chain, as SEML the build accepts — display card,
// collection view, form, stepper, duplicates manager (fuzzy-matched only), action set, business
// view and, by default, a search form (sunset: `sem-design data-product generate`, product ask P3).
//
// By default the screens are refined (scaffold-screens.mjs): form sections by what the fields hold,
// two columns above six fields, help texts, read-only computed values, matching keys off the
// form, six visible columns, sorted views, one stepper step per section of three fields or more,
// a search form, a child tab without the parent column, a sources tab on matched entities, and
// every label, action labels included, in the design language (DESIGN.md "Label language:", or
// --lang; languages.json). `--plain` writes the Design extension's "Create application components"
// shapes instead, with three differences, on purpose:
//   - the display card shows the first text attribute rather than SEM_TO_CHAR2(<key>);
//   - labels come from the entity's pluralLabel when it has one (any design language);
//   - standard actions keep the platform's own labels (useCustomLabel: false), which follow the
//     viewer's browser language, not the design language;
// and, in both modes, the business view gets one tab per child reference. `--application` adds
// an application over the scaffolded entities (scaffold-app.mjs).
// Existing objects are reused, never overwritten: an entity that already has a default form
// keeps it, and the new objects point to it.

import yaml from '../vendor/js-yaml.mjs';
import { all, short } from './workspace.mjs';
import { kindOf, DATA, TEXT, screens, sortOf } from './scaffold-screens.mjs';
import { applicationFor, viewFacts } from './scaffold-app.mjs';
import { designLanguage, languageCode, labelsFor, fill, lowerFirst, pluralLabel, LANGUAGES } from './language.mjs';

const FOLDERS = { DisplayCard: 'display_cards', CollectionView: 'collection_views', Form: 'forms', Stepper: 'steppers', DupsManager: 'dups_managers', ActionSet: 'action_sets', BusinessView: 'business_views', SearchForm: 'search_forms' };

// The English plural of a technical name (object and step names).
export function plural(word) {
  if (!word) return word;
  const p = /[^aeiou]y$/i.test(word) ? `${word.slice(0, -1)}ies` : /(s|x|z|ch|sh)$/i.test(word) ? `${word}es` : `${word}s`;
  return p === word ? `${word}s` : p;
}

const fqn = doc => `${doc._package}.${doc._name}`;

// --plain: the fields of an entity, in the extension's order: own attributes, then one reference
// field per to-one reference.
function fields(ws, ent) {
  const pk = short(ent.primaryKey);
  const out = [];
  for (const a of ent.attributes ?? []) {
    const k = kindOf(ws, a);
    if (k.builtin === 'Vector') continue;
    const base = { _name: a._name, value: a._name, useCustomLabel: false };
    if (a._name === pk && DATA[k.builtin]) out.push({ _type: 'IdField', ...base, dataType: DATA[k.builtin] });
    else if (k.lov) out.push({ _type: 'MenuField', ...base, dataType: 'STRING' });
    else if (k.complex) out.push({ _type: 'TextField', ...base, dataType: 'STRING' });
    else if (k.builtin === 'Boolean') out.push({ _type: 'CheckboxField', ...base, dataType: 'BOOLEAN' });
    else if (k.builtin === 'Binary') out.push({ _type: 'HyperlinkField', ...base, dataType: 'BINARY' });
    else if (k.builtin === 'UUID') out.push({ _type: 'IdField', ...base, dataType: 'UUID' });
    else if (DATA[k.builtin]) out.push({ _type: 'TextField', ...base, dataType: DATA[k.builtin] });
  }
  for (const { doc: r } of all(ws, 'Reference')) {
    if (r.fromEntity !== fqn(ent) || !r.foreignAttribute?._name) continue;
    const name = `FDN_${r.foreignAttribute._name}`;
    out.push({ _type: 'ReferenceField', _name: name, value: name, useCustomLabel: false, dataType: 'STRING', referencedEntity: r.toEntity ?? '' });
  }
  return out;
}

// The default object of a type for an entity, when one exists already.
function existing(ws, type, entity) {
  const own = all(ws, type).map(o => o.doc).filter(d => d.entity === entity);
  const flag = type === 'ActionSet' ? 'defaultActionSet' : 'default';
  return own.find(d => d[flag] === true) ?? (['Stepper', 'DupsManager', 'BusinessView', 'SearchForm'].includes(type) ? own[0] : null) ?? null;
}

function displayCardFor(ws, ent) {
  const pk = short(ent.primaryKey);
  const texts = (ent.attributes ?? []).filter(a => a._name !== pk && !kindOf(ws, a).lov && TEXT.has(kindOf(ws, a).builtin));
  const primary = texts.find(a => a.mandatory) ?? texts[0];
  const secondary = texts.find(a => a !== primary);
  const pkType = kindOf(ws, (ent.attributes ?? []).find(a => a._name === pk) ?? {}).builtin;
  const matched = ['FUZZY_MATCHED', 'ID_MATCHED'].includes(ent.entityType);
  const fallback = matched ? `SEM_TO_CHAR2(${pk})` : TEXT.has(pkType) ? pk : pkType === 'UUID' ? `SEM_UUID_TO_CHAR(${pk})` : `SEM_NUMBER_TO_CHAR(${pk})`;
  return {
    primaryTextExpression: primary ? primary._name : fallback,
    ...(secondary ? { secondaryTextExpression: secondary._name } : {}),
    ...(ent.iconUrl ? { avatarImageValue: ent.iconUrl } : {}),
    primaryImageValueInterpreter: 'LITERAL', avatarImageSourceType: 'URL', primaryImageAlign: 'MIDDLE_CENTER', primaryImageMode: 'FIT',
    primaryImageFallbackValueInterpreter: 'LITERAL', primaryImageFallbackSourceType: 'URL', avatarImageValueInterpreter: 'LITERAL',
    primaryImageSourceType: 'URL', avatarImageAlign: 'MIDDLE_CENTER', avatarImageMode: 'FIT',
  };
}

const search = (...types) => types.map(([name, searchType, customForm]) => ({ _name: name, _type: 'BusinessEntitySearchTypeConfig', searchType, ...(customForm ? { customForm } : {}) }));
// The build needs a label on each action. --plain keeps useCustomLabel: false (the platform's
// label, in the viewer's language, so this English text is never displayed); by default the
// label comes from languages.json, in the design language, with useCustomLabel: true.
const actionWith = custom => (type, name, label, extra) => ({ _type: type, _name: name, label, useCustomLabel: custom, ...extra, waitDialogEnabled: false });
const PLAIN_ACTIONS = {
  create: 'Create', edit: 'Edit', massUpdate: 'Mass Update', delete: 'Delete', export: 'Export', import: 'Import', browseGraph: 'Browse Graph', copy: 'Copy',
  directConfirmDuplicates: 'Direct Confirm Duplicates', reviewAndConfirmDuplicates: 'Review and Confirm Duplicates', mergeOrSplitDuplicates: 'Merge Or Split Duplicates',
  reviewDuplicateSuggestions: 'Review Duplicates Suggestions', explainRecord: 'Explain Record',
};

// The design language: --lang, else DESIGN.md "Label language:", else English (with a note).
function resolveLanguage(ws, lang, notes) {
  if (lang) {
    const code = languageCode(lang);
    return code ? { code } : { error: `unknown language ${lang}: languages.json knows ${LANGUAGES.join(', ')}` };
  }
  const declared = designLanguage(ws.projectRoot);
  if (declared?.code) return { code: declared.code };
  notes.push(declared
    ? `DESIGN.md declares the label language "${declared.declared}", which languages.json does not know: labels in English, translate them or add the language`
    : 'no design language (DESIGN.md "Label language:" or --lang): labels in English');
  return { code: 'en' };
}

// Plans the objects of every entity first, so a business view can point to a child's objects
// created in the same run.
export function scaffold(ws, entityNames, { children = true, plain = false, lang = null, application = false } = {}) {
  const entities = entityNames.map(n => all(ws, 'Entity').map(o => o.doc).find(d => d._name === n) ?? n);
  const unknown = entities.filter(e => typeof e === 'string');
  if (unknown.length) return { error: `no entity named ${unknown.join(', ')}` };
  const noKey = entities.filter(e => !e.primaryKey || !e.label);
  if (noKey.length) return { error: `${noKey.map(e => e._name).join(', ')}: an entity needs a label and a primary key first` };
  const docs = [], kept = [], notes = [];
  const language = plain && !application ? { code: 'en' } : resolveLanguage(ws, lang, notes);
  if (language.error) return { error: language.error };
  const code = language.code, labels = labelsFor(code);
  const action = actionWith(!plain);

  const plan = new Map(); // entity fqn → { type: { ref, doc|null } }
  for (const ent of entities) {
    const e = fqn(ent);
    const pkg = folder => `${ent._package}.${folder}`;
    const pick = (type, name) => {
      const found = existing(ws, type, e);
      return found ? { ref: fqn(found), doc: null, existing: found } : { ref: `${pkg(FOLDERS[type])}.${name}`, doc: { _package: pkg(FOLDERS[type]), _type: type, _name: name } };
    };
    const p = {
      DisplayCard: pick('DisplayCard', `${ent._name}DisplayCard`),
      CollectionView: pick('CollectionView', `${ent._name}CollectionView`),
      Form: pick('Form', `${ent._name}Form`),
      Stepper: pick('Stepper', `Author${plural(ent._name)}`),
      ActionSet: pick('ActionSet', `${ent._name}ActionSet`),
      BusinessView: pick('BusinessView', `${ent._name}BusinessView`),
    };
    if (ent.entityType === 'FUZZY_MATCHED') p.DupsManager = pick('DupsManager', `ManageDuplicatesOn${ent._name}`);
    if (!plain) p.SearchForm = pick('SearchForm', `${ent._name}SearchForm`);
    p.formTab = p.Form.existing ? `${p.Form.ref}.${p.Form.existing.formTabs?.[0]?._name}` : `${p.Form.ref}.${ent._name}`;
    plan.set(e, p);
  }
  // A child is reachable when its objects exist or are planned in this run.
  const objectsOf = c => plan.get(c) ?? (() => {
    const get = t => existing(ws, t, c);
    const [card, coll, form, actions] = ['DisplayCard', 'CollectionView', 'Form', 'ActionSet'].map(get);
    return coll && form ? { DisplayCard: { ref: card && fqn(card) }, CollectionView: { ref: fqn(coll) }, Form: { ref: fqn(form) }, ActionSet: { ref: actions && fqn(actions) } } : null;
  })();
  // The display card of a referenced entity, planned or existing.
  const cardOf = target => {
    const planned = plan.get(target)?.DisplayCard?.ref;
    const found = existing(ws, 'DisplayCard', target);
    return planned ?? (found ? fqn(found) : null);
  };

  // Refined screens, once per entity: a parent's tab reuses its child's columns.
  const refined = new Map();
  const screensOf = ent => {
    const p = plan.get(fqn(ent));
    if (plain || !p) return null;
    if (!refined.has(fqn(ent))) {
      const tabName = p.Form.existing ? p.Form.existing.formTabs?.[0]?._name : ent._name;
      const card = p.DisplayCard.existing ?? displayCardFor(ws, ent);
      refined.set(fqn(ent), screens({ ws, ent, labels, lang: code, formRef: p.Form.ref, tabName, card, cardOf }));
    }
    return refined.get(fqn(ent));
  };
  const collectionBody = (card, label, cardRef, tableColumns) => {
    const lines = card.secondaryTextExpression ? 2 : 1;
    return {
      displayCard: cardRef, gridAllowed: false, gridColumns: 4, gridTextPosition: 'BOTTOM', gridTileHeight: '1:1',
      gridTileLines: lines, listAllowed: true, listItemLines: lines, listShowDisplayCardAvatar: !!card.avatarImageValue, listShowDivider: true,
      tableAllowed: true, tableDisplayCardColumnLabel: label, tableRowLines: lines, tableShowDisplayCard: true, tableColumns,
    };
  };

  const views = [];
  for (const ent of entities) {
    const e = fqn(ent), p = plan.get(e);
    const label = ent.label, pluralLbl = ent.pluralLabel ?? (plain ? plural(ent.label) : pluralLabel(ent.label, code));
    for (const [type, o] of Object.entries(p)) if (o?.existing) kept.push(`${type} ${o.ref}`);
    const card = p.DisplayCard.existing ?? displayCardFor(ws, ent);
    const add = (o, body) => { if (o.doc) docs.push({ ...o.doc, entity: e, ...body }); };
    // Refined screens; a kept form keeps its own tab, and the stepper then uses that tab.
    const s = screensOf(ent);
    const f = plain ? fields(ws, ent) : null;

    add(p.DisplayCard, { default: true, ...displayCardFor(ws, ent) });
    add(p.CollectionView, {
      default: true,
      ...collectionBody(card, label, p.DisplayCard.ref, plain ? f.map(x => {
        const { referencedEntity, ...rest } = x;
        return { ...rest, _type: x._type.replace(/Field$/, 'Column'), columnAlign: 'LEFT', visibleByDefault: true, ...(referencedEntity !== undefined ? { referencedEntity } : {}) };
      }) : s.tableColumns),
    });
    const tab = { _type: 'FormTab', _name: ent._name, label, documentationInterpreter: 'LITERAL', visibleValue: '1', visibleValueInterpreter: 'LITERAL' };
    add(p.Form, {
      default: true,
      formTabs: [plain
        ? { ...tab, displayFormTabAs: 'LABEL', content: f }
        : { ...tab, displayFormTabAs: ent.iconUrl ? 'ICON_LABEL' : 'LABEL', ...(ent.iconUrl ? { iconUrl: ent.iconUrl } : {}), content: s.tab }],
    });
    const oneStep = { _type: 'FormStep', _name: ent._name, label, canFinishSubLevel: true, enabledOnParentCreate: true, enabledOnParentEdit: true, formFieldsMode: 'AUTO', enableMasterValuePicking: false, formTab: p.formTab };
    add(p.Stepper, {
      label: plain ? pluralLbl : fill(labels.stepper, { plural: lowerFirst(pluralLbl) }),
      rootStep: {
        _type: 'CollectionStep', _name: plural(ent._name), label: pluralLbl, canFinishSubLevel: true, enabledOnParentCreate: true, enabledOnParentEdit: true,
        formFieldsMode: 'AUTO', linear: false, childDeleteType: 'HARD_DELETE', collectionView: p.CollectionView.ref, defaultDisplayType: 'TABLE',
        customSortEnabled: false, userDefinedSortEnabled: true, displayGridAllowed: false, displayListAllowed: true, displayTableAllowed: true, useCustomCollectionLabel: false,
        childSteps: plain || p.Form.existing ? [oneStep] : s.steps,
      },
    });
    if (p.DupsManager) add(p.DupsManager, {
      enableMasterValuePicking: true, displayCard: p.DisplayCard.ref, formTab: p.formTab, collectionView: p.CollectionView.ref,
      checkoutCustomSortEnabled: false, checkoutUserDefinedSortEnabled: true, checkoutDefaultDisplayType: 'TABLE',
      checkoutDisplayGridAllowed: false, checkoutDisplayListAllowed: true, checkoutDisplayTableAllowed: true,
    });
    if (p.SearchForm && s.searchForm) add(p.SearchForm, s.searchForm);
    const customForm = p.SearchForm && (p.SearchForm.existing || s.searchForm) ? p.SearchForm.ref : null;

    const S = p.Stepper.ref, P = `Author${plural(ent._name)}`, A = plain ? PLAIN_ACTIONS : labels.actions;
    const copy = ['SEQUENCE', 'UUID'].includes(ent.sourceIdGeneration?.mode) ? [action('CopyAction', `Copy${P}`, A.copy, { stepper: S, multipleSelectionAllowed: true })] : [];
    const dups = p.DupsManager ? [
      action('DirectConfirmDupsAction', 'DirectConfirmDuplicates', A.directConfirmDuplicates, {}),
      action('ReviewAndConfirm', `ReviewAndConfirmDuplicates${short(p.DupsManager.ref)}`, A.reviewAndConfirmDuplicates, { dupsManager: p.DupsManager.ref, enableEdit: true, mandateConfirmAll: false }),
      action('MergeOrSplit', `MergeOrSplitDuplicates${short(p.DupsManager.ref)}`, A.mergeOrSplitDuplicates, { dupsManager: p.DupsManager.ref, enableEdit: true }),
      action('ReviewSuggestions', `ReviewSuggestionsDuplicates${short(p.DupsManager.ref)}`, A.reviewDuplicateSuggestions, { dupsManager: p.DupsManager.ref, enableEdit: true, onAcceptPromptGoldenId: false, mandateResolveAllSuggestions: false }),
      action('ExplainRecordAction', 'ExplainRecord', A.explainRecord, { displayCard: p.DisplayCard.ref, formTab: p.formTab }),
    ] : [];
    add(p.ActionSet, {
      label, defaultActionSet: true,
      actions: [
        action('CreateAction', `Create${P}`, A.create, { stepper: S, createMultiple: false, createdRecordType: 'GOLDEN', allowOtherPublishers: true }),
        action('EditAction', `Edit${P}`, A.edit, { stepper: S, multipleSelectionAllowed: true, availableForGoldenData: true, availableForMasterData: false, availableForErrorData: false }),
        action('MassUpdateAction', `MassUpdate${P}`, A.massUpdate, { stepper: S, availableForGoldenData: true, availableForErrorData: false, availableForMasterData: false }),
        // The build refuses a delete action on an entity without enableDelete.
        ...(ent.enableDelete === true ? [action('DeleteAction', 'Delete', A.delete, { multipleSelectionAllowed: true, deleteType: 'HARD_DELETE', availableForGoldenData: true, availableForMasterData: false })] : []),
        action('ExportAction', 'Export', A.export, {}),
        action('ImportAction', `Import${P}`, A.import, { importMode: 'CREATE_AND_UPDATE', stepper: S, importedRecordType: 'GOLDEN', allowOtherPublishers: true }),
        action('BrowseGraphAction', 'BrowseGraph', A.browseGraph, {}),
        ...copy, ...dups,
      ],
    });

    // One tab per child reference (to-many), named so that it never repeats a form element.
    const taken = new Set(plain ? [ent._name, ...f.map(x => x._name)] : s.names);
    const transitions = [];
    if (children) for (const { doc: r } of all(ws, 'Reference')) {
      if (r.toEntity !== e || !r.fromRoleName) continue;
      const child = objectsOf(r.fromEntity);
      if (!child) { notes.push(`${ent._name}: no tab for ${r.fromRoleName}, ${short(r.fromEntity)} has no default collection and form (scaffold it too)`); continue; }
      let name = `${r.fromRoleName}Tab`;
      while (taken.has(name)) name = `${name}_`;
      taken.add(name);
      const tabLabel = r.fromRolePluralLabel ?? (plain ? plural(r.fromRoleLabel ?? r.fromRoleName) : pluralLabel(r.fromRoleLabel ?? r.fromRoleName, code));
      const childEnt = ws.byFqn.get(r.fromEntity)?.doc;
      const icon = plain ? null : childEnt?.iconUrl;
      // The child's columns without the one pointing back to this parent, in a collection of its own.
      let collection = child.CollectionView.ref;
      const cs = childEnt && plan.get(r.fromEntity)?.CollectionView.doc ? screensOf(childEnt) : null;
      if (cs) {
        const cp = plan.get(r.fromEntity);
        const name = `${childEnt._name}By${r.foreignAttribute._name}CollectionView`;
        const pkgName = `${childEnt._package}.${FOLDERS.CollectionView}`;
        const childCard = cp.DisplayCard.existing ?? displayCardFor(ws, childEnt);
        docs.push({ _package: pkgName, _type: 'CollectionView', _name: name, entity: r.fromEntity, default: false,
          ...collectionBody(childCard, childEnt.label, cp.DisplayCard.ref, cs.tableColumns.filter(c => c._name !== `FDN_${r.foreignAttribute._name}`)) });
        collection = `${pkgName}.${name}`;
      }
      const shown = icon ? 'ICON_LABEL' : 'LABEL';
      transitions.push({
        _type: 'BusinessViewTransition', _name: name, label: tabLabel, pluralLabel: tabLabel, useCustomLabel: true,
        transitionPath: r.fromRoleName, transitionType: 'FULLY_QUALIFIED', displayFormTabAs: shown, displayTransitionNodeAs: shown, ...(icon ? { iconUrl: icon } : {}),
        businessViewEntity: {
          _type: 'BusinessViewEntity', _name: `${ent._name}${r.fromRoleName}`, entity: r.fromEntity,
          ...(child.ActionSet?.ref ? { actionSet: child.ActionSet.ref } : {}),
          collection, form: child.Form.ref, ...(child.DisplayCard?.ref ? { displayCard: child.DisplayCard.ref } : {}),
          outlineVisible: false, displayRecordCount: 'ALWAYS', enableUserDefinedSort: true,
          ...(plain || !childEnt ? { overrideDefaultSort: false } : { overrideDefaultSort: true, sortExpression: sortOf(ws, childEnt) }),
          listAllowed: true, tableAllowed: true, gridAllowed: false, businessEntitySearchConfigs: search(['TextConfig', 'TEXT']),
        },
      });
    }
    // A matched entity (fuzzy or ID) gets its record lineage: the masters that make the golden record,
    // and under each master its source records. Reserved transition paths; the default collection,
    // form and card render every level.
    if (!plain && ['FUZZY_MATCHED', 'ID_MATCHED'].includes(ent.entityType)) {
      const level = (name, path, label, icon, nested) => {
        let n = name;
        while (taken.has(n)) n = `${n}_`;
        taken.add(n);
        return {
          _type: 'BusinessViewTransition', _name: n, label, pluralLabel: label, useCustomLabel: true, transitionPath: path, transitionType: 'FULLY_QUALIFIED',
          displayFormTabAs: 'ICON_LABEL', displayTransitionNodeAs: 'ICON_LABEL', iconUrl: icon, filter: '1 = 1',
          businessViewEntity: {
            _type: 'BusinessViewEntity', _name: `${ent._name}${path}`, entity: e, collection: p.CollectionView.ref, form: p.Form.ref, displayCard: p.DisplayCard.ref,
            outlineVisible: false, displayRecordCount: 'ALWAYS', enableUserDefinedSort: true, overrideDefaultSort: false,
            listAllowed: true, tableAllowed: true, gridAllowed: false, businessEntitySearchConfigs: search(['TextConfig', 'TEXT']),
            ...(nested ? { transitions: [nested] } : {}),
          },
        };
      };
      transitions.push(level('MasterRecords', 'MasterRecords', labels.lineage.masters, 'images://mdi/puzzle.svg',
        level('SourceRecords', 'SourceRecords', labels.lineage.sources, 'images://mdi/database-arrow-right.svg')));
    }
    // A fuzzy-matched entity gets the suggested-merges filter its stewards' entry applies.
    const mergeFilter = !plain && ent.entityType === 'FUZZY_MATCHED'
      ? [{ _type: 'BusinessEntityBuiltInFilter', _name: 'SuggestedMerges', label: labels.suggestedMerges, semQlCondition: 'SuggestedMergeID IS NOT NULL', visible: true }] : [];
    add(p.BusinessView, {
      // The entity's icon on its root node, as on its form tab, its tabs in parents and its drawer entry.
      rootLabel: pluralLbl, rootPluralLabel: pluralLbl, ...(!plain && ent.iconUrl ? { displayRootNodeAs: 'ICON_LABEL', rootIconUrl: ent.iconUrl } : { displayRootNodeAs: plain ? 'ICON_LABEL' : 'LABEL' }),
      rootBusinessViewEntity: {
        _type: 'BusinessViewEntity', _name: ent._name, entity: e, actionSet: p.ActionSet.ref, collection: p.CollectionView.ref, form: p.Form.ref,
        displayCard: p.DisplayCard.ref, outlineVisible: false, displayRecordCount: 'ALWAYS',
        // The first config is the one the filter panel opens on: the search form when there is one.
        businessEntitySearchConfigs: search(...(customForm ? [['CustomFormConfig', 'CUSTOM_FORM', customForm]] : []), ['TextConfig', 'TEXT'], ['FormConfig', 'BY_FORM'], ['AdvancedConfig', 'ADVANCED'], ['SemqlConfig', 'SEMQL']),
        ...(mergeFilter.length ? { businessEntityBuiltInFilters: mergeFilter } : {}),
        ...(plain ? { overrideDefaultSort: false } : { overrideDefaultSort: true, sortExpression: sortOf(ws, ent) }),
        enableUserDefinedSort: true, listAllowed: true, tableAllowed: true, gridAllowed: false,
        ...(transitions.length ? { transitions } : {}),
      },
      enableHierarchyView: false, useHierarchyOnOpen: false,
    });
    const bv = p.BusinessView.existing ?? docs.find(d => d._type === 'BusinessView' && d.entity === e);
    views.push({ ent, pluralLabel: pluralLbl, view: p.BusinessView.ref, ...viewFacts(bv) });
  }
  // One icon per entity, reused everywhere: without one, every place shows a label only.
  const noIcon = plain ? [] : entities.filter(e => !e.iconUrl).map(e => e._name);
  if (noIcon.length) notes.push(`${noIcon.join(', ')}: no iconUrl on the entity, so its form tab, root node, tabs and drawer entry show a label only; set one before scaffolding (sdp-branding; a built-in images://mdi/<name>.svg is checked by prove check), or patch the screens already written with apply --merge`);
  if (application) {
    const app = applicationFor(ws, views, labels);
    if (app.error) return { error: app.error };
    if (app.kept) kept.push(app.kept);
    if (app.doc) docs.push(app.doc);
    notes.push(...app.notes);
  }
  const bundle = docs.map(d => yaml.dump(d, { lineWidth: -1, noRefs: true }).replace(/^(\s*gridTileHeight:) 1:1$/m, "$1 '1:1'")).join('---\n');
  return { objects: docs.map(d => `${d._type} ${d._package}.${d._name}`), kept, notes, bundle, language: code };
}
