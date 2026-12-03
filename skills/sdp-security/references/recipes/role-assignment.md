# Recipe: give a user a role the data product names

**Evidence:** runtime-validated on a SaaS sandbox, October 2026 (a loader role created,
assigned, then used by the REST loads API); commands checked in `sem … --help`.

**When:** the platform has the role (platform-role-check) and a person must hold it, for
example the one who loads the demo data.

**Shape:** each step writes to the platform: ask the user first, one at a time.
```bash
sem dm admin roles set <Role> -i <Role>.json             # create the role
sem dm admin users assign <user-email> <Role>            # give it to one user
sem dm admin users get <user-email> --read-only --json   # roles now lists it
```
A role payload holds `name`, `description`, `emails` and `grants` (platform privileges,
`DENIED` for a data-only role). Model privileges come from the data product's grants.

**Traps:**
- `emails` on a role is a contact address for its members, not a membership: listing a
  user there gives them nothing.
- Role mapping assigns roles from platform groups; without groups, assign users directly.
- The REST API sees a new assignment after a few minutes (refused at 3 minutes, accepted at
  5 on the sandbox); a new sign-in does not speed it up. Until then, loads answer 403
  "access to integration service must be granted".

**Docs:** guides/admin/data-management/configuration/dm-roles,
reference/api/dm/admin/assign-user-roles, reference/cli/platform-cli
