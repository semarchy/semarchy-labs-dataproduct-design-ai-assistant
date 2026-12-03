# Security

## Reporting a vulnerability

Do not open a public issue. Contact Semarchy through your usual Semarchy
channel and mention "Semarchy Labs: Data Product Design AI Assistant".

## What the plugin does and does not do

- It never asks for, stores, prints or passes credentials. Authentication always
  goes through the CLIs' own login commands (`sem-design auth login`, `sem auth login`).
- It reads no environment variable.
- It deploys only after the user names the tenant and the data location and
  confirms, and only to a sandbox data location.
- Platform inspections use `sem --read-only`.
- The interim helper (`tools/sdp-bridge.mjs`) reads and writes files only under the
  data product folder you point it at.

## Before you share a log or a snippet

Remove tenant URLs, tokens, user names and any business data.
