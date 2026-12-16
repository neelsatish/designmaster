---
type: motion
keywords: [three.js, threejs, 3d, webgl, react three fiber, r3f, model, gltf, scene, camera, lighting]
tags: [motion]
---
# Three.js scenes

Use 3D when the subject is a 3D object (hardware, a product render, a game world) or one big hero scene. Not as decoration.

## Setup checklist
- Renderer: `antialias: true`, `outputColorSpace = SRGBColorSpace`, `toneMapping = ACESFilmicToneMapping`, pixel ratio capped at 2.
- Light: an HDRI environment (`RoomEnvironment` or a small .hdr via PMREM) plus one key light for shadows. Warm key, cool fill.
- Models: glTF/GLB, Draco or Meshopt compressed, textures KTX2, under 2-5MB for a hero.
- Camera: a slightly long lens (FOV 30-40) reads as product photography; wide (60+) reads as games.
- Pause the loop off-screen; `renderer.setAnimationLoop(null)` when hidden.

## React Three Fiber skeleton
```jsx
import { Canvas } from "@react-three/fiber";
import { Environment, ContactShadows, Float, useGLTF } from "@react-three/drei";
function Product() { const { scene } = useGLTF("/model.glb"); return <primitive object={scene} />; }
export default () => (
  <Canvas camera={{ position: [0, 0.6, 4], fov: 35 }} dpr={[1, 2]}>
    <Environment preset="studio" />
    <Float speed={1} rotationIntensity={0.3} floatIntensity={0.4}><Product /></Float>
    <ContactShadows position={[0, -1, 0]} opacity={0.4} blur={2.5} />
  </Canvas>
);
```

## Motion in 3D
- Scroll-scrubbed camera along a path (GSAP ScrollTrigger driving a progress value).
- Exploded views: parts offset along their normals with stagger.
- Idle: slow rotation (0.1 rad/s) or float; stop on interaction.

## Toon and stylised looks (from Neel's films)
Toon shading with ramp textures, ink outlines that thin with distance, warm key light and cool blue-violet shadows, depth fog to a horizon gradient. See [[OpenCodeVideo - motion lessons]].
