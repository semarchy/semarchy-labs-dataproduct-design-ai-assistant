# AssetRegistry design
Status: Validated

## Structuring decisions
- Name: AssetRegistry
- Label language: English
- Platform: SaaS
- CLI: sem-design 2.0.0

## Personas
| Persona | Role name (exact) | Use cases | CRUD | Views | Tasks |
|---|---|---|---|---|---|
| Asset manager | AssetManager | Maintain assets and sites | CRU | Assets, Sites | Approve changes |
| Data steward | AssetSteward | Review duplicates | RU | Duplicates | Merge, split |
| Requester | AssetRequester | Ask for a new asset | C | Assets | Submit requests |
| Approver | AssetApprover | Approve requests | R | Requests | Approve |
| Viewer | AssetViewer | Look up assets | R | Assets, Sites | — |

## Entities
| Entity | Kind | Key | Main attributes | Publishers |
|---|---|---|---|---|
| Asset | Fuzzy-matched | AssetID | Name, serial number, site | ERP, CMMS |
| Site | Basic | SiteCode | Name, parent site | ERP |

## Demo components
| Component | In or Out | Reason |
|---|---|---|
| Application (navigation, business views) | In | Managers and stewards work in the data app |
| Forms and steppers | In | Requesters create assets |
| Workflows | In | Changes are approved |
| Dashboards | Out | Not asked for this round |
| Branding | Out | Default look is fine |
| AI readiness and named queries | Out | No AI client yet |
| Demo data | Out | Sample data comes later |
| Certification job for loads | In | ERP and CMMS loads |

## Hypotheses
| Id | Suggestion | Status | Decided by |
|---|---|---|---|
| H1 | Assets are fuzzy-matched on serial number and name | Accepted | Data owner |
| H2 | Sites form a hierarchy | Accepted | Data owner |

## Decision log
- 2026-10-01: assets are matched on serial number, then name and site (H1).
- 2026-10-01: sites form a self-hierarchy with a flat companion view (H2).
