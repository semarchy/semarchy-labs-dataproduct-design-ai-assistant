---
name: sdp-branding
description: Give a Semarchy data product the company's look — logo, avatar, cover, favicon, tile images, theme and title-bar colours, icons. Asks for the brand assets; when none are provided, proposes three directions and draws a flat SVG kit. Use for branding, theme, logo, colours, images or "make it look like our company". Not for navigation (sdp-applications) or dashboards (sdp-dashboards).
metadata:
  domain: experience
  group: look
---

# Branding

## Docs (on demand)
Open a page only for a question this skill and its recipes leave open (sdp-design › Docs).
- https://docs.semarchy.com/saas/guides/design/app-design/build/app-branding
- https://docs.semarchy.com/saas/reference/design/objects/Application (images, colours)
- https://docs.semarchy.com/saas/reference/cli/platform-cli/dm/admin/image-libraries

## Ask the product
- `node <plugin>/tools/sdp-bridge.mjs brand check branding/<Library>` checks every image
  against what the platform renders (rule IDs `SDP-SVG-*`, `SDP-IMG-*`, `SDP-BRAND-*`).
- `brand pack branding/<Library>` builds the image library ZIP (one folder named after
  the library); sdp-prove imports it, after the user agrees.
- Lint (sdp-design) reports an image URL without `.svg`/`.png` (`SDP-IMG-EXT`) and a URL
  to a file missing from `branding/<Library>/` (`SDP-IMG-MISSING`).

## Decide
1. **Ask once, early** (brand-intake): logo, colours as hex codes, imagery, tone, and
   whether a default look is fine. Files go in `branding/<Library>/` next to `src/`.
2. **Nothing provided?** Propose three directions drawn from the domain and the personas
   in `DESIGN.md`, each an AI suggestion: palette, motif, icon family. Wait for a choice.
3. **Draw the kit** (generated-kit) from the chosen direction, or adapt the user's files
   to the slots. Check it, then show it to the user before wiring it.
4. **Wire the theme** (app-theme): images, `primaryColor`/`secondaryColor` as the nearest
   Material colours, exact brand hex on the title bar and sidebar.
5. Record the source (provided or generated), library, palette and slots in
   `DESIGN.md` › Brand. Apply the guidelines in force (`guidelines`) to every screen.

## Recipes
| Recipe | Use when |
|---|---|
| [brand-intake](references/recipes/brand-intake.md) | asking for the brand, or proposing three directions |
| [generated-kit](references/recipes/generated-kit.md) | drawing the SVG images per slot |
| [app-theme](references/recipes/app-theme.md) | setting colours, images and tiles in the application |

## Until the product checks it
- Gradients, `<defs>`, masks, filters and `url()` paints render black: flat fills only (`SDP-SVG-PAINT`).
- `&` in an SVG is decoded on import and corrupts the file. Comments are stripped (`SDP-SVG-AMP`).
- Slots crop to the centre, avatar and logo even to a circle: square, centred motifs, no
  text; a cover title stays in the middle 55% (`SDP-SVG-SAFEZONE`).
- What the platform holds can differ from the local file: after the import, export the
  library and run `brand verify branding/<Library> --archive <export.zip>`.
- A broken image stays in the browser cache after a fix; clear the site data to see it.
- Image library changes need no data product redeploy.
- An `http(s)://` icon deploys green; the application blocks it and views never finish
  loading (`SDP-IMG-URL-EXTERNAL`). Built-in libraries: `sem dm admin image-libraries --include BUILTIN`.

## Done when
`brand check` is clean, lint is clean, the user has seen and accepted the kit, and
`DESIGN.md` › Brand is filled in.
