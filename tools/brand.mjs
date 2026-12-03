// Brand kit checks and packaging for sdp-bridge (`brand check`, `brand pack`).
//
// A brand kit is a folder named after its image library, `branding/<Library>/`, holding the
// application images (avatar, logo, cover, favicon) and any tile or entity images. The
// application refers to them as `images://<Library>/<file>`.
//
// The checks encode what the platform does with an image but no build reports: a gradient or
// any `url()` paint renders black, `&` is decoded on import and corrupts the file, comments
// are stripped, image slots crop to the centre. Sunset: when the product validates images.

import fs from 'node:fs';
import path from 'node:path';
import { zip, unzip } from './zip.mjs';

// Slot geometry: documented sizes, and what the running application shows. Avatar and logo
// may be cropped to a circle; the cover shows about 250x110 of its centre (2.2:1).
export const SLOTS = {
  avatar: { ratio: [1, 1], text: false, use: 'title bar, 48x48, may be cropped to a circle' },
  favicon: { ratio: [1, 1], text: false, use: 'browser tab' },
  logo: { ratio: [1, 1], text: false, use: 'welcome page and global search, may be cropped to a circle' },
  cover: { ratio: [2, 2.6], text: true, safeZone: [0.225, 0.775], use: 'navigation drawer header, about 250x110 visible, crops to the centre' },
};
const REQUIRED = ['avatar', 'logo', 'cover', 'favicon'];
const LIBRARY_NAME = /^[A-Za-z][A-Za-z0-9_-]*$/;

const slotOf = file => {
  const base = path.basename(file).replace(/\.[^.]+$/, '').toLowerCase();
  if (SLOTS[base]) return base;
  if (/^(tile|entity|folder|action)-/.test(base)) return 'small';
  return null;
};

