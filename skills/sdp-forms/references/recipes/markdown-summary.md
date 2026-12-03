# Recipe: Markdown summary of child records

**Evidence:** field report on a SaaS sandbox (data app 1.17.0, October 2026), every point
seen in the browser after a green build. Build-validated in `examples/ui`
(`BranchForm` › `OpenLoansSummary`, `BookForm` › `EditionsSummary`).

**When:** users read the children (current status, last check, counts, a weekly
schedule) without opening, editing or creating them; else an embedded collection
(GUIDELINES.md › GL-FORM-SUMMARY-FIRST).

```yaml
- _type: MarkdownField
  _name: OpenLoansSummary
  value: "CASE WHEN BranchCode IS NOT NULL THEN '**Open loans:** ' || COALESCE(lookup string_agg (BorrowerName || ' (due ' || DueDate || ')') separated by ', ' from BranchLoans where LoanStatus = 'OPEN' order by DueDate end, 'none') ELSE '' END"
  useCustomLabel: true
  label: Open loans
  dataType: STRING
  authoringMode: force-browsing
  componentProperties:
    contentHeight: '48'                   # or SEMQL: 50 + 34 * (lookup count … end)
    contentHeightValueInterpreter: LITERAL
```

**Traps:**
- One expression: top-level `||` parts failed with a 500 (`SDP-SEMQL-MARKDOWN-CONCAT`).
- No `LIMIT` in a `string_agg` through a reference (`SDP-SEMQL-STRING-AGG-LIMIT`).
- The app sends the expression in a URL: stay under ~8,000 encoded characters, one
  `string_agg` over the rows, short inline styles (`SDP-SEMQL-MARKDOWN-SIZE`).
- `contentHeight` goes under `componentProperties`, never on the field.
- Test it before a deploy: [runtime-check-expressions](runtime-check-expressions.md).

**Docs:** reference/design/objects/Form/form-fields/markdown, reference/design/semql
