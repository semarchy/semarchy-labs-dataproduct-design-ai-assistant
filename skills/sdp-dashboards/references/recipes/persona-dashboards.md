# Recipe: dashboards per persona

**Evidence:** the three families (data quality, operational, business) and the delivery
modes come from field practice; built in `examples/apps/dashboards`.

**Ask per persona** (from `DESIGN.md` › Personas): what do they decide, how often, and
what number would change their mind? Keep three questions at most.

| Persona | Typical question | Shows as |
|---|---|---|
| Data steward | Which rule rejects the most records? What is incomplete? | navigation tile, detail and drilldown |
| Data manager | Is integration keeping up? How many duplicates wait? | standalone dashboard application |
| Business owner | How is the portfolio split, and where is it growing? | tile pre-filtered by a parameter |
| Record owner | What does this one record look like across sources? | dashboard tab in the record form |
| Executive | Four numbers and one trend | first tab, no detail |

**Steward dashboards** read errors (`se_`/`ae_` tables), completeness and duplicates:
codes are fine, drilldown on. **Business dashboards** use golden data only, labels instead
of codes, no technical columns.

**Each audience gets** at least one trend (LINE or COLUMN over months) and one target
(GAUGE, or a NUMBER against its goal), not only counts and shares.

**Each dashboard gets** a `requiredRole` when only one persona should see it, and the
same role on the tile that opens it.

**DESIGN.md › Dashboards:**
```markdown
| Dashboard | Persona (role) | Question | Shows as |
| GenerationMix | PortfolioPlanner | How much capacity, by technology and zone? | tile |
| DataQuality | PortfolioSteward | Which rule should we fix first? | tile |
| PlantScorecard | PortfolioSteward | What do we know about this plant? | form tab |
```

**Docs:** …/mdm-app/dashboards/design-dashboards
