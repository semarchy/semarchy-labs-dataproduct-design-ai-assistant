# Recipe: diagnose a deployment

**Evidence:** runtime-validated on SaaS sandboxes, September and October 2026; flags
checked in `sem --help`.

**When:** a deploy is refused, or the application misbehaves after a green deploy. A
gateway timeout or a data location left busy: stuck-data-location first. Without a browser,
relay the `sem auth login --url <tenant-root>` link as is; it expires after 10 minutes.

**Read the cause:**
```bash
sem logs --message <DL> --level ERROR --format LONG --last 1h
```
The deploy itself may answer a bare 400 or 500 (`Internal Server Error`): the reason is only in the logs.

| Message in the logs | Cause | Fix |
|---|---|---|
| `Failed to map model …` | comes before script errors | fix it first |
| `No value present` | a matched entity attribute with no survivorship rule | SDP-SURV-NO-DEFAULT |
| `Required collection attribute null or empty: EmailAutomation customParameters` | an email step without custom parameters | SDP-WF-EMAIL-PARAMS |
| `DataLocation should be in MAINTENANCE status` | the data location is stuck | stuck-data-location |
| `integration load(s) still running` | an open load | stuck-data-location |

Fix the cause, build, and deploy again to the **same** data location. Never switch
datasource or data location to isolate an error: the new one fails the same way and stays
behind, holding its datasource.

**Find the object:** a long message ends in `... (truncated)`, and the logs rarely name the
object. Move half of the suspect object folders out, build, deploy, read the logs; repeat
on the half that fails.

**Application errors:** a view that keeps loading or a 500 in the data app is not in
`sem logs`: sdp-forms › runtime-check-expressions.

**Traps:** a green build does not prove a deployment nor a screen: lint catches the known
cases (`<bridge> rules`), `prove check` the tenant side (roles, libraries, built-in icons).

**Docs:** reference/cli/platform-cli, guides/design/build-deployment/deploy
