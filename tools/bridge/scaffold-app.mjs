// `scaffold --application`: one application over the scaffolded entities, following the
// guidelines in force (GL-NAV-SHARED-ENTRIES, GL-NAV-DRAWER-SHORT). Quick access (global search
// over their business views, My tasks); the domain folders of DESIGN.md › Navigation when it is a
// table, else one data folder, whose browse entries every persona shares, with no role (the grants decide what each one reads); one stewardship folder gated by
// the steward role (requiredRole on the folder and on every entry, since a folder's role is not
// inherited) with the error and suggested-merge entries and their count badges. When the drawer
// would exceed the guideline, entries move into sub-folders that open as tiles. Colours, avatar,
// logo and cover are left unset: sdp-branding sets them.

import { all } from './workspace.mjs';
import { readDesign, parseDesign } from './design.mjs';
import { fill } from './language.mjs';
import { guideline } from '../guidelines.mjs';

const fqn = doc => `${doc._package}.${doc._name}`;
const IMAGE = { imageAlign: 'MIDDLE_CENTER', imageMode: 'FIT' };
// A persona that fixes data: a steward, data quality, an administrator.
const STEWARD = /steward|qualit|admin|gestionnaire d(e|es) donn/i;
const pascal = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').split(/[^A-Za-z0-9]+/).filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join('');
const firstSentence = t => String(t ?? '').split(/AI agent instructions:/i)[0].replace(/\s+/g, ' ').trim().split(/(?<=[.!?])\s/)[0];

