# Recipe: read the loaded data through the data product's MCP server

**Evidence:** runtime-validated on a SaaS sandbox, October 2026 (initialize, tools/list and
count calls; results equal to the REST query API).

**When:** checking a load, or letting an assistant answer questions on the loaded data.

**Shape:**
- Endpoint: `https://<tenant-root>/mcp/<DataLocation>/mcp`, the data location name exactly
  as created (case included). On the sandbox, the documented
  `…/mcp/datalocs/<slug>/mcp` pattern and the lower-case name both answered 404: try the
  documented one first, then this one.
- Sign-in: OAuth in the browser from an IDE client; a script can send the user's session
  token as `Authorization: Bearer` (sign-in-and-token).
- Default tools read only: golden and master counts, lists and records, named queries,
  loads (`getLoadList`, `getLoad`), and the data product model.
- The server exists as soon as the data location is ready, with or without a listing in the
  Data Product Catalog.

**Traps:**
- No tool sends records: loading goes through the REST loads API (load-request).
- A count tool takes the entity name, for example `{"entity-name": "Vehicle"}`.

**Docs:** guides/use/mcp, guides/use/mcp/architecture, guides/use/mcp/connect-ide
