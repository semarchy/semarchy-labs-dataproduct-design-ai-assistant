# Guidelines

Default house style of the sdp-data-product plugin: how the data products it helps build look
and read. These are preferences, not product constraints (those live in the recipes and the
lint). Status: proposed by this plugin, to be approved by the Semarchy design owner. Each rule
says where it comes from.

**Replace them.** Put a `GUIDELINES.md` at the root of the project (next to `DESIGN.md`):
it replaces this file. Start it with the line `Extends: plugin` to keep these rules and change
only some: a rule with the same id replaces this one, `- **<id>** off` drops it, a new id adds
a rule. A value in backticks after the id (`max=40`) is a parameter: `{max}` in the text, and
the lint rules that check the guideline, read it. `<bridge> guidelines` prints the rules in
force and where they come from.

## Look (groups: look, screens, apps)

- **GL-LOOK-ONE-BRAND** One brand look per data product: one image library and one palette,
  used by every application and dashboard application (app-branding guide).
- **GL-LOOK-WHITE** The application background stays white: label, icon and text colours are
  mid to dark shades that read on white (field practice).
- **GL-LOOK-FLAT-IMAGES** Images are flat, centred, without small text (render rules,
  `brand check`).
- **GL-LOOK-ENTITY-ICON** One icon per entity, reused on its tiles, its display-card avatar
  and its form tabs; every tab shows icon and label (`ICON_LABEL`) (field practice).
- **GL-LOOK-AVATAR-IN-CHIPS** A reference chip shows the avatar of the record it points to
  (`useAvatarInChip`, Reference field and Reference column pages) when that entity has an
  image (field report).

## Navigation (groups: apps)

- **GL-NAV-ORDER** Entry points per persona: quick access first, then domain folders, then
  stewardship and administration; a separate application only for a persona with its own
  entry point (sdp-applications).
- **GL-NAV-DOMAIN-COLOUR** One colour per navigation domain, used by its folder icon and
  label; starter set in sdp-applications › navigation-tree (field practice).
- **GL-NAV-DRAWER-SHORT** `max=12` The drawer lists at most {max} entries, so it never
  scrolls: a domain with many views becomes a folder whose tiles open on a browse page (a
  `FolderAction`; app-actions-folders guide) (field report).
- **GL-NAV-UNIQUE-LABELS** No label appears twice among the entries of one folder or among
  the drawer groups (field report).
- **GL-NAV-SHARED-ENTRIES** An entry several personas need is shown once: give it one role
  they all hold, or no role, rather than one copy per role (an entry takes one
  `requiredRole`; app-folder page) (field report).
- **GL-NAV-DESCRIBED** Every entry has a description in the design language; labels use
  business words (field practice).
- **GL-NAV-BADGES** Count badges only on work lists (sdp-applications › navigation-tree).

## Forms (groups: screens)

- **GL-FORM-SUMMARY-FIRST** Show read-mostly context of child records (current status, last
  check, key counts, a weekly schedule) as a read-only Markdown field built in SemQL;
  an embedded collection only where users open, edit or create those children (field report;
  sdp-forms › markdown-summary).
- **GL-FORM-EMBEDDED-MAX** `max=4` At most {max} embedded collections per form tab (field
  report).
- **GL-FORM-HEADER** The main record form opens on a summary section: image, the key values
  read at a glance, a coloured status (field report).
- **GL-FORM-RECORD-CHART** Show the record's context where the user is: a chart or a
  dashboard tab in the form, filtered on the record (`FormChart`, `FormDashboard`), rather
  than a separate dashboard; propose one for the root entity of the main form (form chart
  and form dashboard pages; field report).
- **GL-FORM-LABEL-ICONS** Label icons only where the meaning is obvious (email, phone,
  address), and only in rows made entirely of icon fields (sdp-forms ›
  label-icons-and-images).

## Views (groups: screens)

- **GL-VIEW-DRILL-PATH** An operational hierarchy found in the references (site > zone >
  item) is a drill path of nested transitions in the root business view, not flat siblings
  (field report; sdp-business-views › drill-path).
- **GL-VIEW-DATED-RELATIONS** A dated relation lists the related record first, then its key
  values, a coloured period column (in force, upcoming, past), start and end dates, sorted in
  force first, with built-in filters per period (field report).

## Data on screen (groups: screens, look)

- **GL-DATA-NULL-BUCKET** A null is a visible bucket (`(not set)`), never a missing slice
  (sdp-dashboards).
- **GL-DATA-UNITS** Numbers carry units in their label; codes become labels for business
  audiences (field practice).

## Dashboards (groups: look)

- **GL-DASH-TAB-SHORT** `words=3` A tab label is a noun phrase of at most {words} words
  ("Overview", "Expiries"); the question it answers goes in a text item of the tab (field
  report).
- **GL-DASH-TITLE-SHORT** `max=40` A chart title is a noun phrase of at most {max}
  characters ("Stores by format"); the business question goes in the chart `documentation`
  (field report).
- **GL-DASH-STRIP** A strip of at most four numbers first, then the chart that explains them,
  then detail; at most about ten items per tab, on the 12-column grid (field practice).
- **GL-DASH-COLOURS** Same colour, same meaning, everywhere: the brand primary for the main
  series, red only for problems (field practice).
- **GL-DASH-DRILLDOWN** A chart on business data lets users reach the records behind it:
  `enableDrilldown: true`, and a query action that opens the record when the query exposes
  its key (YAML-dashboards and connect-to-data pages; sdp-dashboards › drilldown-to-records).

## Documentation (groups: apps)

- **GL-DOC-HOME** The documentation home page is short: an intro, one section per domain,
  the diagrams first, no wide tables (field report; sdp-ai-readiness › app-documentation).
- **GL-DOC-PRODUCT** The data product itself is documented, in the application's
  `documentationConfig.documentation` (app-documentation guide).

## Workspace (groups: process)

- **GL-WS-LAYOUT** Non-model files sit at the project root, one folder each: `branding/`,
  `dashboards/`, `demo-data/`; the tools also find them under `resources/` (field practice).
- **GL-WS-DEMO-CHECKLIST** Before a demo, open the main form of each root entity, create a
  child from an embedded collection, run each workflow end to end, read the dashboards'
  Issues page and check the user profile language (field report).