//   views: [{ ent, pluralLabel, view (business view FQN), root (its root entity _name), text (its TEXT
//            search config _name, or null), merges (true when it has a SuggestedMerges filter) }]
export function applicationFor(ws, views, labels) {
  const profile = ws.profile?.doc;
  if (!profile) return { error: 'no DataProductProfile: the application needs its package' };
  const pkg = `${profile._name}.applications`, name = profile._name;
  const found = all(ws, 'Application').find(({ doc }) => fqn(doc) === `${pkg}.${name}`);
  if (found) return { kept: `Application ${pkg}.${name}`, notes: [] };
  const notes = [];
  const at = (...p) => [pkg, name, 'Root', ...p].join('.');
  // Names are unique in the whole application, whatever the folder (the build says so).
  const taken = new Set(['Root', 'QuickAccess', 'GlobalSearch', 'MyTasks']);
  const unique = n => { let x = /^[A-Za-z]/.test(n) ? n : `Folder${n}`; while (taken.has(x)) x = `${x}_`; taken.add(x); return x; };
  const gate = role => (role ? { requiredRole: role } : {});

  const browse = (v, role, folder) => ({
    _type: 'BrowseBusinessViewAction', _name: unique(`${folder}${v.ent._name}`), businessView: v.view, label: v.pluralLabel,
    ...(firstSentence(v.ent.description) ? { description: firstSentence(v.ent.description) } : {}),
    // icon: the drawer; image: the tile when the entry sits in a folder.
    ...(v.ent.iconUrl ? { icon: v.ent.iconUrl, image: v.ent.iconUrl } : {}), ...IMAGE, nbRecordsBadgeVisible: false, ...gate(role),
  });
  // Errors: SAWE on a basic entity (the build refuses SDWE there), SDWE on a matched one.
  const inError = (v, role, folder) => ({
    _type: 'BrowseBusinessViewAction', _name: unique(`${folder}${v.ent._name}InError`), businessView: v.view, label: fill(labels.app.inError, { plural: v.pluralLabel }),
    image: 'images://mdi/alert-circle.svg', ...IMAGE, nbRecordsBadgeVisible: true, viewType: v.ent.entityType === 'BASIC' ? 'SAWE' : 'SDWE', ...gate(role),
  });
  const toMerge = (v, role, folder) => ({
    _type: 'BrowseBusinessViewAction', _name: unique(`${folder}${v.ent._name}ToMerge`), businessView: v.view, label: fill(labels.app.toMerge, { plural: v.pluralLabel }),
    image: 'images://mdi/magnify-scan.svg', ...IMAGE, nbRecordsBadgeVisible: true, viewType: 'GD', appliedFilter: `${v.view}.${v.root}.SuggestedMerges`, ...gate(role),
  });
  const stewardship = (role, folder) => views.flatMap(v => [inError(v, role, folder), ...(v.merges ? [toMerge(v, role, folder)] : [])]);

  // Roles from DESIGN.md: the steward ones gate stewardship; the others read through grants.
  const design = readDesign(ws.projectRoot);
  const parsed = design ? parseDesign(design.text) : null;
  const byRole = new Map();
  for (const p of parsed?.personas ?? []) byRole.set(p.role, [...(byRole.get(p.role) ?? []), p.persona || p.role]);
  for (const v of views) taken.add(`Search${v.ent._name}`);
  const stewardRoles = [...byRole].filter(([role, personas]) => STEWARD.test(`${personas.join(' ')} ${role}`)).map(([role]) => role);
  const stewardRole = stewardRoles[0] ?? null;
  if (stewardRoles.length > 1) notes.push(`several steward roles (${stewardRoles.join(', ')}): stewardship is gated by ${stewardRole}; an entry takes one role, so give the others ${stewardRole} too (sdp-applications › short-drawer)`);
  if (!stewardRole) notes.push('no steward persona in DESIGN.md: the stewardship folder has no requiredRole, gate it (sdp-applications)');
  if (!byRole.size) notes.push('no personas in DESIGN.md: the data folder serves everyone');

  // Drawer budget (GL-NAV-DRAWER-SHORT): the drawer lists each linked folder's children.
  const max = guideline(ws.projectRoot, 'GL-NAV-DRAWER-SHORT')?.params.max ?? Infinity;
  const quick = 2;
  const sub = (key, label, role, entries) => {
    const n = unique(key);
    return { _type: 'FolderAction', _name: n, label, ...IMAGE, ...gate(role), appActions: entries(n) };
  };
  const errorsOf = (role, folder) => views.map(v => inError(v, role, folder));
  const mergesOf = (role, folder) => views.filter(v => v.merges).map(v => toMerge(v, role, folder));
  const stewardFlat = views.length + views.filter(v => v.merges).length;
  const stewardSplit = 1 + (views.some(v => v.merges) ? 1 : 0);
  // DESIGN.md › Navigation, when it is a table of folders and their entities: one domain folder
  // per row, shared (no role), in its order; the entities it does not place go to the data folder.
  const named = (v, n) => [v.ent._name, v.ent.label, v.pluralLabel].some(x => String(x ?? '').toLowerCase() === n.toLowerCase());
  const domains = [];
  const placed = new Set();
  for (const row of parsed?.navigation ?? []) {
    const vs = views.filter(v => !placed.has(v) && row.entities.some(n => named(v, n)));
    if (!vs.length) { notes.push(`DESIGN.md › Navigation: folder "${row.folder}" names no scaffolded entity (${row.entities.join(', ')})`); continue; }
    vs.forEach(v => placed.add(v));
    const n = unique(pascal(row.folder) || 'Domain');
    domains.push({ _type: 'FolderAction', _name: n, label: row.folder, ...IMAGE, appActions: vs.map(v => browse(v, null, n)) });
  }
  if (domains.length) notes.push(`navigation from DESIGN.md: ${domains.map(d => d.label).join(', ')}`);
  const rest = domains.length ? views.filter(v => !placed.has(v)) : views;
  // Stewardship stays flat only when everything fits; data entries come first.
  const dataName = rest.length ? unique('Data') : null;
  const stewardName = unique('Stewardship');
  const domainEntries = domains.reduce((n, d) => n + d.appActions.length, 0);
  let dataEntries;
  const matched = rest.filter(v => v.ent.entityType !== 'BASIC'), basic = rest.filter(v => v.ent.entityType === 'BASIC');
  const splitData = quick + domainEntries + rest.length + stewardSplit > max && matched.length && basic.length;
  if (splitData) {
    dataEntries = [
      sub(`${dataName}Master`, labels.app.masterData, null, n => matched.map(v => browse(v, null, n))),
      sub(`${dataName}Reference`, labels.app.referenceData, null, n => basic.map(v => browse(v, null, n))),
    ];
  } else dataEntries = rest.map(v => browse(v, null, dataName));
  let stewardEntries;
  if (quick + domainEntries + dataEntries.length + stewardFlat > max) {
    stewardEntries = [
      sub(`${stewardName}Errors`, labels.app.errors, stewardRole, n => errorsOf(stewardRole, n)),
      ...(views.some(v => v.merges) ? [sub(`${stewardName}Merges`, labels.app.merges, stewardRole, n => mergesOf(stewardRole, n))] : []),
    ];
  } else stewardEntries = stewardship(stewardRole, stewardName);
  const folders = [
    ...domains,
    ...(dataName ? [{ _type: 'FolderAction', _name: dataName, label: labels.app.data, ...IMAGE, appActions: dataEntries }] : []),
    { _type: 'FolderAction', _name: stewardName, label: labels.app.stewardship, ...IMAGE, ...gate(stewardRole), appActions: stewardEntries },
  ];
  const drawer = quick + domainEntries + dataEntries.length + stewardEntries.length;
  if (drawer > max) notes.push(`the drawer lists ${drawer} entries, over the ${max} of the guidelines: group the data entries by business domain (sdp-applications › short-drawer)`);
  notes.push('theme colours, avatar, logo and cover are not set: set them with sdp-branding');

  const searchable = views.filter(v => v.text);
  const doc = {
    _package: pkg, _type: 'Application', _name: name, label: profile.label ?? name, visibility: 'VISIBLE', applicationTitle: profile.label ?? name,
    // The tenant's default image library holds dm-favicon.svg only (sandbox, 14 Oct 2026): pointing
    // the avatar, logo or cover at images://default/dm-*.svg shows a broken image on every page.
    // The build requires the three properties and accepts them empty.
    avatarImageUrl: '', logoUrl: '', coverImageUrl: '', favIcon: 'images://default/dm-favicon.svg',
    sortStrategy: 'POSITION', historyBrowsingEnabled: true, historyBrowsingRequiredRole: '',
    defaultAction: at('QuickAccess', 'GlobalSearch'),
    ...(searchable.length ? {
      globalSearchConfig: {
        displaySearchForDropdown: true, sortBusinessViewsAlphabetically: true,
        globalSearchBusinessViews: searchable.map(v => ({ _type: 'GlobalSearchBoView', _name: `Search${v.ent._name}`, viewType: 'GD', businessView: v.view, searchTypeConfig: `${v.view}.${v.root}.${v.text}`, maxResults: 10, label: v.pluralLabel })),
      },
    } : {}),
    navDrawer: [
      { _type: 'FolderNavGroup', _name: 'QuickAccess', dividerVisible: true, labelVisible: false, linkedFolder: at('QuickAccess') },
      ...folders.map(f => ({ _type: 'FolderNavGroup', _name: f._name, dividerVisible: true, labelVisible: true, linkedFolder: at(f._name) })),
    ],
    rootFolder: {
      _type: 'FolderAction', _name: 'Root', ...IMAGE,
      appActions: [
        { _type: 'FolderAction', _name: 'QuickAccess', label: labels.app.quickAccess, ...IMAGE, appActions: [
          { _type: 'GlobalSearchAction', _name: 'GlobalSearch', label: labels.app.globalSearch, ...IMAGE },
          { _type: 'MyTasksAction', _name: 'MyTasks', label: labels.app.myTasks, ...IMAGE, badgeVisible: true },
        ] },
        ...folders,
      ],
    },
  };
  return { doc, notes };
}

// The view facts applicationFor needs, read from a business view document.
export function viewFacts(bvDoc) {
  const root = bvDoc?.rootBusinessViewEntity;
  return {
    root: root?._name,
    text: (root?.businessEntitySearchConfigs ?? []).find(c => c.searchType === 'TEXT' && c.enabled !== false)?._name ?? null,
    merges: (root?.businessEntityBuiltInFilters ?? []).some(f => f._name === 'SuggestedMerges'),
  };
}
