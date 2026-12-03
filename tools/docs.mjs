// Docs access for sdp-bridge: `docs get` and `docs search` on docs.semarchy.com only.
//
// Freshness first. The site asks clients to revalidate every request
// (`Cache-Control: max-age=0, must-revalidate`) and its pages carry no ETag, so every
// `get` fetches the live page; a page costs about 100 ms. The last good copy is kept only
// to answer when the site cannot be reached, and is then labelled STALE with its date.
// `llms.txt` carries an ETag, so `search` revalidates it with a conditional request.
//
// Compactness second. A page is reduced to its article, as Markdown: no navigation, no
// scripts, no repeated "Basic tip" boxes. `--section` keeps only the matching headings.
//
// Sunset: when docs.semarchy.com serves Markdown pages (docs ask), `get` becomes a plain
// fetch of the .md page; the section filter and the stale fallback stay.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';

export const DOCS_ORIGIN = 'https://docs.semarchy.com';
let CACHE_DIR = path.join(os.homedir(), '.cache', 'sdp-data-product', 'docs');
export const setCacheDir = dir => { CACHE_DIR = path.resolve(dir); };
const TIMEOUT_MS = 15000;

// ---------------------------------------------------------------- URLs

export function normalizeDocsUrl(input) {
  let s = String(input).trim();
  if (/^https?:\/\//i.test(s)) {
    const u = new URL(s);
    if (u.hostname !== 'docs.semarchy.com') throw new Error(`not a docs.semarchy.com page: ${input}`);
    s = u.pathname;
  }
  // Git Bash (MSYS) rewrites an argument that starts with / into a Windows path under its own
  // install folder: /saas/guides/… arrives as C:/Program Files/Git/saas/guides/… (field report).
  const msys = s.replace(/\\/g, '/').match(/^[A-Za-z]:\/.*?\/((?:saas|self-hosted)\/.*)$/);
  if (msys) s = msys[1];
  s = s.replace(/^\/+/, '').replace(/[#?].*$/, '').replace(/\/+$/, '');
  if (!/^(saas|self-hosted)\//.test(s) && s !== 'llms.txt') s = `saas/${s}`;
  if (!/^[A-Za-z0-9_./-]+$/.test(s)) throw new Error(`unexpected characters in docs path: ${input}`);
  return `${DOCS_ORIGIN}/${s}`;
}

// ---------------------------------------------------------------- stale-copy store

const cacheFile = url => path.join(CACHE_DIR, crypto.createHash('sha1').update(url).digest('hex') + '.json');

function readCopy(url) {
  try { return JSON.parse(fs.readFileSync(cacheFile(url), 'utf8')); } catch { return null; }
}

function writeCopy(url, data) {
  try {
    fs.mkdirSync(CACHE_DIR, { recursive: true });
    fs.writeFileSync(cacheFile(url), JSON.stringify({ url, ...data }));
  } catch { /* a read-only home folder only loses the offline fallback */ }
}

async function fetchText(url, headers = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const r = await fetch(url, { headers: { 'User-Agent': 'sdp-bridge-docs', ...headers }, signal: ctrl.signal });
    return { status: r.status, etag: r.headers.get('etag'), text: r.status === 200 ? await r.text() : '' };
  } finally { clearTimeout(timer); }
}

// ---------------------------------------------------------------- HTML to Markdown

const VOID = new Set(['br', 'hr', 'img', 'input', 'meta', 'link', 'wbr', 'source', 'col', 'path']);
const BLOCK = new Set(['p', 'div', 'ul', 'ol', 'li', 'table', 'pre', 'details', 'summary', 'header', 'section', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'hr', 'blockquote']);
const DROP = new Set(['script', 'style', 'svg', 'button', 'nav', 'noscript', 'template']);
// Minified HTML omits optional end tags: opening one of these closes its open sibling.
const IMPLICIT_CLOSE = {
  li: { closes: ['li'], within: ['ul', 'ol'] },
  td: { closes: ['td', 'th'], within: ['tr', 'table'] },
  th: { closes: ['td', 'th'], within: ['tr', 'table'] },
  tr: { closes: ['tr', 'td', 'th'], within: ['thead', 'tbody', 'tfoot', 'table'] },
  thead: { closes: ['thead', 'tbody', 'tr', 'td', 'th'], within: ['table'] },
  tbody: { closes: ['thead', 'tbody', 'tr', 'td', 'th'], within: ['table'] },
};

function decode(s) {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === '#') return String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
    return { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }[e.toLowerCase()] ?? m;
  }).replace(/​/g, '');
}

