# Recipe: one publisher per feed

**Evidence:** common in reviewed models. Build-validated in `examples/showcase`.

**When:** declaring where records come from.

**Shape:** one `Publisher` per feed, plus `MANUAL` for records created in the application.
Two feeds of the same kind still get two publishers, so stewards can tell them apart in
lineage and survivorship can rank them.

```yaml
_package: AssetRegistry.publishers
_type: Publisher
_name: LEDGER
label: Fixed-asset ledger
active: true
code: LEDGER
```

Rank publishers the same way in the default rule and the ID survivorship rule unless you
have a reason not to; write the reason in `DESIGN.md`.

**Docs:** guides/design/certification/declare-publishers
