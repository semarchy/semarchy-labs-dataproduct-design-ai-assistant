# Recipe: transliterate before folding

**Evidence:** seen on Nordic and German names in reviewed data. Build-validated in
`examples/certification` (`Clinic` › `NormalizeClinicName`).

**When:** a match key or a search key is built from names that may hold letters such as Æ, Ø,
Å or ß.

**Shape:** spell those letters out first, then remove accents (`SEM_NORMALIZE`), then
upper-case, then turn punctuation into spaces.

```yaml
- attributeName: ClinicNameNorm
  expression: BTRIM(REGEXP_REPLACE(UPPER(SEM_NORMALIZE(
    REGEXP_REPLACE(REGEXP_REPLACE(REGEXP_REPLACE(REGEXP_REPLACE(ClinicName,
      '[Ææ]', 'AE', 'g'), '[Øø]', 'O', 'g'), '[Åå]', 'AA', 'g'), 'ß', 'SS', 'g'))),
    '[[:punct:][:space:]]+', ' ', 'g'))
```

**Traps:**
- Accent removal handles é or ü, but Æ, Ø, Å and ß do not decompose: a later
  `[^A-Z0-9 ]` strip deletes them (SKJÆRBÆK becomes SKJRBK), and two spellings of one name
  stop matching. The build stays green; only the match results show it.
- Add the mappings your sources need (Ä → AE, Ö → OE, Ü → UE for German conventions) in the
  same inner chain, before `SEM_NORMALIZE`.

**Docs:** reference/design/semql (functions)
