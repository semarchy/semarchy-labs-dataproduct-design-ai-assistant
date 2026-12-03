# Recipe: a data location left busy or stuck

**Evidence:** runtime-validated on SaaS sandboxes, September and October 2026; statuses
from the data locations API reference.

**When:** a deploy answered `504 Gateway Timeout`, a redeploy fails with a bare `500`, or
the data location stays in a status other than `DL_READY`.

**Wait first:** `sdp-bridge prove wait --data-location <DL> --since <time before the deploy>`.
A 504 usually hides a deploy that ends 30 s to 2 min later. Never redeploy while the status
is `DEPLOYING_*` or `INSTALL_JOB_RUNNING`; a schema change can take 15 minutes.

**Three causes of a refused redeploy** (`sem logs` names them):
1. **An open load**, created and never submitted or cancelled: `RUNNING` in
   `sem dm data-locations loads --data-location-name <DL>`, while the data location stays
   `DL_READY`. Cancel it (loads API, action `CANCEL`), then deploy again.
2. **An integration batch still running**: the data location ends in `MAINTENANCE`. Wait
   until `integration-batches` shows none `PENDING`, `RUNNING`, `SCHEDULED` or `SUSPENDED`,
   deploy again, then `sem dm data-locations set-status <DL> DL_READY --force`.
3. **A refused first deploy** leaves `DEPLOYING_ME_AND_JOBS`. `set-status <DL> MAINTENANCE`
   answers 409: there is no such transition. Run `set-status <DL> DL_READY --force`, fix the
   cause, deploy again: the platform walks the states itself.

`INSTALL_JOB_FAILED`: fix the cause, then `sem dm data-locations retry-install-job <DL>`.
Each `set-status`, cancel or retry is a write: the user's yes for that data location.

**Drop only as a last resort:** `sem dm data-locations delete <DL> --drop-schema DROP`, only
after a first deploy that holds nothing, only with the user's yes.

**Clean up:** at the end, list the data locations the session created and abandoned, and
offer to delete them (a write: the user's yes).

**Docs:** reference/api/dm/data-locations/set-data-location-status,
reference/api/dm/data-locations/get-data-location, reference/api/dm/data/manage-load
