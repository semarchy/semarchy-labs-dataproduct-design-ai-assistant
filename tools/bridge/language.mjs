// The design language as data (languages.json): the names a DESIGN.md may give it, the marker
// words lint uses to tell one language from another, the plural rule, and the labels scaffold
// writes. Adding a language = adding one entry to languages.json.

import fs from 'node:fs';
import { readDesign, parseDesign } from './design.mjs';

const LANGS = JSON.parse(fs.readFileSync(new URL('./languages.json', import.meta.url), 'utf8'));
export const LANGUAGES = Object.keys(LANGS);

// "French", "français", "fr" → "fr"; null when no entry knows the name.
export function languageCode(name) {
  const n = String(name ?? '').trim().toLowerCase();
  return Object.entries(LANGS).find(([code, l]) => code === n || l.names.includes(n))?.[0] ?? null;
}

// The label language DESIGN.md declares ("- Label language: French", or a "| Label language | fr |"
// row): { code, declared }, code null when no entry knows it; null without DESIGN.md or the line.
export function designLanguage(projectRoot) {
  const found = projectRoot ? readDesign(projectRoot) : null;
  if (!found) return null;
  const declared = parseDesign(found.text).labelLanguage ?? found.text.match(/label language\s*[:|]\s*([^\n|(<]+)/i)?.[1]?.trim();
  if (!declared) return null;
  const code = (declared.toLowerCase().match(/\p{L}+/gu) ?? []).map(languageCode).find(Boolean) ?? null;
  return { code, declared };
}

// Marker words: a text is attributed to a language only when that language's markers strictly
// dominate. MDM loanwords (data, record, master, golden, steward) and words identical in both
// languages (contact, type, date) are deliberately absent, so short labels stay silent.
// A marker with a space is a phrase ("mass update"), counted once when the text contains it.
const MARKERS = Object.entries(LANGS).filter(([, l]) => l.markers?.length).map(([code, l]) => ({
  code,
  words: new Set(l.markers.filter(m => !m.includes(' '))),
  phrases: l.markers.filter(m => m.includes(' ')),
}));

export function guessLanguage(text) {
  if (text.length < 3 || text === text.toUpperCase()) return null;
  const tokens = text.toLowerCase().match(/\p{L}+/gu) ?? [];
  const words = new Set(tokens.filter(w => w.length >= 3));
  const joined = ` ${tokens.join(' ')} `;
  const scores = MARKERS.map(m => [m.code, [...words].filter(w => m.words.has(w)).length + m.phrases.filter(p => joined.includes(` ${p} `)).length])
    .sort((a, b) => b[1] - a[1]);
  return scores[0][1] > 0 && scores[0][1] > (scores[1]?.[1] ?? 0) ? scores[0][0] : null;
}

// The labels scaffold writes, in a language; any key a language lacks falls back to English.
export function labelsFor(code) {
  const merge = (base, over) => Object.fromEntries(Object.keys(base).map(k =>
    [k, over?.[k] === undefined ? base[k] : base[k] && typeof base[k] === 'object' && !Array.isArray(base[k]) ? merge(base[k], over[k]) : over[k]]));
  return merge(LANGS.en.labels, LANGS[code]?.labels);
}

export const fill = (template, vars) => template.replace(/\{(\w+)\}/g, (m, k) => vars[k] ?? m);

// "Mileage reading" → "mileage reading"; an acronym ("VIN number") keeps its case.
export const lowerFirst = s => (s && !/^\p{Lu}{2}/u.test(s) ? s[0].toLowerCase() + s.slice(1) : s);

// The plural of a label, by the language's rule: the words before the first preposition are
// inflected (all of them, or the last one), "Bill of material" → "Bills of material",
// "Relevé kilométrique" → "Relevés kilométriques". A language without a rule keeps the label.
export function pluralLabel(label, code) {
  const rule = LANGS[code]?.plural;
  if (!label || !rule) return label;
  const words = label.split(' ');
  const stop = words.findIndex((w, i) => i > 0 && rule.prepositions.includes(w.toLowerCase().split(/['’]/)[0]));
  const head = stop === -1 ? words.length : stop;
  const inflect = w => { const r = rule.rules.find(([re]) => new RegExp(re, 'i').test(w)); return r ? w.replace(new RegExp(r[0], 'i'), r[1]) : w; };
  return words.map((w, i) => (i < head && (rule.inflect === 'all' || i === head - 1) ? inflect(w) : w)).join(' ');
}
