# Recipe: query patterns over golden data

**Evidence:** names from `dashboards catalog`, each marked proven (SaaS tenant) or
documented; checked by `dashboards check` (`SDP-DASH-SQL-NAME`).

**Names:** golden table `gd_<physical table>`, columns are physical names in lower case,
a reference is `f_<toRolePhysicalName>` on the child, a complex attribute is its two
physical names joined without separator. Source errors: `se_` for matched entities,
`ae_` for basic ones, column `b_constraintname`. `b_masterscount` counts sources.
Each entity kind has its own tables and `b_` columns (catalog): a basic entity has no
publisher, so no `sd_`, `se_` or `md_` table, no `b_pubid`, `b_sourceid`, `b_masterscount`.

**One wide query per subject**, one row per golden record; charts then count or sum:
```sql
select p.plantid as "PlantId",
       coalesce(p.technology, '(not set)') as "Technology",
       coalesce(z.zonename, '(no zone)') as "Grid zone",
       coalesce(p.capacitymw, 0) as "Capacity MW",
       coalesce(to_char(p.commissioningdate, 'YYYY'), '(unknown)') as "Commissioning year"
  from gd_powerplant p
  left join gd_gridzone z on z.zonecode = p.f_gridzone_code
```
- `coalesce` every dimension: a null slice disappears and the percentages lie.
- `left join` parents, so orphans stay visible.
- Lists of values store codes: `case status when 'OP' then 'Operating' … end` for business
  audiences (codes from the catalog).
- Booleans: `case when coalesce(flag, false) then 'Yes' else 'No' end`.
- Rule violations recomputed from a validation: `not coalesce((condition), true)`.
- Count golden records, never masters.

**Attributes:** declare every alias with its five flags (query-attributes).
A name a parameter targets is an identifier (`PlantId`, not `Plant id`). No trailing `;`.

**Docs:** …/mdm-app/dashboards/connect-to-data,
https://docs.semarchy.com/saas/reference/design/data-table-structures/data-tables
