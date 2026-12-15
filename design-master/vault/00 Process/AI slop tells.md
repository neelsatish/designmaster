---
type: process
keywords: [slop, generic, ai-made, template, cliche, anti-pattern, tells, avoid]
tags: [process]
---
# AI slop tells

What makes a design read as machine-made, with the move to make instead. `scripts/slop_lint.py` catches the ones in **bold**.

## Visual
| Tell | Instead |
|---|---|
| **Purple-to-blue gradient** (`#667eea -> #764ba2` and kin) | A palette from the brand or [[Palettes]]; gradients only where the style calls for them |
| Centred hero, gradient headline, two buttons, floating mockup | A composition from [[Hero sections]] chosen for this product |
| Three identical cards with an icon, a title and two lines | Fewer, different-sized sections each with its own real visual ([[Bento Grid]], a UI fragment, a photo) |
| **Emoji as icons** | One icon set (Lucide, Phosphor, Tabler) at one stroke width, or real brand icons |
| Glass, glow and blur on everything | One depth system; see [[Depth and elevation]] |
| Every element rounded-2xl with shadow-lg | Radius and shadow from tokens, chosen per style |
| **Inter as the only decision** | A pairing from [[Font pairings]] that suits the brand |
| Grey boxes as client logos | Real logos, or no logo row |
| Stock 3D blobs and abstract shapes | The real product, real photos, or a purposeful diagram |
| Dark mode that is just `#000` and `#fff` | A surface ladder ([[Dark mode]]) |

## Motion
| Tell | Instead |
|---|---|
| **Everything fades up on scroll** | Hero entrance once + one moment + the hover layer ([[Motion principles]]) |
| **`transition: all`** | Name the properties: `transform, opacity, color, background-color` |
| Bouncy easing on serious UI | Easing from [[Easing and duration]] matched to the style |
| **No reduced-motion branch** | [[Reduced motion]] |
| Typing effect on every heading | One typed command at most |

## Copy
| Tell | Instead |
|---|---|
| **"Unlock", "seamless", "elevate", "empower", "revolutionary"** | The specific fact the word stands in for |
| "Whether you're A or B..." | Name the one buyer |
| "The future of X is here" | What it does, for whom, with a number |
| **Lorem ipsum, `[Company Name]`** | Real or plausible specific copy |
| Headline that fits any company | Swap test: if a competitor could use it unchanged, rewrite |

See [[Copy that sounds human]] for writing.
