import { all, walkObj } from '../../bridge/workspace.mjs';

const DUPS_ACTIONS = new Set(['ReviewAndConfirm', 'MergeOrSplit', 'ReviewSuggestions']);

// A duplicate manager nobody can open: no action of a used action set names it. Only data
// products that have a DupsManager are checked; a matched entity without one is sdp-matching's call.
export default {
  id: 'SDP-MATCH-NO-REVIEW-ENTRY',
  domain: 'experience',
  severity: 'warning',
  title: 'Duplicate manager with no entry point',
  why: 'A DupsManager is opened from the duplicate actions of an action set (ReviewAndConfirm, MergeOrSplit, ReviewSuggestions) that a business view or collection uses. With no such action the stewards of a matched entity have no screen to review its duplicates, and the build is green (field report: a merge that emptied the actions list removed the duplicate actions the scaffold had written).',
  fix: 'Restore the duplicate actions in the entity\'s action set (scaffold writes them), and make sure a business view or collection the application reaches uses that action set.',
  skill: 'sdp-matching',
  productAsk: 'P4',
  check(ws, report) {
    const used = new Set();
    for (const o of ws.byFqn.values()) walkObj(o.doc, (k, v) => { if (k === 'actionSet' && typeof v === 'string') used.add(v); });
    const opened = new Set();
    for (const { doc } of all(ws, 'ActionSet')) {
      if (!used.has(`${doc._package}.${doc._name}`)) continue;
      walkObj((doc.actions ?? []).filter(a => DUPS_ACTIONS.has(a?._type)), (k, v) => { if (k === 'dupsManager' && typeof v === 'string') opened.add(v); });
    }
    for (const { file, doc } of all(ws, 'DupsManager')) {
      const fqn = `${doc._package}.${doc._name}`;
      if (!opened.has(fqn)) report(file, '$', `Duplicate manager ${doc._name} (entity ${String(doc.entity).split('.').pop()}) is opened by no ${[...DUPS_ACTIONS].join(', ')} action of an action set in use.`);
    }
  },
};
