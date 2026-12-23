# Traps already hit

Each of these cost a round on a real build in December 2026. Tools change, so if one looks wrong, test it and update the line.

## Published artifact previews

- The host doesn't serve `.glb` files, and the page policy blocks `fetch()` of `data:` URLs. Ship the model as JSON holding base64, decode it in the page and parse the buffer. Quantized geometry with WebP textures worked. Decoders that need WebAssembly, such as meshopt, probably won't run.
- Load textures through an `<img>` (three.js `TextureLoader`), not `ImageBitmapLoader`.
- Unicorn Studio embeds don't load there, and exporting a scene as JSON needs its Legend plan. Rebuild the effect in the page.
- For Vite builds, use `--base=./` and replace the whole set of published files.
- Check a 3D change in the artifact emulator before telling Neel it works. A local pass doesn't prove it.

## WebGL

- Lines and rings that shimmered were being redrawn every frame at a slightly different position. Static layers are drawn once per resize.
- Hard horizon lines came from haze that didn't reach the sky's own horizon colour. Fade the sea into that exact colour.
- Many static meshes: merge them per material. The castle hall went down to about 300 draw calls that way.
- Rugs, decals and anything lying flat on a surface need thickness and a polygon offset, or they flicker.
- Let resolution step down when frames run long.
- For a still place seen from a known route, path-trace the light in Blender, save it into textures and draw those as they are. It looks far better than live lights and costs less (portfolio/tools/lighthouse).
- When a baked texture looks soft, look at how much of the picture is used before making it bigger. The lighthouse island filled 10% of its picture, because thousands of crumbs each had a margin. Joining the crumbs, packing on shelves and giving near parts more room made it three times sharper at the same size.

## Assets

- Poly Haven models, textures and skies are CC0 and reachable from the cloud environment. Look at a model before using it; several were rejected.
- UI Capsule components are React and Tailwind v4. In a plain Vite site they go in as React islands, sharing one version of three.js.
- Credit CC BY work in the footer.
- GLSL `acos` is too coarse near 0 for a small disc such as a sun: use `atan(length(cross(a, b)), dot(a, b))`.
- Phones drop WebGL pictures when a page sits in the background. Copy anything drawn once to a 2D canvas, and handle `webglcontextrestored` for the rest.
- Resizing a canvas empties it. Do it only right before drawing, or it flashes.
- WebKit can be tested in the cloud: `apt-get install webkit2gtk-driver xvfb`, then drive MiniBrowser through WebKitWebDriver.
