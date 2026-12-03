export default {
  id: 'SDP-IMG-URL-EXTERNAL',
  domain: 'experience',
  severity: 'error',
  title: 'Icon or image loaded from an external URL',
  why: 'An http(s):// icon URL builds and deploys green; the application blocks it as insecure and every view keeps loading. External images in other slots are not verified.',
  fix: 'Use an image library: images://<library>/<file>.svg (the built-in libraries are listed by `sem dm admin image-libraries --include BUILTIN`).',
  skill: 'sdp-branding',
  productAsk: 'P4',
  check(ws, report) {
    for (const { file, doc } of ws.objects) {
      (function visit(o, where) {
        if (Array.isArray(o)) return o.forEach((x, i) => visit(x, `${where}[${i}]`));
        if (!o || typeof o !== 'object') return;
        for (const [k, v] of Object.entries(o)) {
          if (typeof v !== 'string') { visit(v, `${where}.${k}`); continue; }
          if (!/^https?:\/\//i.test(v.trim()) || !/icon|image/i.test(k)) continue;
          const icon = /icon/i.test(k);
          report(file, `${where}.${k}`, icon
            ? `${k} loads ${v}: the application blocks external icons and its views never finish loading.`
            : `${k} loads ${v}: external images are not verified, and external icons are blocked.`,
          icon ? {} : { severity: 'warning' });
        }
      })(doc, '$');
    }
  },
};