function attr(attrs, name) {
  const m = attrs.match(new RegExp(`\\b${name}=(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'));
  return m ? (m[1] ?? m[2] ?? m[3]) : '';
}

// Tolerant parser for minified HTML that omits optional end tags (li, p).
function parse(html) {
  const root = { tag: '#root', attrs: '', children: [] };
  const stack = [root];
  const top = () => stack[stack.length - 1];
  const closeTo = tag => {
    const i = stack.map(n => n.tag).lastIndexOf(tag);
    if (i > 0) stack.length = i;
  };
  const re = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][a-zA-Z0-9]*)((?:"[^"]*"|'[^']*'|[^'">])*)>|([^<]+)/g;
  for (const m of html.matchAll(re)) {
    if (m[4] !== undefined) { top().children.push(m[4]); continue; }
    if (!m[2]) continue;
    const tag = m[2].toLowerCase();
    if (m[1]) { closeTo(tag); continue; }
    if (BLOCK.has(tag) && top().tag === 'p') stack.pop();
    const rule = IMPLICIT_CLOSE[tag];
    if (rule) {
      const tags = stack.map(n => n.tag);
      const stop = Math.max(...rule.within.map(t => tags.lastIndexOf(t)));
      const open = Math.max(...rule.closes.map(t => tags.lastIndexOf(t)));
      if (open > stop && open > 0) stack.length = open;
    }
    const node = { tag, attrs: m[3] || '', children: [] };
    top().children.push(node);
    if (!VOID.has(tag) && !m[3]?.trim().endsWith('/')) stack.push(node);
  }
  return root;
}

function inline(node) {
  if (typeof node === 'string') return decode(node).replace(/\s+/g, ' ');
  const cls = attr(node.attrs, 'class');
  if (DROP.has(node.tag) || /hash-link/.test(cls)) return '';
  const inner = () => node.children.map(inline).join('');
  switch (node.tag) {
    case 'br': return '\n';
    case 'code': return '`' + inner().trim() + '`';
    case 'strong': case 'b': { const t = inner().trim(); return t ? `**${t}**` : ''; }
    case 'em': case 'i': { const t = inner().trim(); return t ? `*${t}*` : ''; }
    case 'a': {
      const t = inner().trim();
      const href = attr(node.attrs, 'href');
      if (!t) return '';
      if (/^\/(saas|self-hosted)\//.test(href)) return `[${t}](${href.split('#')[0]})`;
      return t;
    }
    case 'img': return '';
    default: return inner();
  }
}

const textOf = n => (typeof n === 'string' ? decode(n) : n.tag === 'br' ? '\n' : n.children.map(textOf).join(''));

function block(node, out, depth = 0) {
  if (typeof node === 'string') { const t = inline(node); if (t.trim()) out.push({ inline: t }); return; }
  const cls = attr(node.attrs, 'class');
  if (DROP.has(node.tag) || /theme-doc-toc|breadcrumbs|hash-link|pagination-nav|theme-doc-footer/.test(cls)) return;
  const flush = () => out.push({ br: true });
  const kids = () => node.children.forEach(c => block(c, out, depth));
  switch (node.tag) {
    case 'h1': case 'h2': case 'h3': case 'h4': case 'h5': case 'h6':
      flush(); out.push({ line: '#'.repeat(+node.tag[1]) + ' ' + inline(node).trim(), heading: +node.tag[1] }); flush(); return;
    case 'p': case 'summary': flush(); out.push({ line: node.children.map(inline).join('').trim() }); flush(); return;
    case 'pre': {
      const code = textOf(node).replace(/\n+$/, '');
      flush(); out.push({ line: '```\n' + code + '\n```' }); flush(); return;
    }
    case 'ul': case 'ol': {
      flush();
      let n = 0;
      for (const li of node.children) {
        if (typeof li === 'string' || li.tag !== 'li') continue;
        const marker = node.tag === 'ol' ? `${++n}.` : '-';
        const textParts = [], nested = [];
        for (const c of li.children) (typeof c !== 'string' && ['ul', 'ol', 'pre', 'table', 'details', 'div'].includes(c.tag) ? nested : textParts).push(c);
        out.push({ line: '  '.repeat(depth) + marker + ' ' + textParts.map(inline).join('').trim() });
        for (const c of nested) block(c, out, depth + 1);
      }
      flush(); return;
    }
    case 'table': {
      const rows = [];
      (function walk(n) {
        for (const c of n.children) {
          if (typeof c === 'string') continue;
          if (c.tag === 'tr') rows.push(c.children.filter(x => typeof x !== 'string' && /^t[hd]$/.test(x.tag)).map(x => inline(x).trim().replace(/\|/g, '\\|')));
          else walk(c);
        }
      })(node);
      if (!rows.length) return;
      flush();
      rows.forEach((r, i) => {
        out.push({ line: '| ' + r.join(' | ') + ' |' });
        if (i === 0) out.push({ line: '|' + r.map(() => '---').join('|') + '|' });
      });
      flush(); return;
    }
    case 'details': {
      // The "Basic tip" boxes repeat on every object page: keep their title only.
      const summary = node.children.find(c => typeof c !== 'string' && c.tag === 'summary');
      if (/basic-tips/.test(cls)) { flush(); out.push({ line: `> ${summary ? inline(summary).trim() : 'Tip'} (collapsed)` }); flush(); return; }
      kids(); return;
    }
    case 'hr': return;
    default:
      if (/theme-admonition/.test(cls)) {
        const sub = []; node.children.forEach(c => block(c, sub, 0));
        const lines = render(sub).split('\n').filter(Boolean);
        if (/^(info|note|tip|caution|warning|danger|important)$/i.test(lines[0] ?? '')) {
          const label = lines.shift();
          lines[0] = `**${label[0].toUpperCase()}${label.slice(1).toLowerCase()}:** ${lines[0] ?? ''}`;
        }
        flush(); out.push({ line: lines.map(l => '> ' + l).join('\n') }); flush(); return;
      }
      kids();
  }
}

function render(parts) {
  const lines = [];
  let buf = '';
  const push = () => { if (buf.trim()) lines.push(buf.trim()); buf = ''; };
  for (const p of parts) {
    if (p.inline !== undefined) { buf += p.inline; continue; }
    push();
    if (p.br) { if (lines.length && lines[lines.length - 1] !== '') lines.push(''); continue; }
    lines.push(p.line);
  }
  push();
  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

export function pageToMarkdown(html) {
  const title = decode((html.match(/<title[^>]*>([^<]*)<\/title>/) ?? [])[1] ?? '').replace(/\s*\|\s*Semarchy.*$/i, '').trim();
  const article = (html.match(/<article[\s\S]*?<\/article>/) ?? [])[0];
  if (!article) return { title, markdown: '' };
  const parts = [];
  block(parse(article), parts);
  return { title, markdown: render(parts) };
}

// Keeps each heading whose text contains one of the terms, with its content down to the
// next heading of the same or a higher level.
export function selectSections(markdown, terms) {
  const lines = markdown.split('\n');
  const keep = new Array(lines.length).fill(false);
  const level = l => (l.match(/^(#{1,6}) /) ?? [, ''])[1].length;
  let inFence = false;
  const headings = [];
  lines.forEach((l, i) => { if (l.startsWith('```')) inFence = !inFence; else if (!inFence && level(l)) headings.push(i); });
  const found = [];
  for (const term of terms) {
    const t = term.toLowerCase();
    for (const h of headings) {
      if (!lines[h].toLowerCase().includes(t)) continue;
      found.push(term);
      const lv = level(lines[h]);
      const end = headings.find(j => j > h && level(lines[j]) <= lv) ?? lines.length;
      for (let i = h; i < end; i++) keep[i] = true;
    }
  }
  return { text: lines.filter((_, i) => keep[i]).join('\n').trim(), missing: terms.filter(t => !found.includes(t)) };
}

// ---------------------------------------------------------------- get

async function getPage(input, sections) {
  const url = normalizeDocsUrl(input);
  const previous = readCopy(url);
  let page;
  try {
    const r = await fetchText(url);
    if (r.status !== 200) throw new Error(`HTTP ${r.status}`);
    const { title, markdown } = pageToMarkdown(r.text);
    // The site answers unknown paths with its home page (HTTP 200).
    if (/^Home\b/i.test(title) || !markdown) return { url, status: 'not-found', error: 'no such docs page; try `docs search <words>`' };
    const sha256 = crypto.createHash('sha256').update(markdown).digest('hex');
    const fetchedAt = new Date().toISOString();
    writeCopy(url, { title, markdown, sha256, fetchedAt });
    page = { url, status: 'live', title, fetchedAt, sha256, changedSinceLastCopy: previous ? previous.sha256 !== sha256 : null, markdown };
  } catch (e) {
    const reason = e.name === 'AbortError' ? 'timeout' : e.message;
    if (!previous) return { url, status: 'error', error: `docs unreachable (${reason}) and no earlier copy` };
    page = { url, status: 'stale', title: previous.title, fetchedAt: previous.fetchedAt, sha256: previous.sha256, error: `docs unreachable (${reason}); copy from ${previous.fetchedAt}`, markdown: previous.markdown };
  }
  const full = page.markdown;
  delete page.markdown;
  page.chars = full.length;
  if (sections.length) {
    const s = selectSections(full, sections);
    page.sections = sections;
    page.missingSections = s.missing;
    page.text = s.text || '(no heading matches; headings are listed below)\n' + full.split('\n').filter(l => /^#{1,6} /.test(l)).join('\n');
  } else page.text = full;
  return page;
}

export async function docsGet(inputs, sections) {
  return Promise.all(inputs.map(i => getPage(i, sections).catch(e => ({ url: String(i), status: 'error', error: e.message }))));
}

// ---------------------------------------------------------------- search

const INDEX_URL = `${DOCS_ORIGIN}/llms.txt`;

async function loadIndex() {
  const previous = readCopy(INDEX_URL);
  try {
    const r = await fetchText(INDEX_URL, previous?.etag ? { 'If-None-Match': previous.etag } : {});
    if (r.status === 304 && previous) return { text: previous.text, status: 'live', fetchedAt: new Date().toISOString() };
    if (r.status !== 200) throw new Error(`HTTP ${r.status}`);
    const fetchedAt = new Date().toISOString();
    writeCopy(INDEX_URL, { text: r.text, etag: r.etag, fetchedAt });
    return { text: r.text, status: 'live', fetchedAt };
  } catch (e) {
    if (!previous) throw new Error(`docs index unreachable (${e.message}) and no earlier copy`);
    return { text: previous.text, status: 'stale', fetchedAt: previous.fetchedAt, error: `docs index unreachable (${e.message}); copy from ${previous.fetchedAt}` };
  }
}

export async function docsSearch(words, limit = 8) {
  const index = await loadIndex();
  const terms = words.join(' ').toLowerCase().split(/[^a-z0-9]+/).filter(t => t.length > 1);
  const entries = [...index.text.matchAll(/^- \[([^\]]+)\]\((https:\/\/docs\.semarchy\.com\/[^)]+)\)(?::\s*(.*))?$/gm)]
    .map(m => ({ title: m[1], url: m[2], path: m[2].replace(DOCS_ORIGIN, ''), description: (m[3] ?? '').replace(/\{\/\*.*?\*\/\}/g, '').trim() }));
  const scored = entries.map(e => {
    const title = e.title.toLowerCase(), p = e.path.toLowerCase(), d = e.description.toLowerCase();
    let score = title.replace(/`/g, '') === terms.join(' ') ? 5 : 0;
    for (const t of terms) score += (title.includes(t) ? 3 : 0) + (p.includes(t) ? 2 : 0) + (d.includes(t) ? 1 : 0);
    if (score && /\/design\//.test(p)) score += 1;
    return { ...e, score };
  }).filter(e => e.score > 0).sort((a, b) => b.score - a.score || a.path.length - b.path.length);
  return {
    index: { status: index.status, fetchedAt: index.fetchedAt, ...(index.error ? { error: index.error } : {}) },
    results: scored.slice(0, limit).map(({ score, url, ...e }) => ({ ...e, description: e.description.slice(0, 140) })),
  };
}
