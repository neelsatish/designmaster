---
type: component
keywords: [toast, snackbar, notification, alert, banner, feedback, undo]
tags: [component]
---
# Toasts and feedback

- Toasts confirm actions that happened ("Invoice sent") and offer Undo for reversible ones. 4-6s, pause on hover, dismissible.
- Errors that need action are inline or banners, not toasts.
- One position (bottom centre on mobile, bottom right or top centre on desktop); stack max 3.
- `role="status"` / `aria-live="polite"`; errors `role="alert"`.
- Motion: slide 8-16px + fade in 220ms, out 150ms.
