# Recipe: persona applications

**Evidence:** occasional in reviewed models (3 of 13 ship several applications; a required
role on the application is occasional, a hidden application rare). Build-validated in
`examples/apps` (`EnergyPortfolio`, `PortfolioStewardship`).

**When:** audiences need different entry points, for example readers and editors in the
main application and stewards in a console that opens on their tasks. One audience with a
few restricted entries needs one application and gated folders instead (navigation-tree).

**Shape:** one `Application` file per persona.
```yaml
_name: PortfolioStewardship
visibility: VISIBLE                  # HIDDEN: reachable by link, not on the welcome page
requiredRoleName: PortfolioSteward
applicationTitle: Stewardship
defaultAction: EnergyPortfolio.applications.PortfolioStewardship.Root.Tasks.MyTasks
historyBrowsingEnabled: true
historyBrowsingRequiredRole: PortfolioSteward
```
The main application leaves `requiredRoleName` out and keeps `visibility: VISIBLE`.

**Traps:**
- `requiredRoleName` gates the application, not the data: the role still needs a
  `DataProductPrivGrant` (sdp-security) to see any record.
- A workflow `UserTask` opens in the `application` it names. Point steward tasks at an
  application the assignee role can open.
- `DISABLED` removes the application everywhere, links included.
- The build accepts any role name. Check them on the platform (sdp-security ›
  platform-role-check).

**Docs:** …/app-design/build/application, …/objects/Application (`visibility`,
`requiredRoleName`)
