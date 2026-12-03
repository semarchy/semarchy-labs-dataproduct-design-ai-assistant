import { all, short } from '../../bridge/workspace.mjs';

export default {
  id: 'SDP-GRANT-LOAD-CREATE',
  domain: 'experience',
  severity: 'warning',
  title: 'Loading role that cannot create every entity',
  why: 'The REST loads API checks privileges record by record: a role with integrationWsRole but READ, or no grant, on an entity is refused (403) on the first record it creates there, reference data included.',
  fix: 'On the grant that carries integrationWsRole, give every entity defaultAccessType: READ_WRITE and createAllowed: true.',
  skill: 'sdp-security',
  productAsk: 'P4',
  check(ws, report) {
    const entities = all(ws, 'Entity').map(({ doc }) => `${doc._package}.${doc._name}`);
    for (const { file, doc } of all(ws, 'DataProductPrivGrant')) {
      if (doc.integrationWsRole !== true) continue;
      const grants = new Map((doc.entityPrivGrants ?? []).map(g => [g.entity, g]));
      const short_ = entities.filter(e => grants.get(e)?.defaultAccessType !== 'READ_WRITE' || grants.get(e)?.createAllowed !== true).map(short);
      if (short_.length) report(file, '$.entityPrivGrants', `Role ${doc.roleName} carries integrationWsRole but cannot create ${short_.join(', ')}: loading them is refused (403).`);
    }
  },
};
