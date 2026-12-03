# Recipe: sign in and send the session token

**Evidence:** runtime-validated on a SaaS sandbox, October 2026; `sem auth token` checked in
`sem auth --help`.

**When:** before the first call to the REST loads API.

**Why not an API key:** the agent may not ask for, read or print one. The user's own session
works: the loads API checks `integrationWsRole` through the user's roles.

**Shape:**
1. `sem auth login --url <tenant-root>`, unpiped. Without a browser, relay the printed link to
   the user as is; it expires after 10 minutes. The session lasts about two hours and renews
   on use.
2. A script reads the token into memory and sends it as `Authorization: Bearer`:
```js
// load.mjs: the token is never printed, logged or written to a file
import { execFileSync } from 'node:child_process';
const out = execFileSync('sem', ['auth', 'token'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
const isJwt = s => /^[\w-]+\.[\w-]+\.[\w-]+$/.test(s);
const token = isJwt(out) ? out : Object.values(JSON.parse(out)).find(v => typeof v === 'string' && isJwt(v));
const send = (path, body) => fetch(`${TENANT}/dm/api/rest/loads/${DL}${path}`, {
  method: body ? 'POST' : 'GET',
  headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
  body: body && JSON.stringify(body) });
```
Read the token afresh before each run.

**Traps:**
- Handle the output blindly (text or JSON): never print it to check its shape.
- `sem auth token` writes its expiry notice to stderr. Windows PowerShell 5.1 then fails
  under `$ErrorActionPreference = 'Stop'` and decodes responses as Latin-1 (the data is
  stored right): prefer Node, or PowerShell 7.
- A 403 naming the integration service: no role of the user carries `integrationWsRole`
  (SDP-PROVE-CALLER-LOADER), or the role was assigned minutes ago (sdp-security ›
  role-assignment).

**Docs:** guides/admin/install-platform-cli, reference/api/dm/data/create-load
