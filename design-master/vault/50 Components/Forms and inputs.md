---
type: component
keywords: [form, input, field, validation, select, checkbox, radio, signup, login, text field]
tags: [component]
---
# Forms and inputs

- Labels above fields, always visible; placeholder only for an example.
- Inputs 40-48px tall, 16px text (stops iOS zoom), clear border at 3:1 contrast.
- Group related fields; one column; mark optional rather than required when most are required.
- Validate on blur, not on every keystroke; errors next to the field in text with an icon, linked with `aria-describedby`.
- Right input types and `autocomplete` (`email`, `one-time-code`, `street-address`).
- Primary submit at the end, labelled with the outcome ("Create account").
- Show progress for multi-step forms; keep data on back.
- Success state replaces the form with what happens next.
