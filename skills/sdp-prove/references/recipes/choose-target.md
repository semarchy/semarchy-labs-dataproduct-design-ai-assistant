# Recipe: choose the datasource and the data location

**Evidence:** runtime-validated on a SaaS sandbox, 14 Oct 2026 (43 datasources, 35 data
locations); `prove datasources` reads them with `sem --read-only`.

**When:** before the first deploy, and whenever the user names a data location.

**Shape:**
1. `node <plugin>/tools/sdp-bridge.mjs prove datasources --data-location <DL>`
   (read-only). It lists the datasources free for a new data location, those to ask about
   first, and why the others are taken.
2. Show the user the three cases and let them choose:
   - `<DL>` exists with this data product: the deploy upgrades it in place, data kept.
   - `<DL>` exists with another data product: stop; deploying replaces it.
   - `<DL>` is new: it needs one of the **free** datasources.
3. Keep the tenant, datasource and data location the user named. Never switch to another
   one to get around a failed deploy.

**Free** means no data location points at the datasource and no administrator note reserves
it. **Ask first** means an alias names a project but no data location uses it: often a
deleted data location's tables, or a reservation by name only.

**Traps:**
- A schema that still holds a deleted data location's tables refuses a new one with a bare
  500, and the connection test still passes: if the first deploy fails that way, read
  `sem logs --module DM --level WARN` ("already contains the tables for another Data
  Location") and ask the user for another datasource.
- The warning lives in `alias`, not in `description` ("Datasource via provisioning").
- Deleting a data location (`--drop-schema DROP`, the user's yes) frees its datasource, but
  the catalog may list the data product for a while.

**Docs:** reference/cli/platform-cli/dm/data-locations, guides/admin/data-management/data-locations
