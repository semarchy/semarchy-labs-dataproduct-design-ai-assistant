// Reported by tenant-check and prove check, which compare the roles the data product names with the tenant's.
export default {
  id: 'SDP-ROLE-UNDECLARED',
  domain: 'operations',
  severity: 'error',
  title: 'Role the data product names but the tenant does not declare',
  why: 'A role name the platform does not declare, or spells with another case, is inoperative: the grant, workflow task or menu it guards applies to nobody. Build and deploy stay green.',
  fix: 'Create the role on the tenant (with consent), or use the exact name it already has.',
  skill: 'sdp-security',
  productAsk: 'P7',
  command: 'tenant-check, prove check',
};
