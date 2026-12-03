# Recipe: import the image library and the dashboard application

**Evidence:** runtime-validated on a SaaS sandbox, October 2026; commands checked in
`sem --help`.

**When:** before the deploy, when `branding/<Library>/` or `dashboards/<App>/` exists.
Each import writes to the tenant: ask first, one at a time.

**Image library** (no redeploy needed):
1. `node <plugin>/tools/sdp-bridge.mjs brand pack branding/<Library>`
2. `sem dm admin image-libraries import <Library> -i <Library>.zip`
3. `sem dm admin image-libraries export <Library> -o check.zip`, then
   `… brand verify branding/<Library> --archive check.zip`.

A 500 on import: the ZIP lacks the library folder (re-pack) or `-i` is empty.

**Dashboard application**, **before** the deploy that links to it:
1. `… dashboards pack dashboards/<App> --data-product-folder src/<DataProduct>`
2. `sem dm dashboards applications import <App> -i <App>.zip`

The import overwrites an application of that name and checks nothing: open its Issues
report in the Dashboard Builder with the host's browser tool, or ask the user to.

**Rights:** a library import needs Application Design, a dashboard import Dashboard
Management (SDP-PROVE-CALLER-RIGHTS). Both come from platform roles: never widen a persona
grant to get them.

**Traps:** sdp-branding › generated-kit (the library ZIP), sdp-dashboards › app-files.

**Docs:** reference/cli/platform-cli/dm/admin/image-libraries,
reference/cli/platform-cli/dm/dashboards, guides/admin/data-management/configuration/dm-roles
