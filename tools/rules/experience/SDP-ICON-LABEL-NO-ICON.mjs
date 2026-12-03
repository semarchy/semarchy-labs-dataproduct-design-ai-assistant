import { all } from '../../bridge/workspace.mjs';

const ICON = new Set(['ICON', 'ICON_LABEL']);
// Only reported when the entity has no iconUrl either: whether the data app falls back on the
// entity's icon is not established, so a place with one to reuse is left alone.
// An entity the workspace could not read (SDP-YAML-PARSE) counts as having one.
const entityIcon = (ws, fqn) => { const e = ws.byFqn.get(fqn); return e ? e.doc.iconUrl : true; };

export default {
  id: 'SDP-ICON-LABEL-NO-ICON',
  domain: 'experience',
  severity: 'warning',
  title: 'Tab or node shown with an icon, and no icon anywhere',
  why: 'A form tab, transition or business view root set to ICON_LABEL, with no icon of its own nor on its entity, builds green and shows a label only, next to tabs that show icon and label: the record header looks inconsistent (field report).',
  fix: 'Give the entity an iconUrl and reuse it here (iconUrl, rootIconUrl), or show the label only (LABEL).',
  skill: 'sdp-business-views',
  productAsk: 'P4',
  check(ws, report) {
    for (const { file, doc } of all(ws, 'Form')) {
      (doc.formTabs ?? []).forEach((t, i) => {
        if (ICON.has(t.displayFormTabAs) && !t.iconUrl && !entityIcon(ws, doc.entity)) report(file, `$.formTabs[${i}].iconUrl`, `Form tab ${t._name} is shown as ${t.displayFormTabAs} without an iconUrl.`);
      });
    }
    for (const { file, doc } of all(ws, 'BusinessView')) {
      if (ICON.has(doc.displayRootNodeAs) && !doc.rootIconUrl && !entityIcon(ws, doc.rootBusinessViewEntity?.entity ?? doc.entity)) report(file, '$.rootIconUrl', `Business view ${doc._name}: the root node is shown as ${doc.displayRootNodeAs} without a rootIconUrl.`);
      (function visit(bve, where) {
        for (const [i, t] of (bve?.transitions ?? []).entries()) {
          const w = `${where}.transitions[${i}]`;
          if ((ICON.has(t.displayFormTabAs) || ICON.has(t.displayTransitionNodeAs)) && !t.iconUrl && !entityIcon(ws, t.businessViewEntity?.entity)) report(file, `${w}.iconUrl`, `Transition ${t._name} is shown with an icon but has no iconUrl.`);
          visit(t.businessViewEntity, `${w}.businessViewEntity`);
        }
      })(doc.rootBusinessViewEntity, '$.rootBusinessViewEntity');
    }
  },
};
