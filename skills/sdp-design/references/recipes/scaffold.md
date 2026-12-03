# Recipe: scaffold the screens, then adapt them

**Evidence:** writing every screen by hand was the main cost of agent runs (most output tokens).
Build-validated: every entity of the five fixtures scaffolds, builds and lints clean.

**When:** entities and references build; their screens do not exist yet.

**Shape:** `… scaffold <Entity>… --data-product-folder src/<DataProduct> --apply --check` writes, per
entity, `<E>DisplayCard`, `<E>CollectionView`, `<E>Form`, stepper `Author<Es>`, `<E>ActionSet`,
`<E>BusinessView`, `<E>SearchForm`, and `ManageDuplicatesOn<E>` for a fuzzy-matched entity; the
business view gets one tab per child reference (`<Role>Tab`). Refined by default: form sections
(sdp-forms), six visible columns (sdp-collections), sorted views (sdp-business-views), one step
per section (sdp-steppers), every label in the design language.

- Language: `--lang <language>`, else DESIGN.md "Label language:", else English with a note.
- `--application`: an application over these entities (sdp-applications).
- `--plain`: the Design extension's "Create application components" shapes.
- Existing objects are kept and reused: scaffolding again creates only what is missing.
- Without `--apply` it prints the bundle; `--out <file>` saves it to edit, then `apply` it.
- `--no-children`: no child tabs. Put the entity names before the options.

**Then adapt, with the concern skill.** Write only the changes, as patches in one bundle applied
with `apply --merge --check` ([patches](patches.md)); never rewrite a generated object in full,
and do not rename it.

**Traps:**
- `--plain` keeps the platform's action labels (`useCustomLabel: false`): they follow the
  viewer's browser language, not the design language (`SDP-LANG-PLATFORM-LABEL`).
- A field's path spells its sections and containers: move a field and its picker
  (`fdnFormField`) or step (`formSection`) no longer resolves.
- No delete action unless the entity has `enableDelete: true` (the build refuses it).

**Docs:** guides/design/app-design/build/app-components
