# Recipe: call a named query over REST

**Evidence:** routes, response shapes and parameter passing runtime-validated on platform 2.0;
the routes match reference/api/dm/data/execute-gd-named-query. The `description` refusals
build-validated on CLI 2.0.0.

**When:** a consumer, a check script or an agent reads a deployed named query.

**Shape:** sign in and send the session token as `Authorization: Bearer` (sdp-demo-data ›
sign-in-and-token: `sem auth token`, never printed).
- Records: `GET <tenant>/dm/api/rest/named-query/<DL>/<NamedQuery>/GD` → `{"records": […]}`.
- Count: `GET <tenant>/dm/api/rest/named-query-count/<DL>/<NamedQuery>/GD` → `{"count": N}`.
- Parameters: query string, under the `QueryParameter` `_name`, never its `bindingName`
  (that is the SemQL token): `?Specialty=CARD`, not `?SPECIALTY=CARD`.
- Paging: `$limit`, `$offset`; extra filter `$f`; order `$orderBy` (same docs page).
- Every route of a data location: `GET <tenant>/dm/api/rest/api-docs?domain=data&data-location=<DL>`,
  an OpenAPI 3.0 descriptor served as YAML (a JSON parser fails) that accepts the Bearer token.

```js
const url = `${TENANT}/dm/api/rest/named-query/${DL}/FindPractitioners/GD?Specialty=CARD&$limit=20`;
const { records } = await (await fetch(url, { headers: { Authorization: `Bearer ${token}` } })).json();
```

**Traps:**
- The entity query route (`…/query/<DL>/<Entity>/GD`) does not serve a named query.
- An optional parameter takes no `defaultValue`: an empty-string default makes `:P IS NULL`
  false and the query returns no row.
- `ObjectProperty` and `QueryParameter` accept no `description` ("Property description is not
  allowed"): describe the `NamedQuery` and its `QueryObject`s.

**Docs:** reference/api/dm/data/execute-gd-named-query,
reference/api/dm/data/get-gd-named-query-count, reference/design/objects/NamedQuery
