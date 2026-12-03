# Recipe: roles checked against the platform

**Evidence:** build-validated in `examples/apps`: the build accepts any role name in
grants, applications and workflows. Only the platform knows which roles exist.

**When:** before every deploy, and whenever a persona is renamed.

**Shape:**
1. List the roles the data product names: `roleName` (grants); `requiredRoleName`,
   `requiredRole`, `historyBrowsingRequiredRole` (applications); `workflowAdminRole`,
   `initiatorRequiredRole`, `assigneeRequiredRole` (workflows).
2. Compare them with the platform, read-only:
   ```bash
   node <plugin>/tools/sdp-bridge.mjs tenant-check --data-product-folder src/<DataProduct> --json
   ```
   It runs `sem dm admin roles --read-only --json` and reports `SDP-ROLE-UNDECLARED`
   per missing or differently cased role. Without the helper, run that `sem` command
   and compare names exactly. `prove check` (sdp-prove) runs the same comparison.
3. A role is missing: show the list to the user. Creating roles and giving them to users
   are platform writes, done only with the user's yes (role-assignment).

**Traps:**
- Role names are case-sensitive. `portfolioSteward` and `PortfolioSteward` are two
  roles; the misspelt one is silently inoperative.
- Sign in first with `sem auth login --url <tenant-url>`; the check reads, it never writes.
- The built-in roles (`semarchyConnect`, `semarchyAdmin`) exist on every tenant; the
  personas' roles exist only once someone creates them.
- A role that exists but has no users mapped still gives nobody access.

**Docs:** …/admin/data-management/configuration/dm-roles, …/objects/DataProductPrivGrant
(`roleName`)
