// Light SemQL scanning for lint rules: quoted strings are skipped, and parentheses, CASE … END
// and LOOKUP … END blocks are nesting levels. Not a parser: enough to find a construct at the
// top level of an expression or inside a lookup.

// The expression as tokens: words, quoted strings, operators and single characters.
export function tokens(expr) {
  const out = [];
  const re = /'(?:[^']|'')*'|"(?:[^"])*"|\|\||[A-Za-z_][\w]*(?:\.[A-Za-z_][\w]*)*|\d+(?:\.\d+)?|\S/g;
  for (const m of String(expr).matchAll(re)) out.push(m[0]);
  return out;
}

const OPENS = new Set(['CASE', 'LOOKUP']);
const isWord = (t, w) => t.toUpperCase() === w;

// Number of `||` outside every parenthesis, CASE and LOOKUP block.
export function topLevelConcats(expr) {
  let depth = 0;
  let n = 0;
  for (const t of tokens(expr)) {
    if (t === '(' || OPENS.has(t.toUpperCase())) depth++;
    else if ((t === ')' || isWord(t, 'END')) && depth > 0) depth--;
    else if (t === '||' && depth === 0) n++;
  }
  return n;
}

// Each LOOKUP block with its type, its own tokens (nested blocks included) and whether it has a
// LIMIT and a dotted path (a reference traversal such as Brand.BrandName) of its own.
export function lookups(expr) {
  const toks = tokens(expr);
  const found = [];
  for (let i = 0; i < toks.length; i++) {
    if (!isWord(toks[i], 'LOOKUP')) continue;
    let depth = 0;
    let j = i;
    for (; j < toks.length; j++) {
      const t = toks[j];
      if (t === '(' || OPENS.has(t.toUpperCase())) depth++;
      else if (t === ')' || isWord(t, 'END')) { depth--; if (depth === 0) break; }
    }
    const body = toks.slice(i + 1, j);
    const type = (body[0] === 'DISTINCT_STRING_AGG' || isWord(body[0] ?? '', 'DISTINCT_STRING_AGG')) ? 'DISTINCT_STRING_AGG' : (body[0] ?? '').toUpperCase();
    const fromAt = body.findIndex(t => isWord(t, 'FROM'));
    // Paths in the aggregated value and in the WHERE clause; the FROM role chain is not one.
    const value = body.slice(1, fromAt < 0 ? body.length : fromAt);
    const whereAt = body.findIndex(t => isWord(t, 'WHERE'));
    const where = whereAt < 0 ? [] : body.slice(whereAt + 1);
    const dotted = t => /^[A-Za-z_]\w*\.[A-Za-z_]\w*/.test(t) && !/^'/.test(t);
    found.push({
      type,
      hasLimit: body.some(t => isWord(t, 'LIMIT')),
      path: [...value, ...where].find(dotted) ?? null,
    });
  }
  return found;
}
