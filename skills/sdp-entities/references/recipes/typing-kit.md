# Recipe: typing kit (complex type, user-defined type, list of values)

**Evidence:** lists of values common (8 of 13 reviewed models), complex types occasional (5),
user-defined types occasional (3), multi-valued attributes rare (1). Build-validated in
`examples/modeling` (`Depot`, `Vehicle`, `Owner`).

**When:** the same structure, format or code list appears on several entities.

**Shape:**
```yaml
# complex_types/PostalAddress.ComplexType.seml: attributes Street, PostalCode, City, CountryCode
displayName:
  _type: ComplexTypeDisplayName
  _name: DisplayName
  separator: ', '
  displayNameAttributes:
  - attribute: FleetCatalog.complex_types.PostalAddress.City
# user_defined_types/VinType.UserDefinedType.seml
dataType: String
length: 17
# attributes on the entity
- {_name: Address, physicalName: ADR, dataType: FleetCatalog.complex_types.PostalAddress}
- {_name: Vin, physicalName: VIN, dataType: FleetCatalog.user_defined_types.VinType}
- {_name: FuelType, dataType: FleetCatalog.list_of_values.FuelType, lovValidationScope: PRE_CONSO}
- {_name: SuppliedFuelTypes, dataType: FleetCatalog.list_of_values.FuelType,
   multiValued: true, valueSeparator: ',', length: 60, lovValidationScope: PRE_CONSO}
```

**Build-checked:** an LOV attribute needs `lovValidationScope`; a multi-valued one also needs
`valueSeparator` and `length`; an LOV code cannot exceed the LOV `length`; the complex attribute's
`physicalName` is a column prefix of at most 3 characters.

**Not checked:**
- The multi-valued `length` must hold the whole list (all codes plus separators); 5 builds green.
- `multiValued` on a plain `String` builds; the docs describe it for lists of values only.
- A comma in a flow-mapping value (`{code: P, description: Top, served first.}`) makes a key
  plain `apply` writes and the build refuses (`SDP-YAML-FLOW-COMMA`): quote the text.

**Docs:** guides/design/modeling/data-types, reference/design/objects/ComplexType,
…/UserDefinedType, …/LOVType
