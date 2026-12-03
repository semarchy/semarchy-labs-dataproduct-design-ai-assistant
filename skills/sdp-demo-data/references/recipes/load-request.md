# Recipe: a load request the API accepts

**Evidence:** runtime-validated on a SaaS sandbox, October 2026 (each rule learned from a
400, then replayed on all three entity types).

**When:** building each payload. Full body: [load-request-example](../load-request-example.md).
Check each payload offline first: `… load check <payload.json>
--data-product-folder src/<DataProduct>` (rules `SDP-LOAD-*`).

**Shape:** `POST <tenant-root>/dm/api/rest/loads/<DL>` with `action: CREATE_LOAD_AND_SUBMIT`,
`programName`, `loadDescription`, `jobName`, `persistOptions` and `persistRecords` (an
object keyed by entity name).

**Rules:**
1. `jobName`: a certification job whose tasks cover every entity of the payload, never a
   generated `DAJ_`, `DUJ_` or `DDJ_` job (`SDP-LOAD-JOB`).
2. `persistOptions.optionsPerEntity` lists **every** entity of the payload, even as
   `{"enrichers": [], "validations": []}`.
3. `persistOptions.defaultPublisherId` sets the publisher of the load; at the top level it
   is refused (`SDP-LOAD-REQUEST-KEY`). A matched record may carry `PublisherID`, a basic one not.
4. Complex attributes are flat dotted keys: `"Address.City": "Lyon"`.
5. Keys: `SourceID` on a fuzzy-matched entity; the key attribute on an ID-matched or a
   basic one. A reference to a basic or ID-matched parent: `FID_<Role>`; to a fuzzy-matched
   parent: `SourceID_<Role>` and `PublisherID_<Role>`, resolved at certification.
6. Ids (`SourceID…`, `PublisherID…`) are strings, even for a numeric key
   (`SDP-LOAD-ID-STRING`). Numbers, numeric keys and their `FID_` included, are JSON
   numbers; strings fit the attribute length (`SDP-LOAD-VALUE`); lists of values take the code. Timestamps carry a zone,
   `2026-03-01T09:00:00.000Z`; dates stay `2026-03-01`.

Use `missingIdBehavior: GENERATE`, `persistMode: ALWAYS` and `responsePayload: SUMMARY`.

**Traps:** one bad value refuses the whole request; `persistMode: NEVER` is a dry run (nothing is certified).

**Docs:** reference/api/dm/data/create-load, reference/api/dm/data/manage-load
