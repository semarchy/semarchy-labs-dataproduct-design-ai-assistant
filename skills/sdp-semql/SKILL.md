---
name: sdp-semql
description: Write, fix or review a SemQL expression in a Semarchy data product — enricher expressions, validation and matcher conditions, business view filters, sort expressions, display card text, stepper filters, named query and search form filters, survivorship ranking. Use whenever a SemQL string is written or a SemQL build error appears.
metadata:
  domain: core
  group: extras
---

# SemQL

SemQL is not SQL. Write the simplest expression that does the job. Reference:
https://docs.semarchy.com/saas/guides/design/start/learn-semql and
https://docs.semarchy.com/saas/reference/design/semql.

## 1. Ground every expression

Use only attributes that exist **at the place the expression will live**.

- In VS Code with the Semarchy extension, call the tools `semql_list_entities` and
  `semql_get_entity_context` (entity, componentType, property, optional navigationPath).
- Elsewhere: `<bridge> semql context <EntityQN> <componentType> --view GD|MD|SD…` lists the
  attributes, references, collections, the view's documented built-ins and the aliases, read
  from the SEML (unverified: say so).

An empty context usually means the component type or property name was wrong
(display cards use `primaryTextExpression`). Retry with the right one before giving up.

## 2. Syntax essentials

```
Name = 'Hello'                                    attribute, single-quoted string
Address.City = 'Paris'                            to-one navigation
any Orders have (Status = 'ACTIVE')               to-many in a condition
lookup count from Orders where Status = 'X' end   aggregate over a to-many
lookup string_agg Name separated by ', ' from Items end
```

- Inside `lookup … end` and `any … have (…)`, names resolve on the collection's target.
  Do not repeat the collection name. Use `ParentRecord.<attr>` for the outer record.
- There is no `true` or `false` literal. Never compare a reference role itself; compare its key
  (`Parent.Code IS NULL`, not `Parent IS NULL`).
- Functions without arguments keep their parentheses: `CURRENT_DATE()`.
- Use `CASE … WHEN … THEN … ELSE … END`, not `DECODE`.
- Follow the database of the data product (`modelConfiguration.type` in the profile). Do
  not use Oracle-only functions on PostgreSQL.
- A list of values attribute stores a **code**, not its label. Never guess a code from the
  wording of the request; read the list of values or ask.

## 3. Entry point types

| Type | Shape |
|---|---|
| CONDITION | boolean: `Status = 'ACTIVE' AND Amount > 0` |
| EXPRESSION | value: `FirstName \|\| ' ' \|\| LastName`. A bare comparison is not a value; wrap it in `CASE`. |
| ORDER_BY | `Expr [ASC\|DESC] [NULLS FIRST\|NULLS LAST], …` |

## 4. Aliases by location

| Location | Aliases |
|---|---|
| Matcher condition | `Record1`, `Record2` |
| Stepper reference filter, many-to-many picker, fuzzy lookup | `Record`, `Referenced` |
| Search form, named query | bind variables such as `:PARAM_NAME` |

## 5. Traps that build green

- **Survivorship ranking with `DESC`**: NULL values rank first, so a record without a value
  wins. Write `X DESC NULLS LAST` or `COALESCE(X, <lowest value>) DESC`.
- **Display text must be text**: a number or a date in `primaryTextExpression` breaks the
  collection at runtime. Use a text attribute, or `SEM_CAST_STRING(X)`.
- **Boolean attributes**: compare through a cast, `SEM_CAST_STRING(Flag) = 'true'`.
- Defensive `COALESCE` or `NVL` are needed only where a rule above asks for them.
- There is no `TRIM` function: write `RTRIM(LTRIM(X))` (the build reports "function TRIM does not exist").
- No `LIMIT` in a `string_agg` lookup through a reference: it built green and failed at runtime
  (`SDP-SEMQL-STRING-AGG-LIMIT`).
- **Folding deletes Æ, Ø, Å and ß**: they do not decompose. Spell them out before
  `SEM_NORMALIZE` (sdp-enrichers › transliterate-before-folding).

## 6. Deliver

Give the expression, one line on why, and the exact property it goes into. Then rebuild
(sdp-design). Name any attribute you could not confirm.
