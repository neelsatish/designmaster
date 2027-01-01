# Seerey launch site, livelier version

A proposal for seerey-blr.in, not the live shop. Every word, price, link and photo comes from the live site as it was on 1 January 2027.

- `npm i`, `npx vite` to work on it, `npm run build` for `dist/`.
- `src/data.js` holds all the copy. `src/cloth.js` is the hero saree (WebGL2, falls back to a photo).
- Colour sets are the `[data-colour=...]` blocks at the top of `src/style.css`. The switcher at the bottom left is for choosing; remove it before launch.
- Product, search, account and cart links go to the live shop. It is a Shopify store, so launching this means rebuilding it as theme sections.
- Photos in `public/img` were captured from the live pages through a browser (`tools/cut.py`), 640x800 for sarees. Swap in the originals for launch.
