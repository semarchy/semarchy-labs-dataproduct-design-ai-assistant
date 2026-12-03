# Recipe: create the platform objects the data product names

**Evidence:** runtime-validated on a SaaS sandbox, 14 Oct 2026: a role and a REST client
written by `prove plan --write` were accepted by `set`, read back, then deleted.

**When:** before the first deploy, and after adding a role, a REST client enricher, an image
library or a dashboard link. The build checks none of these names.

**Shape:**
1. `node <plugin>/tools/sdp-bridge.mjs prove plan --data-product-folder src/<DP> --write`
   lists every role, REST client, image library and dashboard application the data product
   names, marks what the tenant lacks (MISSING), and writes `platform/roles/<Role>.json` and
   `platform/rest-clients/<Client>.json`. It never overwrites a file.
2. REST clients: fill each `<placeholder>` with the user (URL, JSON paths of the outputs).
   Inputs and outputs keep the names the enricher uses; data types are `STRING`, `NUMBER`
   or `BOOLEAN`.
3. Create each missing object, **one at a time, each with the user's yes**:
   `sem dm admin roles set <Role> -i platform/roles/<Role>.json`,
   `sem dm admin rest-clients set <Client> -i platform/rest-clients/<Client>.json`;
   image libraries and dashboard applications: [imports](imports.md).
4. Run `prove plan` again: nothing should be MISSING. Then `prove check`.

**Traps:**
- Never `roles set-all` or `rest-clients set-all`: they replace every object of the tenant.
- Role names are case-sensitive; a role the data product names but the tenant spells
  otherwise is inoperative (SDP-ROLE-UNDECLARED).
- A role grants nothing on its own: users reach it through an assignment or the role
  mapping ([role-assignment](../../../sdp-security/references/recipes/role-assignment.md)).
- A search or match endpoint that answers "no result" with a 404 needs
  `successStatusCodes: "2xx,404"`, or the enricher fails on an ordinary empty answer.
- A REST client takes effect at once: no redeploy.

**Docs:** reference/cli/platform-cli/dm/admin/roles, reference/cli/platform-cli/dm/admin/rest-clients
