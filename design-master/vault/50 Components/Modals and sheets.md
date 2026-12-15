---
type: component
keywords: [modal, dialog, sheet, drawer, overlay, popover, bottom sheet]
tags: [component]
---
# Modals and sheets

- Use a modal only for a decision that blocks the flow; otherwise a drawer, inline expand or a page.
- `<dialog>` element or a focus-trapped `role="dialog"` with `aria-modal`, labelled by its heading.
- Escape and backdrop click close (except destructive confirmation); focus returns to the trigger.
- Width 480-640px; mobile becomes a bottom sheet with a drag handle.
- Motion: backdrop fade 200ms; panel scale .96 -> 1 + fade 250ms `--ease-out`; sheet slides from the bottom with a spring; exit 30% faster.
- Destructive dialogs name the consequence and the object: "Delete 'Q3 report'? This cannot be undone."
