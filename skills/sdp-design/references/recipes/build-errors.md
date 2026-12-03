# Recipe: build errors and their fix (model, SemQL)

**Evidence:** messages from sem-design 2.0.0 builds in this plugin's fixtures and agent runs,
causes read in the Design CLI source. `build --json` adds a `fix` when it knows the message.
UI and application messages: [build-errors-ui](build-errors-ui.md).

| Message (start) | Fix |
|---|---|
| `Unknown reference` | take the closest name the fix lists, or create the object first |
| `Property X is not allowed` | wrong name or level: `docs get reference/design/objects/<Type> --section X`; Workflow takes no `description` |
| `Missing property "X"` | add it, in the recipe's shape |
| `primaryKey … not compatible with mode M` | SEQUENCE needs `LongInteger`, UUID needs `UUID`; MANUAL, SEMQL: String, Integer or LongInteger |
| `The name X conflicts with the foreign attribute` | an attribute repeats a reference's role: remove it |
| `must define at least one retention policy` | add a `DataRetentionPolicy` |
| `function X does not exist`, for several at once | no database type: fix the DataProductProfile (`modelConfiguration.type`) |
| `function TRIM does not exist` | `RTRIM(LTRIM(X))` |
| `invalid qualified name: X, … must contains an array` | to-many: `any X have (…)`; in a router, guarded transitions |
| `invalid qualified name: X, can't access X` | not visible where the expression runs |
| `Map keys must be unique` | a YAML key twice in one mapping |
| `Not allowed for default rule with multiple attributes` | skip nulls only on single-attribute rules |
| `… SMALLEST_VALUE … does not support skip nulls` | CUSTOM_RANKING `X ASC NULLS LAST` |
| `must define one id survivorship rule` | a matched entity needs one `IDSurvivorshipRule` |
| `Unknown reference` in a UniqueKey | a reference part is `<DP>.references.<Reference>.<toRoleName>` |
| `multiple model file found in the workspace` | one data product per workspace |

**Not here?** Read the line it points at and the lines below, then the object's
reference page. Add the message and its fix once solved.
