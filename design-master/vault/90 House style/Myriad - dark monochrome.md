---
type: house
keywords: [myriad, dark, monochrome, oled, desktop app, svelte, tauri, chat, tokens]
tags: [house]
---
# Myriad - dark monochrome

Neel's Myriad desktop app (Svelte + Tauri). Its tokens are the reference implementation of [[Monochrome Dark]].

## What it gets right
- Logo-led monochrome: the accent is white; colour only for status.
- Surface ladder `#000 / #0b0b0d / #151518 / #1c1c20 / #232328` and white washes (4%, 7%, 11%) for hover, selected and pressed.
- Hairlines at `rgba(255,255,255,.06)`; default border `#26262b`, strong `#3f3f46` for hover and focus.
- Contrast measured and written beside the token (`--text-muted #a1a1aa` 7.2:1 on raised; `--text-faint #8b8b94` 5.8:1 on surface, never body copy).
- Elevation = 1px lit top edge + soft drop; modal shadows layered with a 1px dark ring.
- Translucent chrome (`rgba(10,10,12,.72)` + `blur(18px) saturate(140%)`) only over the channel backdrop.
- Type: Inter Variable for UI at 11-24px, JetBrains Mono Variable for technical values.
- Motion tokens: `--ease cubic-bezier(.2,0,0,1)`, `--ease-out cubic-bezier(.16,1,.3,1)`, `--spring cubic-bezier(.34,1.4,.64,1)`, 140/220/320ms.
- Colour themes tint surfaces faintly and change the accent; text stays the same.

## Lesson
Write the contrast ratio next to each text token. It makes the gate trivial.
