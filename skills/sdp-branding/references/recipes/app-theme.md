# Recipe: application theme

**Evidence:** colour formats from the `Application` reference page. Built in
`examples/apps` (sem-design 2.0.0); colour values are not checked by the build.

**Shape:**
```yaml
avatarImageUrl: images://EnergyPortfolio/avatar.svg
logoUrl: images://EnergyPortfolio/logo.svg
coverImageUrl: images://EnergyPortfolio/cover.svg
favIcon: images://EnergyPortfolio/favicon.svg
primaryColor: md:indigo          # Material Design only
secondaryColor: md:amber
titleBarDefaultColor: 'css: #1A237E'          # exact brand hex: quote it
titleBarDefaultContrastColor: 'css: #FFFFFF'
```
Tiles: `image: images://EnergyPortfolio/tile-solar.svg` on a folder or action, with
`imageAlign: MIDDLE_CENTER` and `imageMode: FIT`. Keep `images://mdi/<icon>.svg` for
entity and action icons.

**Colours:**
- `primaryColor`, `secondaryColor`, `errorColor`: `md:<color> [<shade>]` only. Pick the
  Material colour nearest to the brand hex.
- Title bar, sidebar and title colours also take `css: <colour>`: use the exact hex there.
- Quote any value with `: ` or `#`; unquoted, `md: indigo` is a YAML error and `#` starts
  a comment.

**The name** goes in `applicationTitle` (and `label`), never in the images.

**Several applications:** one library, one palette pair per application, so users tell
persona applications apart.

**Traps:** an image URL without `.svg`/`.png` shows nothing (`SDP-IMG-EXT`); a file
missing from the library shows a broken image (`SDP-IMG-MISSING`).

**Docs:** …/app-design/build/app-branding, …/objects/Application
