import { vectorAttributes } from '../vectors.mjs';

// Per-database limits the CLI only warns about, and a CLI build prints no warnings at all.
const CAPS = { POSTGRESQL: { FLOAT32: 2000, FLOAT16: 4000 } };

export default {
  id: 'SDP-VEC-DB-LIMIT',
  domain: 'modeling',
  severity: 'error',
  title: 'Vector the target database cannot store',
  why: 'The build accepts any dimensions and format; the database refuses the column at deploy. PostgreSQL stores FLOAT32 vectors up to 2000 dimensions and FLOAT16 up to 4000; FLOAT64 exists on Oracle only. INT8 and BINARY quantize, with platform semantics unconfirmed.',
  fix: 'Lower the dimensions (PARAM_DIMENSIONS, where the provider has it), switch to FLOAT16, or choose a model with fewer dimensions; keep FLOAT32 unless there is a reason.',
  skill: 'sdp-entities',
  productAsk: 'P4',
  check(ws, report) {
    const db = String(ws.profile?.doc?.modelConfiguration?.type ?? '').toUpperCase();
    for (const { attr, file, index } of vectorAttributes(ws)) {
      const at = `$.attributes[${index}]`, n = attr._name, t = attr.vectorDataType, d = Number(attr.dimensions);
      const cap = CAPS[db]?.[t];
      if (cap && d > cap) report(file, `${at}.dimensions`, `Vector ${n}: ${db} stores ${t} vectors up to ${cap} dimensions, not ${d}.`);
      if (t === 'FLOAT64' && db && db !== 'ORACLE') report(file, `${at}.vectorDataType`, `Vector ${n}: FLOAT64 exists on Oracle only, and this data product targets ${db}.`);
      if (t === 'INT8' || t === 'BINARY') report(file, `${at}.vectorDataType`, `Vector ${n} uses ${t}: quantized vectors are not verified on the platform; prefer FLOAT32.`, { severity: 'warning' });
    }
  },
};
