# Recipe: change existing objects with patches

**Evidence:** agents rewrote 15 to 18 scaffolded screens in full to change a few labels and
fields; `apply --merge` is covered by the plugin's evals (merge, move, delete, rename, typo
refusal, re-apply, value round trip over a whole fixture, build).

**When:** an object exists (scaffolded or written earlier) and needs a few changes.

**Shape:** a bundle document per object, with only what changes, applied with
`… apply <bundle.yaml> --data-product-folder src/<DataProduct> --merge` (`--check` to build
too; in a parallel wave, at the rendezvous: [orchestration](orchestration.md)).
```yaml
_package: Rentora.entities.Customer.forms
_type: Form
_name: CustomerForm
formTabs:
- _name: Customer               # path: each parent's _name only
  label: Client
  content:
  - _name: Identity
    content:
    - {_name: Notes, _delete: true}
    - {_name: Segment, _after: CustomerName}            # move
    - {_name: Phone, _rename: MobilePhone}              # rename in place
    - {_type: TextField, _name: Region, _before: Email, value: Region, useCustomLabel: false, dataType: STRING}
```
- A mapping merges key by key; `key: null` removes the key.
- A list whose items carry `_name` (tabs, sections, fields, transitions, steps) merges on
  `_name`: a known name is merged; a new one needs its `_type` and goes last unless
  `_before`/`_after` places it; `_rename: <new>` renames it where it is. Any other list (LOV
  values, expressions) is replaced whole.
- A different `_type` replaces the item. A document whose file does not exist is created as is.

**Traps:**
- A mistyped name is refused with the names that exist: nothing is written.
- Applying the same patch again changes nothing; a `_delete` already done is a note.
- A merged file keeps its opening comment block; comments inside the object are lost.
- `_rename` is refused when a sibling has the new name; names that point to the item
  elsewhere are not changed.
