# Docs lookup

The documentation at docs.semarchy.com is the reference for every SEML property and SemQL
function. Look it up when you need it; never read pages ahead of time.

- `node <plugin>/tools/sdp-bridge.mjs docs get <page>… [--section <heading>]…` returns live
  pages as short Markdown, several per call. Use it instead of your web fetch tool: it keeps only
  the content and the sections you ask for.
- `… docs search <words>` finds a page by its title.
- An object's properties: `docs get reference/design/objects/<Type> --section <property>`.
- Read a page once per task. A page marked `STALE` comes from the local copy because the site did
  not answer: tell the user it may be outdated.
- Several pages for one question: hand it to the `sdp-docs` agent when your host has one (outside
  Claude Code, give it the helper's path). It answers in a few lines with its sources.
- Not in the docs: say so; do not answer from memory.
