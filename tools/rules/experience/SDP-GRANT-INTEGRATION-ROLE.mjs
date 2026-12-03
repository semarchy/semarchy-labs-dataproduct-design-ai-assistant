import { all } from '../../bridge/workspace.mjs';

export default {
  id: 'SDP-GRANT-INTEGRATION-ROLE',
  domain: 'experience',
  severity: 'warning',
  title: 'No privilege grant allows integration',
  why: 'Without a grant carrying integrationWsRole, every call to the REST loads API is refused (403). It is a data product privilege: the platform cannot grant it. With no grant at all, the REST API refuses even reads, to platform administrators too (runtime-validated on a SaaS sandbox).',
  fix: 'Set integrationWsRole: true on the grant of the role that loads data; add that grant if the data product has none.',
  skill: 'sdp-security',
  productAsk: 'P4',
  check(ws, report) {
    const grants = all(ws, 'DataProductPrivGrant');
    if (!grants.length) {
      const profile = all(ws, 'DataProductProfile')[0];
      if (profile) report(profile.file, '$', 'The data product has no privilege grant: nobody can read or load its data through the REST API.');
      return;
    }
    if (!grants.some(({ doc }) => doc.integrationWsRole === true)) {
      report(grants[0].file, '$.integrationWsRole', `None of the ${grants.length} privilege grants sets integrationWsRole: loads through the REST API will be refused.`);
    }
  },
};
