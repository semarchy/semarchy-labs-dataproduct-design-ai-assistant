# Semarchy Labs: Data Product Design AI Assistant

> ⚠️ **Semarchy Labs: experimental.** This plugin is not a Semarchy product and is not covered
> by Semarchy Support. Use it in sandbox environments only, and review everything it generates
> before any deployment.

An AI agent plugin (`sdp-data-product`, version 0.8.0) that helps you design, check and
deploy **Semarchy Data Platform data products** with the command-line tools Semarchy ships.
The product does the work; the agent drives it.

## Semarchy Labs status

This repository is a Semarchy Labs project. Please keep these points in mind:

- **Experimental.** Skills and checks may change or be removed at any time, without notice.
- **No support, no fix commitment.** Not covered by Semarchy Support, SLAs or maintenance
  agreements. Semarchy may fix issues at its discretion, with no commitment on scope or timing.
- **May break with new releases.** A new Semarchy Data Platform or DXP release may break some
  skills. Compatibility is not guaranteed.
- **Sandboxes only.** Use it in sandbox or test environments, with test or synthetic data. Not
  against production environments.
- **You stay responsible.** AI agents can produce incorrect output. Review and test every
  generated model, rule, query and application before any deployment.
- **Your agent, your provider.** The plugin runs inside your own coding agent. What it sends to
  its model provider depends on that agent and its settings.
- **Issues are not support requests.** Feedback through GitHub issues is welcome and read on a
  best-effort basis. Issues don't open support tickets or create product commitments.
- **No external contributions yet.** Pull requests are not accepted at this stage.

## Prerequisites

- Node.js 20 or later (https://nodejs.org).
- The Semarchy Design CLI, `sem-design`:
  https://docs.semarchy.com/saas/guides/design/start/install-design-cli
- The Semarchy Platform CLI, `sem`, to deploy and inspect a tenant:
  https://docs.semarchy.com/saas/guides/admin/install-platform-cli
- An AI coding agent: Claude Code, GitHub Copilot CLI, Codex or VS Code.

Check them all at once from your clone: `node tools/sdp-bridge.mjs doctor`. It changes nothing.

## Install

Clone the repository and keep the clone whole: the skills find their helper (`tools/`)
relative to their own folder. Update it with `git pull`.

```bash
git clone https://github.com/semarchy/semarchy-labs-dataproduct-design-ai-assistant.git
```

| Host | Install |
|---|---|
| Claude Code | Clone into your skills folder: `git clone https://github.com/semarchy/semarchy-labs-dataproduct-design-ai-assistant.git ~/.claude/skills/sdp-data-product`. Claude Code loads it as a plugin, with its skills, agents and hooks (`claude plugin list` shows it). For one session only: `claude --plugin-dir <path of your clone>`. |
| GitHub Copilot CLI | `copilot plugin install semarchy/semarchy-labs-dataproduct-design-ai-assistant`, or for one session `copilot --plugin-dir <path of your clone>`. Copilot has deprecated installs that do not come from a marketplace and plans to drop them: when it does, this plugin will no longer install in Copilot CLI. Copilot asks before a command touches a folder outside your project: approve the plugin folder, or pass `--add-dir <path of your clone>`. |
| Codex | Not covered yet. |
| VS Code | Not covered yet. |

## Try it on the showcase

`examples/showcase` holds a synthetic data product, `AssetRegistry`: sites in a hierarchy,
assets matched from two sources, an approval workflow.

```bash
cd examples/showcase
node ../../tools/sdp-bridge.mjs build --data-product-folder src/AssetRegistry
node ../../tools/sdp-bridge.mjs lint  --data-product-folder src/AssetRegistry
```

Then open your agent in that folder and ask, for example: "Explain how assets are matched and
which source wins for each attribute."

To start your own data product, open your agent in an empty folder and describe the need. The
agent writes a `DESIGN.md` with you first (`sdp-discover`), then the SEML (`sdp-design`). It asks
before any deploy, import or load, and deploys only to a sandbox data location you name.

## Known limitations

- Hooks run in Claude Code; GitHub Copilot CLI does not run them, and the same rules stay in
  the skills.
- Covered hosts: Claude Code and GitHub Copilot CLI. Codex and VS Code are not covered yet.
- Tested in a full agent session with Claude Code. With GitHub Copilot CLI, only the install
  and the loading of the plugin are checked.
- Vector features need `sem-design` 2.1 or later.
- Tested with `sem-design` 2.0.0 and 2.1.0.

## Feedback

Open an issue on this repository: what the plugin got wrong, what you expected, and the
versions you used. Never paste tenant URLs, tokens, user names or business data. Problems with
Semarchy products themselves go through your usual Semarchy support.

## License

Apache-2.0, see [LICENSE](LICENSE) and [NOTICE](NOTICE). The Semarchy CLIs are separate
products under their own license agreements; they are not included.
