---
type: foundation
keywords: [accessibility, a11y, contrast, wcag, keyboard, focus, aria, screen reader, inclusive]
tags: [foundation]
---
# Contrast and accessibility

Accessibility is a quality bar, not a feature. These are the non-negotiables.

## Contrast (WCAG 2.2 AA)
- Body text 4.5:1. Large text (24px, or 19px bold) 3:1. UI component borders and icons that carry meaning 3:1.
- Placeholder text is still text: 4.5:1 or do not rely on it.
- Check with `python scripts/contrast.py <fg> <bg>` or `--css file`.

## Keyboard and focus
- Everything clickable is reachable with Tab, in visual order, and works with Enter/Space.
- Visible focus: `:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }`. Never `outline: none` without a replacement.
- Skip link to main content; Escape closes overlays and returns focus to the trigger.

## Semantics
- Real elements: `<button>` for actions, `<a>` for navigation, `<label for>` on every input.
- One `<h1>`, headings in order; landmarks (`header`, `nav`, `main`, `footer`).
- Icon-only buttons get `aria-label`; decorative images get `alt=""`, meaningful ones real alt text.
- Live regions (`aria-live="polite"`) for async status and toasts.

## Touch and motion
- Targets 44x44px minimum with 8px between.
- Do not rely on colour alone (add icons or text to status).
- Honour `prefers-reduced-motion` ([[Reduced motion]]); no flashing more than 3 times a second.

## Forms
Visible labels, errors next to the field in text, not only red; describe the format before the error happens. See [[Forms and inputs]].
