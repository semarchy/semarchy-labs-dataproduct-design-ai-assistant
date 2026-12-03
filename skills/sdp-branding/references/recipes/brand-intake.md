# Recipe: brand intake

**Evidence:** asking for assets before drawing comes from the application branding guide;
the three-direction proposal is how this plugin applies the hypothesis gate (sdp-discover).

**Ask, in one message:**
- Logo: an SVG (preferred) or a PNG, ideally a square mark and a wide version.
- Brand colours as hex codes: one primary, one accent, and the text colour.
- Imagery: a photo or illustration style for the cover, or "none".
- Tone: corporate, technical, friendly. Words to avoid.
- Or: "use a neutral default", which keeps the platform's own images.

Put received files in `branding/<Library>/` (ASCII library name, for example the data
product name). Never fetch assets from a website without the user's go-ahead.

**When nothing comes back, propose three directions**, each grounded in the domain and the
personas, for example for an energy portfolio:

| Direction | Palette | Motif | Feel |
|---|---|---|---|
| Grid | indigo `#1A237E`, amber `#FFB300` | bolt, pylon | technical, calm |
| Renewables | green `#2E7D32`, sky `#0288D1` | sun, turbine | open, optimistic |
| Corporate | blue grey `#37474F`, teal `#00897B` | monogram | sober, neutral |

Each line is an *AI suggestion — pending validation* in `DESIGN.md` › Hypotheses. Wait
for the choice; then draw (generated-kit).

**DESIGN.md › Brand:**
```markdown
## Brand
Source: provided | generated (direction "Grid", accepted <date>)
Library: EnergyPortfolio   Palette: #1A237E / #FFB300 (md:indigo / md:amber)
Slots: avatar.svg, logo.svg, cover.svg, favicon.svg, tile-*.svg
```
Slots are flat file names: images are `images://<library>/<file-name>`, and a sub-folder
path (`flags/fr.svg`) is not imported (`SDP-BRAND-LIBRARY`; a field report re-briefed agents).

**Docs:** …/app-design/build/app-branding
