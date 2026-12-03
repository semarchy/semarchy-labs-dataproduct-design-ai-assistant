# Recipe: duplicate check while authoring

**Evidence:** occasional in reviewed models. Build-validated in `examples/ui` (`AuthorStepper`).

**When:** users create records of a fuzzy-matched entity and should see likely duplicates before
they save.

**Shape:** the matcher reads a normalized key, so the enricher computing it runs in the step and
the key stays on the form, hidden (sdp-forms › dynamic-read-only).
```yaml
# Entity: a minimal matcher (sdp-matching for real rules and thresholds)
matcher:
  _type: SemQLMatcher
  _name: AuthorMatcher
  matchRules:
  - _type: SemQLMatchRule
    _name: SameNormalizedName
    label: Same normalized name
    condition: Record1.AuthorNameNorm = Record2.AuthorNameNorm
    matchScore: 95
    binningExpressions:
    - expression: AuthorNameNorm
  # the seven mergeThreshold* properties: 90, below the rule score
# FormStep
formStepEnrichers:
- enricher: LibraryHub.entities.Author.enrichers.NormalizeAuthorName
  executedOnFormOpen: true
  executedOnDataChange: true
formStepValidations:
- validationType: DETECT_DUPS
  matcher: LibraryHub.entities.Author.Author.AuthorMatcher
  executedOnDataChange: true
stepTransitionValidations:
- onStepExit: WARN
  validationType: DETECT_DUPS
  matcher: LibraryHub.entities.Author.Author.AuthorMatcher
# Stepper
stepperFinishValidations:
- onStepperFinish: WARN
  validationType: DETECT_DUPS        # uses the entity's matcher
```

**Traps:**
- `DETECT_DUPS` needs a matcher: on a basic entity the build fails ("has no matchers"); in form
  step and step transition validations, `matcher` is required.
- The matcher FQN is `<DataProduct>.entities.<Entity>.<Entity>.<MatcherName>`.
- Prefer `WARN`: `BLOCK` also stops a legitimate homonym.
- A fuzzy-matched entity also needs an ID survivorship rule before it builds.

**Docs:** …/display-components/stepper (validations), reference/design/objects/Stepper
