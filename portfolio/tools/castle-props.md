# Castle props

The castle's props are Poly Haven models (CC0), cut down to PS1 size and bundled into `public/models/castle-props.json`
(id → GLB, base64, because the artifact host will not serve .glb).

1. `python3 tools/polyhaven-get.py Lantern_01 kite_shield treasure_chest Rockingchair_01 street_rat wooden_axe wooden_bookshelf_worn lantern_chandelier_01 round_wooden_table_01 wine_barrel_01`
   (downloads each model's 1k glTF into /tmp/ph/<id>/)
2. In a folder with `@gltf-transform/core @gltf-transform/functions @gltf-transform/extensions meshoptimizer sharp` installed:
   `node castle-crunch.mjs public/models/castle-props.json Lantern_01:0.06:128 kite_shield:0.1:128 treasure_chest:0.02:128 Rockingchair_01:0.15:128 street_rat:0.08:64 wooden_axe:0.3:64 wooden_bookshelf_worn:0.2:128 lantern_chandelier_01:0.3:128 round_wooden_table_01:0.2:128 wine_barrel_01:0.1:128`
   (id:simplify-ratio:texture-px; drops normal, roughness and occlusion maps)

Textures in `public/castle/` are Poly Haven diffuse maps (castle_wall_slates, dark_wooden_planks, brown_planks_04,
cobblestone_floor_06), resized to 128 px webp.
