---
name: sem-design-cli
description: Run and troubleshoot the Semarchy Design CLI (sem-design) — which commands and flags the installed version accepts, build, deploy, XML migration, sign-in, and the error messages that still exit 0. Use whenever a sem-design command is composed or fails.
metadata:
  domain: core
  group: cli
---

# Semarchy Design CLI

Install and sign-in: https://docs.semarchy.com/saas/guides/design/start/install-design-cli.
Command reference: https://docs.semarchy.com/saas/reference/cli/design-cli.

## Discover the installed surface first

The installed help is the authority on what the parser accepts; the docs are the authority
on behaviour. Before composing a command:

```bash
sem-design --version
sem-design --help
sem-design data-product --help
sem-design data-product build --help
sem-design data-product deploy --help
```

Never mix flags from two versions. When help and docs disagree, state the version and the
difference. Never run a deploy, a login or `--force` just to find out whether a flag exists.

## Command map (2.x)

| Goal | Command |
|---|---|
| Sign in (browser) | `sem-design auth login --url <tenant-root>` |
| Build | `sem-design data-product build --data-product-folder src/<DataProduct>` |
| Build and deploy | `sem-design data-product deploy --data-product-folder src/<DataProduct> --instance-url <tenant-root> --data-source <ds> --data-location <dl>` |
| Migrate an XML model | `sem-design dm model migrate --xml-path <model.xml> --data-product-folder-path <package-root>` |

`dm model build` and `dm data-location deploy` are older aliases; prefer the
`data-product` commands.

## Build

- Pass the folder that directly holds `<DataProduct>.DataProductProfile.seml`.
- Success prints `Build successful` and writes `out/<DataProduct>_DataProduct.json` next to `src/`.
- A failure lists every error with its file and line. Fix the whole batch, then rebuild.
- `--force` builds despite validation errors. It is presence-based (`--force false` still
  forces). Use it only when the user asks and confirms separately.
- Vector attributes: CLI 2.1 needs `--enable-ai-preview` on build and deploy; later
  versions run the vector checks by default and reject that flag. Check `--help`.

## Deploy

- `--instance-url` is the tenant root, without `/dm`.
- Signed in already: omit the client id and secret rather than passing empty values.
- Ask the user for the target and confirm it before running (see sdp-prove).
- Some failures print an error and still exit 0. Treat these as failures:
  `Invalid URL format`, `Failed to refresh token from config`,
  `The "path" argument must be of type string`, `=> FAILED Building your workspace`.
- `504 Gateway Timeout` followed by `=> FAILED Deploying your workspace` means the outcome
  is unknown: the deploy usually ends 30 s to 2 min later. Any other `=> FAILED` line is a
  failure (sdp-prove › deploy-diagnosis).
- After every deploy, whatever it printed, wait for the data location:
  `node <plugin>/tools/sdp-bridge.mjs prove wait --data-location <dl> --since <time before the deploy>`.
  Never redeploy while its status is `DEPLOYING_*` or `INSTALL_JOB_RUNNING`.

## Sign-in

`sem-design auth login` opens a browser. Relay the URL it prints to the user and wait.
Never read, print or copy tokens or configuration files.

## Several versions on one machine

A global install holds one version. If the project needs another one, ask the user which
command to use (for example `npx -p ./semarchy-sem-design-<version>.tgz sem-design`) and
record it in `DESIGN.md` › Structuring decisions.
