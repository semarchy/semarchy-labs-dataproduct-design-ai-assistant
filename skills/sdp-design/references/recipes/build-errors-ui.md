# Recipe: build errors and their fix (UI, application)

**Evidence:** messages from sem-design 2.0.0 builds in this plugin's fixtures and agent runs,
causes read in the Design CLI source. Model and SemQL messages: [build-errors](build-errors.md).

| Message (start) | Fix |
|---|---|
| `Duplicated inner element name: X` | two elements of one file share the `_name` X (often a folder and a global search entry): rename one, keep the labels |
| `Missing property 'A' which is required when 'B' is 'true'` | set A, or set B to false (display cards: `tableAllowed` needs `tableRowLines`, `listAllowed` needs `listItemLines`) |
| `At least one display type must be enabled` | duplicates manager: set `checkoutDisplayGridAllowed`, `…ListAllowed` or `…TableAllowed` to true |
| `Missing property "enableHierarchyView"`, `"displayRootNodeAs"` | a business view always needs `enableHierarchyView`, `useHierarchyOnOpen`, `displayRootNodeAs`, `rootLabel` and `rootPluralLabel`, even a flat one |
| TypeError, no message, on a send-email step | add `customParameters` with one `EmailCustomParameter`; an empty list builds and the deployment refuses it (`SDP-WF-EMAIL-PARAMS`) |
| `must define at least one display card` | `… scaffold <Entity>` writes one ([scaffold](scaffold.md)) |
| `Value must be "AUTO" \| …` | enum values are upper case, whatever a docs page prints |
| `should be an FDN Attribute` | reference fields and columns, SINGLE_RECORD named queries: `FDN_<Role>` |
| `can't access ConfidenceScore` in a sort | built-in matching attributes cannot be sorted on |
| `Invalid borderColor format` | diagram shapes take a quoted hex (`'#004170'`), `rgb()`, `hsl()` or a name, not `css:`/`md:` |
| `Expected referenced value to have type 'RootEntity'` | `<DP>.workflows.<Workflow>.<Root>`; a user task's `entity` stays the entity |

**Not here?** Read the line it points at and the lines below it, then the object's
reference page. Add the message and its fix once solved.
