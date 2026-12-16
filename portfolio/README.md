# Portfolio (layout demo)

A night sky with one galaxy per area of work. Pick a galaxy and the camera jumps into it; the projects float in an arc in front of you. Every project is two clicks from the sky, and "All projects" is a plain list that skips the 3D entirely.

```bash
npm install
npm run dev      # local preview
npm run build    # static site in dist/, relative paths, host anywhere
```

## What is where
- `src/data.js` – galaxies (areas) and projects. Copy marked `draft: true` is placeholder.
- `src/art.js` – SVG stand-ins for project screenshots, each in that project's own palette. Replace with real 16:10 screenshots.
- `src/scene.js` – Three.js: starfield, particle galaxies, hyperspace streaks, camera positions.
- `src/main.js` – views (sky, galaxy deck, project, list), the jump timeline (GSAP), input, hash routes.
- `src/style.css` – tokens at the top (contrast written beside them), then components.

## Routes
`#brands` opens a galaxy, `#cinder` opens a project. No hash is the sky.

## Input
Mouse, trackpad (one card per flick), arrow keys, Home/End, Esc to go back a level, touch swipe. Reduced motion swaps the jump for a short fade.
