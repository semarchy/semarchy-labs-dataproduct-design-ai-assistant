import fs from 'node:fs';
import path from 'node:path';
import { walkPath, resourceDir } from '../../bridge/workspace.mjs';

export default {
  id: 'SDP-IMG-MISSING',
  domain: 'experience',
  severity: 'error',
  title: 'Image missing from the project image library',
  why: 'When the project imports branding/<library>/, an images://<library>/<file> URL whose file is not there shows a broken image.',
  fix: 'Add the file to branding/<library>/, or fix the name.',
  skill: 'sdp-branding',
  productAsk: 'P4',
  check(ws, report) {
    for (const { file, doc } of ws.objects) {
      walkPath(doc, '$', (where, v) => {
        if (typeof v !== 'string' || !v.startsWith('images://') || !/\.(svg|png)$/i.test(v)) return;
        const [lib, ...rest] = v.slice('images://'.length).split('/');
        const local = path.join(resourceDir(ws.projectRoot, 'branding'), lib);
        if (fs.existsSync(local) && !fs.existsSync(path.join(local, rest.join('/')))) {
          report(file, where, `Image ${v} is not in branding/${lib}/, the library this project imports: the slot shows a broken image.`,
            { fix: `Add branding/${lib}/${rest.join('/')}, or fix the name.` });
        }
      });
    }
  },
};
