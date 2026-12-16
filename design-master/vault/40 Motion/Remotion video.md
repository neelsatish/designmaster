---
type: motion
keywords: [remotion, video, react video, composition, render, mp4, frames, programmatic video]
tags: [motion, recipe]
---
# Remotion video

Remotion renders React to video, frame by frame. Everything is a function of `useCurrentFrame()`; never use CSS animations or `setTimeout` (they do not render deterministically).

## Skeleton
```tsx
import { AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig, interpolate, spring, Easing } from "remotion";

export const Title: React.FC<{ text: string }> = ({ text }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 200 } });           // 0 -> 1, no bounce
  const y = interpolate(enter, [0, 1], [40, 0]);
  const fadeOut = interpolate(frame, [70, 90], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return <h1 style={{ transform: `translateY(${y}px)`, opacity: enter * fadeOut }}>{text}</h1>;
};

export const Video: React.FC = () => (
  <AbsoluteFill style={{ background: "#0a0a0a", color: "#f5f5f0" }}>
    <Sequence durationInFrames={90}><Title text="One idea." /></Sequence>
    <Sequence from={90} durationInFrames={120}>{/* next beat */}</Sequence>
  </AbsoluteFill>
);
```
Register in `Root.tsx` with `<Composition id="Video" component={Video} durationInFrames={210} fps={30} width={1080} height={1920} />`.

## Rules
- Plan in beats: list every beat with its frame range before writing components.
- Easing: `interpolate(frame, [a,b], [x,y], { easing: Easing.bezier(0.16,1,0.3,1), extrapolateLeft:'clamp', extrapolateRight:'clamp' })`.
- Assets via `staticFile()`; audio with `<Audio>`; fonts loaded with `@remotion/google-fonts` or `delayRender` until ready.
- Use `<OffthreadVideo>` for embedded video; `<Img>` for images (waits for load).
- Three.js inside Remotion: `@remotion/three` with `ThreeCanvas`, driven by `useCurrentFrame()`.
- Check with stills (`npx remotion still`) at key frames before a full render.

Directing the piece: [[Motion graphics for video]].
