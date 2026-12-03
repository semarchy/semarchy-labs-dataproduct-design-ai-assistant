// Frontmatter of a skill or agent file, read the way a host reads it: line endings normalised
// (a Windows checkout may turn every \n into \r\n) and the block parsed as YAML. A host that
// cannot parse the block skips the skill silently, so `error` must reach a check, not a default.

import yaml from '../vendor/js-yaml.mjs';

export const normalise = text => text.replace(/^﻿/, '').replace(/\r\n?/g, '\n');

// { raw, body, data, error }: raw is the YAML text, data its parsed value (null on error).
export function splitFrontmatter(text) {
  const t = normalise(text);
  const m = t.match(/^---\n([\s\S]*?)\n---(?:\n|$)([\s\S]*)$/);
  if (!m) return { raw: '', body: t, data: null, error: 'no frontmatter' };
  try {
    const data = yaml.load(m[1]);
    return { raw: m[1], body: m[2], data: data && typeof data === 'object' ? data : null, error: data && typeof data === 'object' ? null : 'frontmatter is not a mapping' };
  } catch (e) {
    return { raw: m[1], body: m[2], data: null, error: String(e.message).split('\n')[0] };
  }
}
