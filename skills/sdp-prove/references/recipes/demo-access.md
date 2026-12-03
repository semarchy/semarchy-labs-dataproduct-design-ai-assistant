# Recipe: give the demo user access after the first deploy

**Evidence:** field runs and a sandbox replay on SaaS, October 2026 (`sem` 1.0.2): an
application that looked empty to the demo user, and a role assignment the REST API saw only
about five minutes later. Commands in sdp-security › role-assignment.

**When:** right after the first green deploy, and whenever `prove check` reports
SDP-PROVE-DEMO-ROLES or SDP-PROVE-CALLER-LOADER.

**Why:** every folder and entry of the application carries a persona `requiredRole`, and the
loads API refuses a user whose roles lack `integrationWsRole` (403).

**Shape:**
1. The demo user is usually the signed-in user, whom `prove check` names; assigning needs a
   user who has signed in to the platform once.
2. Ask once for the whole list of missing roles (a write):
   `sem dm admin users assign <user> <Role> [<Role> …]`.
3. Wait a few minutes before the first load: the REST API sees a new assignment late, and
   signing in again does not speed it up. Then run `prove check` again.
4. Reload the application; a CLI call that then fails on its session needs
   `sem auth login --url <tenant-root>` again, run unpiped so its link shows (sem-cli).
5. Open the application with the host's browser tool when there is one (an empty list or a
   view that keeps loading is a finding), otherwise ask the user what they see.

**Traps:** assign persona roles only. Privileges to deploy or import come from a tenant
administrator (SDP-PROVE-CALLER-RIGHTS); never widen a persona grant for them.

**Docs:** reference/cli/platform-cli/dm/admin/users,
guides/admin/data-management/configuration/dm-roles
