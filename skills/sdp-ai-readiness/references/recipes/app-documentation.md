# Recipe: the application's documentation page

**Evidence:** properties and link forms from the app-documentation guide and the
Application and DataProductPrivGrant pages. Build-validated in `examples/apps`
(`EnergyPortfolio` › `documentationConfig`, `EnergyPortfolio.ModelDiagram`). A field
report found wrong links and a home page too dense to read in the app.

**When:** users need one page that explains the data product: it opens from the user
menu and from an `OpenDocumentationAction` in a folder.

```yaml
documentationConfig:                  # on the Application
  documentation: |
    # Energy Portfolio
    The golden record of every power plant, with its operator and its grid zone.
    - **Plants**: [Power plant](doc://Entity:PowerPlant), its [capacity](doc://Entity:PowerPlant/Attribute:CapacityMW).
    The [model diagram](diagram://EnergyPortfolio) shows how they connect.
  documentationConfigDiagrams:
  - _type: DocumentationConfigDiagram
    _name: Model
    label: Model
    modelDiagram: EnergyPortfolio.model_diagrams.EnergyPortfolio
```
**Links** (case-sensitive `_name`s): `diagram://<ModelDiagram>`, `doc://Entity:<E>`,
`…/Attribute:<A>`, `…/Enricher:<n>`, `…/Validation:SemQL.<n>`, `doc://Lov:<L>`,
`doc://Reference:<R>`. Lint checks each target (`SDP-DOC-LINK`).

**Traps:**
- `DataProductProfile` has no `documentation`: the data product's own text goes here.
- Enricher and validation texts show in the side panel only when the grant sets
  `allowEnrichmentDocumentation` / `allowDataQualityDocumentation` (default `false`).
- Layout: GUIDELINES.md › GL-DOC-HOME.

**Docs:** guides/design/app-design/app-documentation, reference/design/objects/Application
