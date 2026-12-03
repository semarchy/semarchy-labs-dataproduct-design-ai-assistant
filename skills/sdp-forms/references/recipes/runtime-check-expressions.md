# Recipe: test a form expression on the tenant, and read an app 500

**Evidence:** field report on a SaaS sandbox, October 2026: build, lint and review were
green while form summaries failed in the browser. Not build-validated (no SEML).

**When:** a Markdown or computed field, a `contentHeight` or a visibility condition is
written in SemQL, and a data location with records exists. Reads only.

**Evaluate it:** the data app runs each field expression on its own; the REST query API
evaluates it inside a filter (sdp-demo-data › verify-loaded-data). Sign in with `sem auth login --url …`, get
a token with `sem auth token` (sdp-demo-data › sign-in-and-token), then query one record
of the form's entity with `$f` set to:
```
COALESCE(LENGTH(<expression>), -1) > -2
```
A 200 with the record: the expression runs. A 500: it fails at runtime.
`(<expression>) IS NULL OR 1=1` proves nothing: the database skips the expression.
For a number (a height), narrow it with `(<expression>) >= <n>`. A GET has a size limit.

**An app 500:** the browser shows only `An internal server error occurred` and a
`logref`; `sem logs --message <logref>` returned nothing. Ask the user for the failing
request URL in the browser's network panel (F12): it holds the expression, URL-encoded.
Decode it and evaluate it as above.

**Product ask:** a read-only SemQL evaluation in `sem` or `sem-design`.

**Docs:** reference/api/dm/data/execute-gd-named-query (`$f`), reference/design/semql
