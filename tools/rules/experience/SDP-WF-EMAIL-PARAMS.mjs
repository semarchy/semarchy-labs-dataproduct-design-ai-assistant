import { all, walkObj } from '../../bridge/workspace.mjs';

export default {
  id: 'SDP-WF-EMAIL-PARAMS',
  domain: 'experience',
  severity: 'error',
  title: 'Send-email step without a custom parameter',
  why: 'The deployment refuses a send-email step whose customParameters list is empty ("Required collection attribute null or empty: EmailAutomation customParameters"), and sem-design builds that step green. Without the list, sem-design 2.0.0 stops with a TypeError and no message.',
  fix: 'Add one EmailCustomParameter: parameterType SEMQL with an expression (for example WorkflowInstance.InitiatorName), or CURRENT_DATASET_AS_CHIPS with rootEntity set to the workflow\'s root, <DP>.workflows.<Workflow>.<Root>.',
  skill: 'sdp-workflows',
  productAsk: 'The designer schema requires at least one custom parameter (minItems: 1 on customParameters), as the deployment does.',
  check(ws, report) {
    // Send-email steps at any depth: top-level steps and the branches of a parallel block.
    for (const { file, doc } of all(ws, 'Workflow')) {
      walkObj(doc, (k, v) => {
        if (!Array.isArray(v)) return;
        for (const step of v) {
          if (step?._type !== 'SendEmailAutomation') continue;
          const params = step.customParameters;
          if (Array.isArray(params) && params.length > 0) continue;
          const state = Array.isArray(params) ? 'an empty customParameters list' : 'no customParameters';
          report(file, `$..${step._name}.customParameters`, `Send-email step ${step._name} has ${state}: the deployment refuses it ("Required collection attribute null or empty").`);
        }
      });
    }
  },
};
