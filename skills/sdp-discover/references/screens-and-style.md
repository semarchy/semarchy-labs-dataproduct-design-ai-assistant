# Screens, navigation, dashboards and house style: what to propose

Read it before phase 8 of sdp-discover (views and navigation). Each item is a suggestion for
the gate, with the user deciding; the style ones follow the guidelines in force
(`<bridge> guidelines`), which the user may replace with their own `GUIDELINES.md`.

## House style (step 1)
Ask once, with the structuring decisions: "Do you have a `GUIDELINES.md` (your house style
for screens, navigation and dashboards)?" If yes, copy it to the project root, next to
`DESIGN.md`: it replaces the plugin's. A file starting with `Extends: plugin` changes only
the rules it names. If no, the plugin's apply. Record the answer in DESIGN.md ›
Structuring decisions › Guidelines.

## Views (phase 8)
- List the chains of references users walk from the top (site › zone › item) and propose
  each as a drill path in the root business view (sdp-business-views › drill-path).

## Navigation (phase 8)
- An entry takes one `requiredRole`. When two personas need the same entry, propose one
  role they both hold, or no role, before copies per role (sdp-applications ›
  short-drawer).
- Count the drawer entries against the guidelines; group a busy domain in sub-folders.

## Screens (phase 9)
- Per child entity of a main form: embedded collection only where users open, edit or
  create the children; else a Markdown summary (sdp-forms › markdown-summary).

## Dashboards (phase 10)
- For the root entity of the main form, propose one chart or scorecard tab filtered on the
  record (sdp-dashboards › embed-in-app), not only tiles.
- Business charts let users reach their records (sdp-dashboards › drilldown-to-records).

## Brand (phase 11)
- Image slots are flat file names, never a sub-folder path (sdp-branding › brand-intake).
