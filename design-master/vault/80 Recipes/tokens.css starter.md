---
type: recipe
keywords: [tokens, css variables, starter, theme, root]
source: assets/tokens.css
tags: [recipe]
---
# tokens.css starter

The full starter token file. Copy it to the project, then swap values for the chosen style's [[Palettes]] and [[Font pairings]]. Rules in [[Design tokens]].

The block below is a copy of `assets/tokens.css`; `scripts/check_vault.py` fails if they drift.

```css
/* design-master starter tokens. Swap values per style; components read only these names. */
:root {
  /* Colour */
  --bg: #fbfbfa;
  --surface: #ffffff;
  --raised: #f3f3f1;
  --border: #e6e7ea;
  --ink: #0f1115;
  --ink-2: #5f6470;
  --accent: #0e7c66;
  --accent-hover: #0b6654;
  --on-accent: #ffffff;
  --success: #15803d;
  --warning: #b45309;
  --danger: #b91c1c;

  /* Type */
  --font-display: "Inter Tight", "Inter", system-ui, sans-serif;
  --font-text: "Inter", system-ui, sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, monospace;
  --step--1: clamp(0.83rem, 0.80rem + 0.15vw, 0.90rem);
  --step-0: clamp(1.00rem, 0.96rem + 0.20vw, 1.13rem);
  --step-1: clamp(1.25rem, 1.17rem + 0.39vw, 1.48rem);
  --step-2: clamp(1.56rem, 1.42rem + 0.68vw, 1.95rem);
  --step-3: clamp(1.95rem, 1.72rem + 1.14vw, 2.58rem);
  --step-4: clamp(2.44rem, 2.07rem + 1.84vw, 3.42rem);
  --step-5: clamp(3.05rem, 2.48rem + 2.86vw, 4.55rem);
  --display: clamp(3.5rem, 2rem + 7vw, 8rem);

  /* Space */
  --space-1: 4px; --space-2: 8px; --space-3: 12px; --space-4: 16px; --space-5: 24px;
  --space-6: 32px; --space-7: 48px; --space-8: 64px; --space-9: 96px; --space-10: 128px;
  --gutter: clamp(16px, 5vw, 64px);
  --container: 1280px;

  /* Shape and depth */
  --radius-sm: 6px; --radius: 10px; --radius-lg: 20px;
  --shadow-1: 0 1px 2px rgb(16 24 40 / .06), 0 1px 3px rgb(16 24 40 / .10);
  --shadow-2: 0 4px 8px -2px rgb(16 24 40 / .10), 0 2px 4px -2px rgb(16 24 40 / .06);
  --shadow-3: 0 20px 24px -4px rgb(16 24 40 / .10), 0 8px 8px -4px rgb(16 24 40 / .04);

  /* Motion */
  --ease-out: cubic-bezier(0.16, 1, 0.3, 1);
  --ease-std: cubic-bezier(0.2, 0, 0, 1);
  --ease-in: cubic-bezier(0.4, 0, 1, 1);
  --ease-in-out: cubic-bezier(0.65, 0, 0.35, 1);
  --spring: cubic-bezier(0.34, 1.56, 0.64, 1);
  --dur-1: 120ms; --dur-2: 220ms; --dur-3: 360ms; --dur-4: 700ms;
}
```
