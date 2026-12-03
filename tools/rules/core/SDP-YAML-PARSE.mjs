// Reported by the workspace loader (bridge/workspace.mjs) for every command that reads SEML.
export default {
  id: 'SDP-YAML-PARSE',
  domain: 'core',
  severity: 'error',
  title: 'SEML file that is not valid YAML',
  why: 'A file that does not parse is skipped by every other check, so its objects look missing.',
  fix: 'Fix the YAML at the line the message gives (indentation, a quote, a colon in a value).',
  skill: 'sdp-design',
  productAsk: 'P1',
  command: 'every command that reads SEML',
};
