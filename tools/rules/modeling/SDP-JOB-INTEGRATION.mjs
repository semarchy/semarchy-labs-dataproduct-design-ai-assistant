import { all } from '../../bridge/workspace.mjs';

// Coverage counts all certification jobs together: a job per feed on its own queue is a documented
// pattern (sdp-certification-jobs › jobs-and-queues), so one job covering everything is not required.
// What a REST load needs is a job that certifies each entity it brings; `load check` (SDP-LOAD-JOB)
// then checks that the job named in each payload covers the entities of that payload.
export default {
  id: 'SDP-JOB-INTEGRATION',
  domain: 'modeling',
  severity: 'warning',
  title: 'Entity that no certification job certifies',
  why: 'A REST load names the job that certifies it, and only the entities in that job\'s tasks are certified. The jobs the platform generates are not a load path: a stepper\'s DAJ_ job, a duplicates DUJ_ job and a delete DDJ_ job each certify their own entity. In a field run with no CertificationJob at all, grouped loads sent to a duplicates job were accepted and left the other entities empty.',
  fix: 'Add the entity to a CertificationJob, or write one integration job that certifies every entity in dependency order (sdp-certification-jobs › ordered-full-job).',
  skill: 'sdp-certification-jobs',
  productAsk: 'P4',
  check(ws, report) {
    const entities = all(ws, 'Entity');
    if (!entities.length) return;
    // An entity with a parentEntity shares its base entity's job: compare inheritance roots.
    const byFqn = new Map(entities.map(e => [`${e.doc._package}.${e.doc._name}`, e.doc]));
    const root = fqn => {
      const seen = new Set();
      while (byFqn.get(fqn)?.parentEntity && !seen.has(fqn)) { seen.add(fqn); fqn = byFqn.get(fqn).parentEntity; }
      return fqn;
    };
    const jobs = all(ws, 'CertificationJob');
    const covered = new Set(jobs.flatMap(({ doc }) => (doc.modelTasks ?? []).map(t => root(t.entity))));
    const missing = entities.filter(({ doc }) => !covered.has(root(`${doc._package}.${doc._name}`)));
    if (!missing.length) return;
    const names = missing.map(({ doc }) => doc._name).join(', ');
    if (!jobs.length) {
      const profile = all(ws, 'DataProductProfile')[0]?.file ?? missing[0].file;
      report(profile, '$', `No CertificationJob: REST loads of ${names} have no job that certifies them, only the jobs the platform generates for steppers, duplicates and deletion.`);
      return;
    }
    for (const { file, doc } of missing) {
      report(file, '$', `No CertificationJob certifies ${doc._name}: a REST load of its records has no proper job.`);
    }
  },
};
