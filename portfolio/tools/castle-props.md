# Castle props

The castle's props are Poly Haven models (CC0), cut down to PS1 size and bundled into `public/models/castle-props.json`
(id → GLB, base64, because the artifact host will not serve .glb).

1. `python3 tools/polyhaven-get.py <ids...>` (downloads each model's 1k glTF into /tmp/ph/<id>/; skips models with no glTF)
2. In a folder with `@gltf-transform/core @gltf-transform/functions @gltf-transform/extensions meshoptimizer sharp` installed:
   `node castle-crunch.mjs public/models/castle-props.json Lantern_01:0.025:128:0.05 kite_shield:0.08:128 treasure_chest:0.02:128 street_rat:0.03:64:0.05 wooden_bookshelf_worn:0.2:128 lantern_chandelier_01:0.15:128:0.05 wine_barrel_01:0.06:128:0.05 WoodenTable_01:1:128 WoodenTable_03:0.5:128 brass_candleholders:0.03:64 brass_goblets:0.02:64:0.1 brass_pot_01:0.12:64:0.05 carved_wooden_plate:0.08:64:0.1 folding_wooden_stool:0.1:64 food_apple_01:0.02:64:0.1 food_pomegranate_01:0.02:64:0.1 gothic_statue:0.04:64:0.05 horse_statue_01:0.05:64 jug_01:0.06:64:0.1 large_castle_door:0.1:128 painted_wooden_bench:1:128 spinning_wheel_01:0.03:64 stone_fire_pit:0.4:128 wooden_bowl_01:0.03:64:0.1 wooden_bucket_01:0.15:64 wooden_crate_01:0.1:128 wooden_crate_02:0.1:128`
   (id:simplify-ratio:texture-px[:max-error]; drops normal, roughness and occlusion maps)

Tried and left out: book_encyclopedia_set_01 and wooden_candlestick (would not simplify), wicker_basket_01 (broke apart),
wooden_axe/_02 (heads vanish), wine_bottles_01, vintage_oil_lamp, Rockingchair_01, round_wooden_table_01 (too modern).

Textures in `public/castle/` are Poly Haven diffuse maps (castle_wall_slates, dark_wooden_planks, brown_planks_04,
cobblestone_floor_06), resized to 128 px webp.
