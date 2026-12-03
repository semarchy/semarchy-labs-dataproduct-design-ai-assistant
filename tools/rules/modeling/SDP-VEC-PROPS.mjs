import { all } from '../../bridge/workspace.mjs';
import { vectorAttributes, VECTOR_TYPES } from '../vectors.mjs';

export default {
  id: 'SDP-VEC-PROPS',
  domain: 'modeling',
  severity: 'error',
  title: 'Vector attribute without its required properties',
  why: 'A Vector needs dimensions and vectorDataType, and no length. A build forced with --force emits it without them and reports success; inside a complex type the properties do not exist at all.',
  fix: 'Set dimensions (1 to 65535, or * for a flexible vector) and vectorDataType (FLOAT32, FLOAT64, FLOAT16, INT8 or BINARY); remove length; keep vectors on entities, never in a complex type.',
  skill: 'sdp-entities',
  productAsk: 'P4',
  check(ws, report) {
    for (const { attr, file, index } of vectorAttributes(ws)) {
      const at = `$.attributes[${index}]`, n = attr._name;
      const d = attr.dimensions;
      if (d === undefined) report(file, `${at}.dimensions`, `Vector ${n} has no dimensions.`);
      else if (d !== '*' && !(Number.isInteger(Number(d)) && Number(d) >= 1 && Number(d) <= 65535)) report(file, `${at}.dimensions`, `Vector ${n} has dimensions ${d}: a whole number from 1 to 65535, or *.`);
      if (!attr.vectorDataType) report(file, `${at}.vectorDataType`, `Vector ${n} has no vectorDataType.`);
      else if (!VECTOR_TYPES.includes(attr.vectorDataType)) report(file, `${at}.vectorDataType`, `Vector ${n} has vectorDataType ${attr.vectorDataType}: one of ${VECTOR_TYPES.join(', ')}.`);
      if (attr.length !== undefined) report(file, `${at}.length`, `Vector ${n} has a length: dimensions replaces it.`);
    }
    for (const { file, doc } of all(ws, 'ComplexType')) {
      (doc.attributes ?? []).forEach((a, i) => { if (a.dataType === 'Vector') report(file, `$.attributes[${i}]`, `Complex type ${doc._name} holds the Vector ${a._name}: a complex type cannot carry vector properties. Put it on the entity.`); });
    }
  },
};