function checkSvg(rel, text, f) {
  const slot = slotOf(rel);
  if (!/<svg[\s>]/.test(text) || !/<\/svg>\s*$/.test(text.trim() + '\n')) {
    f('SDP-SVG-ROOT', 'error', rel, 'not a complete SVG document (one <svg> root, closed at the end).', 'Write a single <svg> element with a viewBox.');
    return;
  }
  const root = text.match(/<svg\b[^>]*>/)[0];
  const vb = root.match(/viewBox\s*=\s*"([^"]+)"/);
  if (!vb) f('SDP-SVG-VIEWBOX', 'error', rel, 'the <svg> root has no viewBox: the image does not scale to its slot.', 'Add viewBox="0 0 <width> <height>".');
  const paint = text.match(/<(linearGradient|radialGradient|pattern|filter|mask|defs)\b|url\(/);
  if (paint) f('SDP-SVG-PAINT', 'error', rel, `uses ${paint[1] ? `<${paint[1]}>` : 'url()'}: gradients and url() paints render black on the platform.`, 'Use flat fills; layer shapes with fill-opacity for depth.');
  if (/&/.test(text)) f('SDP-SVG-AMP', 'error', rel, 'contains "&": entities are decoded on import and corrupt the file.', 'Write "and", or remove the character.');
  if (/<(script|foreignObject)\b|\bon[a-z]+\s*=/.test(text)) f('SDP-SVG-EXTERNAL', 'error', rel, 'contains a script, an event handler or foreign content.', 'Keep shapes and text only.');
  if (/href\s*=\s*"(https?:|\/\/)/.test(text)) f('SDP-SVG-EXTERNAL', 'error', rel, 'links to an external resource, which may not load.', 'Draw the shape inline.');
  if (/<!--/.test(text)) f('SDP-SVG-COMMENT', 'warning', rel, 'has XML comments; the import strips them.', 'Remove the comments.');
  if (!/<(path|rect|circle|ellipse|polygon|polyline|line|text)\b/.test(text)) f('SDP-SVG-BLANK', 'error', rel, 'draws nothing.', 'Draw the motif; never ship a blank image.');
  if (/<text\b/.test(text) && (slot === 'small' || (slot && SLOTS[slot].text === false))) {
    f('SDP-SVG-TEXT', 'warning', rel, `has text in a small or cropped slot (${slot === 'small' ? 'tile or icon' : SLOTS[slot].use}): it becomes unreadable.`, 'Use a shape or a monogram drawn as paths; put words in the label.');
  }
  if (vb && slot && SLOTS[slot]?.safeZone) {
    const w = Number(vb[1].trim().split(/[\s,]+/)[2]);
    const [lo, hi] = SLOTS[slot].safeZone.map(x => x * w);
    for (const m of text.matchAll(/<text\b[^>]*>/g)) {
      const x = Number((m[0].match(/\bx\s*=\s*"([-\d.]+)"/) ?? [])[1] ?? 0);
      const anchor = (m[0].match(/text-anchor\s*=\s*"(\w+)"/) ?? [])[1] ?? 'start';
      const inside = anchor === 'middle' ? x >= lo && x <= hi : anchor === 'end' ? x <= hi && x >= lo : x >= lo && x <= hi;
      if (!inside) f('SDP-SVG-SAFEZONE', 'warning', rel, `${slot} text at x=${x} (${anchor}) falls outside the middle 55% of the width (${Math.round(lo)} to ${Math.round(hi)}), which the slot crops.`, 'Centre the text: text-anchor="middle" and x at the middle of the viewBox.');
    }
  }
  if (/<text\b/.test(text) && !/font-family/.test(text)) f('SDP-SVG-FONT', 'warning', rel, 'has text without font-family: the browser picks a font.', 'Add font-family="Arial, Helvetica, sans-serif" (no web fonts).');
  if (vb && slot && SLOTS[slot]?.ratio) {
    const [, , w, h] = vb[1].trim().split(/[\s,]+/).map(Number);
    const r = w / h;
    const [lo, hi] = SLOTS[slot].ratio;
    if (!(r >= lo * 0.95 && r <= hi * 1.05)) f('SDP-SVG-RATIO', 'warning', rel, `${slot} has ratio ${r.toFixed(2)}; its slot (${SLOTS[slot].use}) expects ${lo === hi ? lo : `${lo} to ${hi}`}.`, 'Resize the viewBox and keep the motif in the centre.');
  }
}

export function brandCheck(folder) {
  const dir = path.resolve(folder);
  const findings = [];
  const f = (ruleId, severity, file, message, fix) => findings.push({ ruleId, severity, file, message, fix });
  if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) throw new Error(`not a folder: ${folder}`);
  const library = path.basename(dir);
  if (!LIBRARY_NAME.test(library)) f('SDP-BRAND-LIBRARY', 'error', folder, `library name "${library}" (the folder name) should be ASCII letters, digits, "-" or "_".`, 'Rename the folder.');
  const files = fs.readdirSync(dir).filter(n => !n.startsWith('.')).sort();
  for (const name of files) {
    const p = path.join(dir, name);
    const rel = path.relative(process.cwd(), p);
    if (fs.statSync(p).isDirectory()) { f('SDP-BRAND-LIBRARY', 'error', rel, 'sub-folders are not imported.', 'Keep every image at the top of the library folder.'); continue; }
    if (!/\.(svg|png)$/i.test(name)) { f('SDP-IMG-FORMAT', 'error', rel, 'only .svg and .png files: an images:// URL without one of these extensions silently shows nothing.', 'Convert to SVG or PNG.'); continue; }
    if (fs.statSync(p).size > 256 * 1024) f('SDP-IMG-SIZE', 'warning', rel, 'is larger than 256 KB; it slows every page that shows it.', 'Simplify the paths or reduce the PNG.');
    if (/\.svg$/i.test(name)) checkSvg(rel, fs.readFileSync(p, 'utf8'), f);
  }
  const present = new Set(files.map(slotOf));
  const missing = REQUIRED.filter(s => !present.has(s));
  if (missing.length) f('SDP-BRAND-SLOTS', 'warning', folder, `no ${missing.join(', ')} image: the application keeps the default for that slot.`, `Add ${missing.map(s => `${s}.svg`).join(', ')}.`);
  return { library, files, findings, ok: !findings.some(x => x.severity === 'error') };
}

// The image library ZIP holds one folder named after the library, without directory entries.
export function brandPack(folder, out) {
  const r = brandCheck(folder);
  if (!r.ok) return { ...r, packed: false };
  const dir = path.resolve(folder);
  const entries = r.files.map(name => ({ name: `${r.library}/${name}`, data: fs.readFileSync(path.join(dir, name)) }));
  const target = path.resolve(out ?? `${dir}.zip`);
  fs.writeFileSync(target, zip(entries));
  return { ...r, packed: true, archive: path.relative(process.cwd(), target), importCommand: `sem dm admin image-libraries import ${r.library} -i ${path.relative(process.cwd(), target)}` };
}

