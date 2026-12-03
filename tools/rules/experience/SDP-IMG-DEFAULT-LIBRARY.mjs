import { walkPath } from '../../bridge/workspace.mjs';

// What the built-in "default" image library serves, measured on a SaaS sandbox (2026-10-14):
// dm-favicon.svg answers 200; dm-logo.svg, dm-cover.svg and dm-avatar.svg answer 404.
const SERVED = new Set(['dm-favicon.svg']);

export default {
  id: 'SDP-IMG-DEFAULT-LIBRARY',
  domain: 'experience',
  severity: 'warning',
  title: 'Image the default library does not serve',
  why: 'images://default/ holds dm-favicon.svg only: an avatar, logo or cover pointing at dm-logo.svg, dm-cover.svg or dm-avatar.svg builds and deploys green, then shows a broken image on every page.',
  fix: "Leave the slot empty (avatarImageUrl: '', logoUrl: '', coverImageUrl: ''), or point it at the project's image library (sdp-branding).",
  skill: 'sdp-branding',
  productAsk: 'P4',
  check(ws, report) {
    for (const { file, doc } of ws.objects) {
      walkPath(doc, '$', (where, v) => {
        if (typeof v !== 'string' || !v.startsWith('images://default/')) return;
        const name = v.slice('images://default/'.length);
        if (!SERVED.has(name)) report(file, where, `${v} is not served by the default library (only dm-favicon.svg is): the slot shows a broken image.`);
      });
    }
  },
};
