import { all, entityOf } from '../../bridge/workspace.mjs';

// Attribute names that describe where a record came from: SourceSystem, SourceCustomerId,
// SrcEmail, OriginPhone, SystemCode, ExternalId. OriginalLanguage and Sources are not.
const SOURCE_NAME = /^(?:Source|Src|Origin)(?:[A-Z_0-9]|$)|^(?:System|External|Legacy)(?:Id|ID|Key|Code|Name)?$/;

export default {
  id: 'SDP-ENTITY-SOURCE-XREF',
  domain: 'modeling',
  severity: 'warning',
  title: 'Basic entity that re-implements the source cross-reference of a matched entity',
  why: 'A fuzzy-matched or ID-matched entity already keeps one master record per source record, each with its SourceID, its PublisherID and the values that source sent. A basic entity referencing it with attributes such as SourceSystem, SourceId, SourceEmail and SourcePhone duplicates that cross-reference by hand, and nothing keeps the two in step. The name pattern is a heuristic.',
  fix: 'Load each source\'s record into the matched entity under its own publisher and SourceID, and read the cross-reference from its master records (the MD view, built-in attributes SourceID and PublisherID). A child of the matched entity names its parent with SourceID_<Role> and PublisherID_<Role> in a load. Keep the basic entity only for facts the master records cannot hold.',
  skill: 'sdp-entities',
  productAsk: 'none (modeling heuristic)',
  check(ws, report) {
    const matchedParents = new Map();
    for (const { doc } of all(ws, 'Reference')) {
      const to = entityOf(ws, doc.toEntity);
      if (to?.entityType !== 'FUZZY_MATCHED' && to?.entityType !== 'ID_MATCHED') continue;
      if (!matchedParents.has(doc.fromEntity)) matchedParents.set(doc.fromEntity, new Set());
      matchedParents.get(doc.fromEntity).add(to._name);
    }
    for (const { file, doc } of all(ws, 'Entity')) {
      if ((doc.entityType ?? 'BASIC') !== 'BASIC') continue;
      const parents = matchedParents.get(`${doc._package}.${doc._name}`);
      if (!parents) continue;
      const names = (Array.isArray(doc.attributes) ? doc.attributes : []).map(a => a?._name).filter(n => typeof n === 'string' && SOURCE_NAME.test(n));
      if (names.length < 2) continue;
      const matched = [...parents].join(', ');
      report(file, '$.attributes', `${doc._name} is basic, references matched entity ${matched} and stores ${names.join(', ')}: the master records of ${matched} already hold each source's id, publisher and values.`);
    }
  },
};
