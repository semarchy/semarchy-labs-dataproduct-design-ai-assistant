# Recipe: a short drawer, entries shared by personas

**Evidence:** `FolderAction` and `requiredRole` from the app-folder page and the
app-actions-folders guide; a field report (eight folders, about forty drawer entries,
entries copied per role). Build-validated in `examples/apps` (`EnergyPortfolio`:
`Portfolio` › `Generation`, `Grid`, `Parties`).

**When:** the drawer would list more entries than GUIDELINES.md › GL-NAV-DRAWER-SHORT, or
two personas need the same entry.

**Shape:** the drawer lists the children of each folder a `FolderNavGroup` links; deeper
items open as tiles on the folder's browse page, never in the drawer. Keep one sub-folder
per domain in the drawer, its views inside:
```
Portfolio (FolderNavGroup)
├─ Generation/   Power plants, Plants in service   → tiles
├─ Grid/         Grid zones
└─ Parties/      Operators
```
**One entry, several personas:** an entry takes one `requiredRole` (a string). Choose,
with the user:
1. one role every persona that needs it holds (a reader role), or no role;
2. one entry per role, only when the personas never share a user; a user with both roles
   sees it twice (`SDP-NAV-DUPLICATE-LABEL`);
3. one demo user per persona.

**Traps:**
- A folder's `requiredRole` does not protect its content (navigation-tree).
- Lint counts the drawer entries against the guidelines (`SDP-NAV-DRAWER-LENGTH`).

**Docs:** reference/design/objects/Application/application-actions/app-folder,
guides/design/app-design/build/app-components/nav-components/app-actions-folders
