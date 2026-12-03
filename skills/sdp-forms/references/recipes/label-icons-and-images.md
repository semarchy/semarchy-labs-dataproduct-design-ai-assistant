# Recipe: label icons and image fields

**Evidence:** label icons build on sem-design 2.0.0 in `examples/apps` (`OperatorForm`
› `ContactChannels`); image fields in `examples/ui` (`AuthorForm`, `BookForm`). The
layout effect of an icon was observed at runtime in field practice.

**Label icons:** any field takes `labelProperties` (not `componentProperties`).
```yaml
- _type: FormContainer
  _name: ContactChannels
  layoutDirection: ROW
  content:
  - _type: TextField
    _name: ContactEmail
    value: ContactEmail
    useCustomLabel: false
    dataType: STRING
    relativeWidth: 50
    labelProperties:
      icon: images://mdi/email.svg     # replaces the label
      iconColor: md:indigo
  - …ContactPhone, same shape, images://mdi/phone.svg
```
- An icon **removes the label column**: the value starts right after the icon. Mixing icon
  fields and labelled fields in one row breaks the alignment; put icons only in rows made
  entirely of icon fields.
- Use them only where the meaning is obvious to everyone: email, phone, address, web
  site. Statuses, codes, dates and lists of values keep their label.

**Images:**
| Attribute holds | Field |
|---|---|
| an image (`Binary`) | `ImageField` with `dataType: BINARY` |
| an image URL | `ImageField` with `dataType: STRING` |
| a document (`Binary`, PDF) | `ObjectField`, `componentProperties: {sourceType: content, sourceTypeValueInterpreter: LITERAL, objectHeight: '400'}` |

**Docs:** …/objects/Form/form-fields (labelProperties), …/form-fields/image
