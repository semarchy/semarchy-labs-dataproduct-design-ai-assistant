import { all } from '../../bridge/workspace.mjs';

// SemQL's built-in record aliases (product source: the SemQL attribute builder and context
// creators). A role with one of these names is shadowed by the alias.
const ALIASES = new Set(['Record', 'Record1', 'Record2', 'Referenced', 'ParentRecord', 'GoldenRecord', 'MasterRecord',
  'SourceRecord', 'SourceAuthoringRecord', 'ExplainRecord', 'CurrentGoldenRecord', 'CurrentMasterRecord']);

export default {
  id: 'SDP-REF-ROLE-RECORD',
  domain: 'modeling',
  severity: 'error',
  title: 'Reference role named like a SemQL record alias',
  why: 'Record, ParentRecord, GoldenRecord and the other record aliases are SemQL keywords. A role with one of these names builds until an expression navigates it, then fails ("no parent context available to use ParentRecord", sem-design 2.0.0). Names that only contain the word, such as ServiceRecords, are fine.',
  fix: 'Name the role after the business object (ParentDepot, ParentCustomer).',
  skill: 'sdp-references',
  productAsk: 'P4',
  check(ws, report) {
    for (const { file, doc } of all(ws, 'Reference')) {
      for (const prop of ['fromRoleName', 'toRoleName']) {
        if (ALIASES.has(doc[prop])) report(file, `$.${prop}`, `Role ${doc[prop]} of reference ${doc._name} is a SemQL record alias: expressions that navigate it fail.`);
      }
    }
  },
};
