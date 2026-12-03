---
name: sdp-prove
description: Deploy a Semarchy data product to a sandbox data location and prove it works (deployment status, platform roles, checks on loaded data). Use when the user asks to deploy, test on a tenant, or check that enrichers, matching or validations behave at runtime. Always asks for consent first.
metadata:
  domain: operations
  group: process
---

# Deploy and prove

Deploying writes to a platform. Ask before every write, and never on a data location the
user did not name. `<bridge>` below is `node <plugin>/tools/sdp-bridge.mjs`.

## 1. Preconditions

- Build green and lint clean (sdp-design).
- The user is signed in: `sem-design auth login --url <tenant-root>` and
  `sem auth login --url <tenant-root>` (browser sign-in). Never ask for, read or print a
  token, key or password, nor read CLI configuration files.

## 2. Choose the target with the user

`<bridge> prove datasources --data-location <DL>` (read-only), then the user picks: a new
data location on a free datasource, an upgrade of this same data product, or stop on
another data product's. Keep the target they named; never switch to get around a failed
deploy: [choose-target](references/recipes/choose-target.md).

## 3. Check the tenant

- `<bridge> prove plan --data-product-folder src/<DataProduct> --write` lists the roles,
  REST clients, image libraries and dashboard applications the data product names, marks
  the missing ones and scaffolds their payloads. Create each with the user's yes, one at a
  time: [platform-objects](references/recipes/platform-objects.md).
- `<bridge> prove check --data-location <DL> --data-product-folder src/<DataProduct> --json`
  (read-only): roles (SDP-ROLE-UNDECLARED), REST clients (SDP-PROVE-REST-CLIENT), a busy or
  foreign data location (SDP-PROVE-DL-STATUS), image libraries and built-in icons (SDP-PROVE-IMAGE-LIBRARY,
  SDP-PROVE-IMAGE-MISSING),
  and what the signed-in user lacks to deploy and import (SDP-PROVE-CALLER-RIGHTS), to load
  (SDP-PROVE-CALLER-LOADER), to see the personas' screens (SDP-PROVE-DEMO-ROLES).

## 4. Import, then deploy

Each import writes to the tenant: ask first, one at a time.
- Image library (`branding/<Library>/`) and dashboard application (`dashboards/<App>/`,
  **before** the deploy that links to it): [imports](references/recipes/imports.md).
- Note the time (ISO 8601, `2026-10-14T09:30:00Z`), deploy with the command from
  sem-design-cli, then **whatever it printed**:
  `<bridge> prove wait --data-location <DL> --since <that time>`. It exits 1 while the
  deploy runs: run it again. Never redeploy while the status is `DEPLOYING_*` or
  `INSTALL_JOB_RUNNING`.
- A read-only diagnosis (before a deploy, after a failure) can go to the
  `sdp-tenant-inspector` agent when the host has it.
- Refused, or an application error after a green deploy:
  [deploy-diagnosis](references/recipes/deploy-diagnosis.md). Left busy or stuck:
  [stuck-data-location](references/recipes/stuck-data-location.md).

## 5. After the first deploy

- Offer to assign every persona role to the demo user, then sign in again, and open the
  application: [demo-access](references/recipes/demo-access.md).
- The data product must show in the Data Product Catalog:
  [catalog-registration](references/recipes/catalog-registration.md).

## 6. Prove

- Inspect the deployed model and the data through the data product's MCP server when the
  user has connected it (sdp-demo-data › mcp-server).
- Or read loads: `sem dm data-locations loads --data-location-name <DL> --read-only --json`.
- Demo data: generate, load and verify it with sdp-demo-data, only with the user's go-ahead.
- Check what the build cannot: computed attributes that came out empty, records that should
  have merged and did not, records rejected in bulk. Report each with its likely cause.

## 7. Report

Target, what was deployed, what was checked, what failed, what to fix next. List the data
locations this session created and left behind, and offer to delete them (a yes each).
