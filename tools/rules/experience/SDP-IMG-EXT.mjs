import { walkPath } from '../../bridge/workspace.mjs';

export default {
  id: 'SDP-IMG-EXT',
  domain: 'experience',
  severity: 'error',
  title: 'Image URL without .svg or .png',
  why: 'An images:// URL without an .svg or .png extension shows nothing, silently.',
  fix: 'Name the file with its .svg or .png extension.',
  skill: 'sdp-branding',
  productAsk: 'P4',
  check(ws, report) {
    for (const { file, doc } of ws.objects) {
      walkPath(doc, '$', (where, v) => {
        if (typeof v === 'string' && v.startsWith('images://') && !/\.(svg|png)$/i.test(v)) {
          report(file, where, `Image ${v} has no .svg or .png extension: the platform silently shows nothing.`);
        }
      });
    }
  },
};
