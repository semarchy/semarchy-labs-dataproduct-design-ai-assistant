// A key with a space is never a SEML property: it is the tail of a flow-mapping value that a
// comma cut in two ({code: A, description: Top members, served first.} → key "served first.").
function keysWithSpace(o, where, out) {
  if (Array.isArray(o)) o.forEach((x, i) => keysWithSpace(x, `${where}[${i}]`, out));
  else if (o && typeof o === 'object') {
    for (const [k, v] of Object.entries(o)) {
      if (/\s/.test(k)) out.push({ where: `${where}.${k}`, key: k });
      keysWithSpace(v, `${where}.${k}`, out);
    }
  }
}

export default {
  id: 'SDP-YAML-FLOW-COMMA',
  domain: 'core',
  severity: 'error',
  title: 'A comma inside a flow mapping split a value into an unknown key',
  why: 'In `{code: A, description: Top members, served first.}` the comma ends the description and "served first." becomes a key with no value. The YAML parses, plain apply writes the file, and only the full build refuses the unknown property (field report).',
  fix: 'Quote the text that holds the comma (`description: \'Top members, served first.\'`), or write the item as a block mapping.',
  skill: 'sdp-design',
  productAsk: 'P4',
  check(ws, report) {
    for (const { file, doc } of ws.objects) {
      const found = [];
      keysWithSpace(doc, '$', found);
      for (const f of found) report(file, f.where, `"${f.key}" is not a property: a comma in a flow mapping cut the value before it.`);
    }
  },
};