// Compares an image library exported from the platform with the local kit: every local image
// must be there, under the library folder, and every SVG must still be a complete document.
// A smaller SVG is normal: the import strips comments.
export function brandVerify(folder, archive) {
  const local = brandCheck(folder);
  let entries;
  try { entries = unzip(fs.readFileSync(archive)); } catch { throw new Error(`not a ZIP archive: ${archive}`); }
  const findings = [];
  const f = (ruleId, severity, file, message, fix) => findings.push({ ruleId, severity, file, message, fix });
  for (const name of local.files) {
    const entry = entries.get(`${local.library}/${name}`);
    if (!entry) { f('SDP-BRAND-VERIFY', 'error', name, `is not in the exported library ${local.library}: the application shows a broken image.`, 'Import the library again with `brand pack` output.'); continue; }
    if (/\.svg$/i.test(name)) {
      const t = entry.toString('utf8');
      if (!/<svg[\s>]/.test(t) || !/<\/svg>\s*$/.test(t)) f('SDP-BRAND-VERIFY', 'error', name, 'is no longer a complete SVG on the platform.', 'Check it for "&" or other characters the import decodes, then import again.');
    }
  }
  const extra = [...entries.keys()].filter(n => !local.files.some(x => n === `${local.library}/${x}`));
  if (extra.length) f('SDP-BRAND-VERIFY', 'info', archive, `the platform library also holds ${extra.slice(0, 5).join(', ')}${extra.length > 5 ? ', …' : ''}.`, 'Nothing to do unless they are stale.');
  return { library: local.library, files: local.files, findings, ok: !findings.some(x => x.severity === 'error') };
}

// Rule catalogue for `rules` and RULES.md: what each finding above means. The checks stay in
// this file; keep one entry per ruleId emitted here.
const brandRule = (id, severity, title, why, fix, command = 'brand check') =>
  ({ id, domain: 'experience', severity, title, why, fix, skill: 'sdp-branding', productAsk: 'docs', command });
export const RULES = [
  brandRule('SDP-SVG-ROOT', 'error', 'Incomplete SVG document', 'An image that is not one closed <svg> root does not render.', 'Write a single <svg> element with a viewBox.'),
  brandRule('SDP-SVG-VIEWBOX', 'error', 'SVG without viewBox', 'Without a viewBox the image does not scale to its slot.', 'Add viewBox="0 0 <width> <height>".'),
  brandRule('SDP-SVG-PAINT', 'error', 'Gradient or url() paint', 'Gradients and url() paints render black on the platform.', 'Use flat fills; layer shapes with fill-opacity for depth.'),
  brandRule('SDP-SVG-AMP', 'error', 'Ampersand in an SVG', 'Entities are decoded on import, which corrupts the file.', 'Write "and", or remove the character.'),
  brandRule('SDP-SVG-EXTERNAL', 'error', 'Script, handler, foreign content or external link', 'Active content is unsafe and external resources may not load.', 'Keep shapes and text only, drawn inline.'),
  brandRule('SDP-SVG-COMMENT', 'warning', 'XML comments in an SVG', 'The import strips comments.', 'Remove the comments.'),
  brandRule('SDP-SVG-BLANK', 'error', 'SVG that draws nothing', 'A blank image ships an empty slot.', 'Draw the motif.'),
  brandRule('SDP-SVG-TEXT', 'warning', 'Text in a small or cropped slot', 'Words in a tile, an icon or a cropped slot become unreadable.', 'Use a shape or a monogram drawn as paths; put words in the label.'),
  brandRule('SDP-SVG-SAFEZONE', 'warning', 'Cover text outside the safe zone', 'The cover slot crops the sides: text outside the middle 55% is cut.', 'Centre the text: text-anchor="middle" and x at the middle.'),
  brandRule('SDP-SVG-FONT', 'warning', 'Text without font-family', 'The browser picks a font.', 'Add font-family="Arial, Helvetica, sans-serif" (no web fonts).'),
  brandRule('SDP-SVG-RATIO', 'warning', 'Image ratio unlike its slot', 'The slot stretches or crops an image of another shape.', 'Resize the viewBox and keep the motif in the centre.'),
  brandRule('SDP-BRAND-LIBRARY', 'error', 'Library name or layout the import refuses', 'The library name must be ASCII letters, digits, "-" or "_", and sub-folders are not imported.', 'Rename the folder; keep every image at its top level.'),
  brandRule('SDP-BRAND-SLOTS', 'warning', 'Application image slot without an image', 'The application keeps the default image for that slot.', 'Add the missing avatar, logo, cover or favicon.'),
  brandRule('SDP-IMG-FORMAT', 'error', 'Image that is not SVG or PNG', 'An images:// URL without .svg or .png silently shows nothing.', 'Convert to SVG or PNG.'),
  brandRule('SDP-IMG-SIZE', 'warning', 'Image over 256 KB', 'It slows every page that shows it.', 'Simplify the paths or reduce the PNG.'),
  brandRule('SDP-BRAND-VERIFY', 'error', 'Library export differs from the project library', 'An image missing or damaged on the platform shows a broken image.', 'Import the library again from `brand pack` output.', 'brand verify'),
];
