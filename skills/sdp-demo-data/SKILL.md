---
name: sdp-demo-data
description: Generate a synthetic dataset and load it into a sandbox data location through the REST loads API, then check the certified result (golden records, merges, validation errors). Use when the user wants demo data, a test load, or to see matching and survivorship on records. Not for deploying (sdp-prove) or for modeling (sdp-design).
metadata:
  domain: operations
  group: process
---

# Demo data

Loading writes to a platform. Load only with the user's yes, only into the data location
the user named, and only synthetic records. Never type, print or inspect a token, key or
password: a script reads the session token into memory and nothing else sees it.

## 1. Preconditions

- The data product is deployed and its data location is `DL_READY` (sdp-prove).
- One persona's role carries `integrationWsRole`, `READ_WRITE` and `createAllowed` on every
  entity you load, reference data included (sdp-security, `SDP-DESIGN-LOADER`), and the
  user holds that role (sdp-security › role-assignment).
- From the SEML: the publisher codes, per entity its kind and key (`… outline
  --data-product-folder src/<DataProduct>`), and a certification job that certifies every
  entity you load, never one the platform generates (`SDP-JOB-INTEGRATION`, `SDP-LOAD-JOB`).

## 2. Plan the data with the user

Write the scenarios before any record: pairs that must merge (one per match rule, with the
variants of sdp-matching › test-keys-with-variants), near misses that must not, values
survivorship must choose between, and a few records that fail a validation (a stewardship
scenario to show, not a bug; on records without children: load-batching). Get the user's yes on the plan. The storyline records load
first, on their own (storyline-first).

## 3. Generate

One deterministic script, one function per entity, one payload per publisher:
[dataset-generator](references/recipes/dataset-generator.md).

## 4. Sign in and load

1. [sign-in-and-token](references/recipes/sign-in-and-token.md): the user approves the
   `sem auth login` link; the script reads `sem auth token`.
2. [load-request](references/recipes/load-request.md): the format rules; a full body is in
   [load-request-example](references/load-request-example.md). Check every payload offline
   first: `… load check <payload.json> --data-product-folder src/<DataProduct>`.
3. Send the loads in parent order, one at a time, and wait for each:
   [load-lifecycle](references/recipes/load-lifecycle.md). A second pass when parents
   compute values from their children, or a child's match rule goes through its parent.

## 5. Verify

[verify-loaded-data](references/recipes/verify-loaded-data.md): counts per view, the masters
behind each golden, the records in error. Compare with the planned scenarios.

## Another path: the data product's MCP server

A ready data location exposes an MCP server that reads golden and master records, named
queries and loads: use it to check the result. It does not load records; load through the
REST path above. URL and tools: [mcp-server](references/recipes/mcp-server.md).

## Recipes
| Recipe | Use when |
|---|---|
| [dataset-generator](references/recipes/dataset-generator.md) | writing the records |
| [sign-in-and-token](references/recipes/sign-in-and-token.md) | before the first call |
| [load-request](references/recipes/load-request.md) | building each payload |
| [load-lifecycle](references/recipes/load-lifecycle.md) | after each load |
| [load-batching](references/recipes/load-batching.md) | planning the loads and where validation scenarios go |
| [storyline-first](references/recipes/storyline-first.md) | the first load of a demo, after a matching change |
| [verify-loaded-data](references/recipes/verify-loaded-data.md) | after the last load |
| [mcp-server](references/recipes/mcp-server.md) | reading the result through MCP |

## Done when
Every load ended `DONE` or `WARNING`, the counts and merges match the planned scenarios, and
the user has seen the records in error.
