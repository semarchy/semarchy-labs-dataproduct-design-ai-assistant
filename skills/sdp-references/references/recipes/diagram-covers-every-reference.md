# Recipe: model diagram covering every reference

**Evidence:** common in reviewed models (7 of 13 have a diagram; 3 of those miss references).
Build-validated in `examples/modeling` (`model_diagrams/FleetCatalog`).

**When:** after any entity or reference change.

**Shape:** one `EntityShape` per entity and one `referenceLinks` item per reference, self-references
included.
```yaml
_package: FleetCatalog.model_diagrams
_type: ModelDiagram
_name: FleetCatalog
label: Fleet Catalog model
entityNameFormat: LABEL
showReferenceRoles: true
showReferenceCardinality: true
entityShapes:
- _type: EntityShape
  _name: Vehicle
  entity: FleetCatalog.entities.Vehicle.Vehicle
  borderColor: '#1565c0'
  fontTitleColor: ''
  height: -1           # -1 = automatic size
  width: -1
  position: {x: 200, y: 0}
referenceLinks:
- bendPoints: []
  reference: FleetCatalog.references.OwnershipHasVehicle
```

**Build-checked:** a link whose entity has no shape fails ("No entity shape displays the reference
fromEntity …"); two shapes for one entity fail ("entity is not unique").

**Traps:**
- A missing `referenceLinks` item or entity shape builds green; the diagram silently drops it.
- A self-reference link needs `bendPoints` (two points beside the shape, e.g.
  `[{x: <shape x + 440>, y: <shape y + 30>}, {x: <same>, y: <shape y + 150>}]`); with `[]` the
  loop collapses onto the shape. Lint: `SDP-DIAGRAM-SELF-LOOP`, `SDP-DIAGRAM-COVERAGE`.
- Shapes grow with attribute count and label length: space columns 480 to 600 px apart.
- One color per role in the model (hubs, registries, satellites) makes the picture readable.

**Docs:** guides/design/modeling/model-diagrams, reference/design/objects/ModelDiagram
