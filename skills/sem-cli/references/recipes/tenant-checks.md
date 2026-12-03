# Recipe: the tenant checks around a deploy

**Evidence:** commands checked in `sem --help` (`sem` 1.0.2) and run read-only on a SaaS
sandbox, October 2026.

**When:** before choosing a target, before a deploy, after a deploy.

- **Find a free datasource**: list datasources, list data locations, keep the
  datasources no data location uses. Show the list; let the user pick.
- **Check roles before a deploy**: every role the data product names must appear in
  `sem dm admin roles --read-only --json` with the exact same case. A missing role is
  silently inoperative. Create it only with the user's yes, one role at a time.
- **REST clients for enrichers**: an enricher can only call a REST client that exists on
  the tenant, under the exact name the enricher uses. Check with
  `sem dm admin rest-clients --read-only --json`.
- **After a deploy**: `sdp-bridge prove wait --data-location <DL> --since <time>` polls
  `sem dm data-locations get <DL> --read-only --json` until `DL_READY`; a `504` on the
  deploy does not mean it failed (sdp-prove).

**Docs:** reference/cli/platform-cli
