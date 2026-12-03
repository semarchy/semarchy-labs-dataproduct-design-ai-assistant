# Recipe: navigation tree

**Evidence:** common in reviewed models (all use folder sections; 8 of 13 nest folders
three levels deep; task and record-count badges are common). Build-validated in
`examples/apps` (`EnergyPortfolio`).

**When:** any application with more than a handful of entries.

**Shape:** `rootFolder` holds four folders; `navDrawer` shows each as a section
(`FolderNavGroup` with `linkedFolder: <app>.Root.<Folder>`).
```
Root
├─ QuickAccess     GlobalSearchAction, MyTasksAction (badge), dashboard tile
├─ Portfolio       Generation/, Grid/, Parties/   → BrowseBusinessViewAction
├─ Stewardship     Errors/, Worklists/, Matching/ (requiredRole on each level)
└─ Administration  OpenDocumentationAction, BrowseEntitiesFolderAction
```
```yaml
- _type: FolderNavGroup
  _name: QuickAccess
  dividerVisible: false
  labelVisible: false
  linkedFolder: EnergyPortfolio.applications.EnergyPortfolio.Root.QuickAccess
- _type: MyTasksAction        # inside the QuickAccess folder
  _name: MyTasks
  badgeVisible: true
```
Put `nbRecordsBadgeVisible: true` on worklists, where the count means "to do"; leave it
off plain browse entries. Starter `iconColor` per section, one meaning each: quick access
`md:green`, business domains `md:blue`, reference data `md:teal`, errors `md:red`, worklists
`md:amber`, matching review `md:deep-orange`, administration `md:grey`.

**Traps:**
- `requiredRole` on a folder does not apply to its subfolders or actions: repeat it on
  each of them.
- The drawer is structure only: icons, colours and badges belong to folders and actions.
- Colours are `md:<color>`, no space after the colon: an unquoted `md: indigo` is a YAML
  error. The build does not check colour names.
- A section shows its folder's label: hide it (`labelVisible: false`) for quick access.

**Docs:** …/nav-components/nav-drawer, …/nav-components/app-actions-folders (access
control, appearance)
