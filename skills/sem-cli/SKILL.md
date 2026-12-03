---
name: sem-cli
description: Use the Semarchy Platform CLI (sem) to inspect and administer a Semarchy Data Platform tenant — sign-in and profiles, data locations, datasources, roles, REST clients, image libraries, jobs and loads. Use for any platform-side check before or after a deploy. Read-only by default.
metadata:
  domain: operations
  group: cli
---

# Semarchy Platform CLI

Install and sign-in: https://docs.semarchy.com/saas/guides/admin/install-platform-cli.

## Safety first

- Add `--read-only` to every inspection. The CLI then refuses any change.
- Add `--json` when you need to parse the output.
- Any write (`set`, `delete`, `create`, `import`, `upgrade`, `set-status`, `purge-*`) needs
  the user's explicit yes, for that exact command and target.
- Never pass a password, key or secret on the command line, never print one, never read
  CLI configuration files.

## Sign-in and profiles

- `sem auth login --url <tenant-root>` (a URL given as an argument is ignored). It prints a
  browser link that works with SSO; without a browser, relay it to the user as is: it
  expires after 10 minutes. Never pipe or filter the login's output: the link is lost.
  `sem-design` uses the same session.
- There is no `sem auth status`: `sem profiles` (the `*` line names the tenant and user),
  then one read such as `sem dm admin status --read-only`. The version is `sem version`.
- A role change reaches the REST API after a few minutes (sdp-security › role-assignment);
  signing in again does not speed it up. A call that then fails on the session: sign in again.
- A login writes into the **active** profile. One profile per tenant: `sem profiles use
  <name>` (creates it), then `sem auth login --url …`.
- Admin commands answering an HTML "500" page while `sem dm probes started` succeeds: first
  suspect the profile (one made for a local server sends `sem dm` calls there, even signed in
  to a tenant): retry in a fresh profile. Still 500: the user lacks a privilege (Application
  Management, Application Design, Dashboard Management); ask a tenant administrator, never
  look for another credential.
- `sem auth logout` ends the session.

## Where things are

| Need | Command |
|---|---|
| Platform status | `sem dm admin status` · `sem dm admin info` |
| Datasources | `sem dm admin datasources` |
| Data locations | `sem dm data-locations` · `sem dm data-locations get <DL>` |
| Deployment history | `sem dm data-locations deployments <DL>` |
| Batches running | `sem dm data-locations integration-batches --data-location-name <DL>` |
| Loads | `sem dm data-locations loads --data-location-name <DL>` |
| Jobs | `sem dm data-locations jobs --data-location-name <DL>` |
| Roles | `sem dm admin roles` (no `list` verb) · `… users get <user>` · `… users assign <user> <role>` (a write) |
| REST clients | `sem dm admin rest-clients` |
| Image libraries | `sem dm admin image-libraries` (yours; `--include BUILTIN` for `mdi`, `default`), `… export <Lib> -o`, write: `… import <Lib> -i <zip>` |
| Errors of a deployment | `sem logs --message <DL> --level ERROR --format LONG --last 1h` |
| Dashboard applications | `sem dm dashboards applications`, `… export <App> -o`, write: `… import <App> -i <zip>` |
| Role mapping | `sem dm admin role-mapping` |

Use `sem <command> --help` for the exact sub-commands and flags of the installed version.

## Recipes

[tenant-checks](references/recipes/tenant-checks.md): a free datasource, roles before a
deploy, REST clients for enrichers, the wait after a deploy.
