# Recipe: generated brand kit

**Evidence:** slot sizes from the `Application` reference page; crop behaviour seen in
running applications; render rules checked by `brand check`. Kit in
`examples/apps/branding/EnergyPortfolio`.

**Slots** (file name = slot, so the checks know the ratio):

| File | Shows in | viewBox | Text |
|---|---|---|---|
| `avatar.svg` | title bar, 48x48, may be cropped to a circle | `0 0 96 96` | no |
| `favicon.svg` | browser tab | `0 0 48 48` | no |
| `logo.svg` | welcome page, search; may be cropped to a circle | `0 0 128 128` | no |
| `cover.svg` | drawer header; shows about 250x110 of its centre | `0 0 320 128` | centred title only |
| `tile-<name>.svg` | folder and action tiles | `0 0 160 160` | no |

The name goes in `applicationTitle`, not in the images. Cover content stays in the middle 55%
of the width (x 72 to 248); a wide wordmark goes on a square canvas with margins.

**Draw:** flat fills, two to four brand colours, one motif from the domain, centred with
a margin. Depth comes from layered shapes with `fill-opacity`, never gradients.
```xml
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" width="96" height="96">
  <circle cx="48" cy="48" r="48" fill="#1A237E"/>
  <circle cx="48" cy="48" r="34" fill="#283593"/>
  <path d="M53 16 L30 54 H46 L41 80 L66 40 H50 Z" fill="#FFB300"/>
</svg>
```
Text: `font-family="Arial, Helvetica, sans-serif"`, `text-anchor="middle"`; no web fonts.

**Then:** `brand check` until clean, render the images and look at them, show them to the
user, wire them (app-theme). A provided logo goes in as is; draw only the missing slots.
After the import (sdp-prove), export the library and run `brand verify`.

**Traps:** gradients, `<defs>`, masks and `url()` render black; `&` corrupts the file;
an empty SVG shows nothing (`SDP-SVG-BLANK`).

**Docs:** …/objects/Application (avatarImageUrl, logoUrl, coverImageUrl, favIcon)
