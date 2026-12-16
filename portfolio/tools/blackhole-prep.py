"""Prepare Neel's black hole reference for the Event Horizon shader.
R = luminance (cursor painted out), G = shadow mask (the hole's dark, soft edge), B = star mask (sky points that twinkle).
"""
import numpy as np
from PIL import Image

src = Image.open('reference/blackhole-ref.png').convert('L')
a = np.asarray(src).astype(np.float32)
H, W = a.shape
yy, xx = np.mgrid[0:H, 0:W]

# 1. paint out the cursor, keeping the thin ring (centre about 1440,433, radius about 371)
d = np.hypot(xx - 1440, yy - 433)
# refine the ring centre and radius by fitting bright thin-ring pixels on the right half of the hole
box = (yy >= 160) & (yy <= 212) & (xx >= 1180) & (xx <= 1216)
ringband = np.abs(d - 371) < 6
# fill each cursor pixel from pixels at the same distance from the ring centre just outside the box (the glow is radial here)
near_box = (yy >= 110) & (yy <= 260) & (xx >= 1130) & (xx <= 1266) & ~box
ref_d, ref_v = d[near_box].round().astype(int), a[near_box]
prof = {}
for k in np.unique(ref_d):
    prof[k] = np.median(ref_v[ref_d == k])
ys, xs = np.nonzero(box)
for y, x in zip(ys, xs):
    a[y, x] = prof.get(int(round(d[y, x])), a[y, x])
dark = 0

def blur(img, r):
    out = img.copy()
    for ax in (0, 1):
        c = np.cumsum(np.pad(out, [(r + 1, r) if i == ax else (0, 0) for i in (0, 1)], mode='edge'), axis=ax)
        if ax == 0:
            out = (c[2 * r + 1:] - c[:-2 * r - 1]) / (2 * r + 1)
        else:
            out = (c[:, 2 * r + 1:] - c[:, :-2 * r - 1]) / (2 * r + 1)
    return out

# 2. shadow mask: dark after a blur, inside the hole's neighbourhood (not the open sky)
s = blur(a, 2)
near = np.hypot((xx - 1420) / 1.0, (yy - 440) / 1.0) < 640
shadow = ((s < 30) & near).astype(np.float32)
# keep only the largest region connected to the hole's middle: grow from a seed inside the allowed set
seed = np.zeros_like(shadow, bool); seed[433, 1300] = True
allowed = shadow > 0
reg = seed
for _ in range(400):
    g = reg.copy()
    g[1:] |= reg[:-1]; g[:-1] |= reg[1:]; g[:, 1:] |= reg[:, :-1]; g[:, :-1] |= reg[:, 1:]
    # jump over the thin ring: also step 9 px
    g[18:] |= reg[:-18]; g[:-18] |= reg[18:]; g[:, 18:] |= reg[:, :-18]; g[:, :-18] |= reg[:, 18:]
    g &= allowed
    if (g == reg).all():
        break
    reg = g
reg = blur(reg.astype(np.float32), 14) > 0.01         # close the thin gap the ring leaves
reg = blur(reg.astype(np.float32), 14) > 0.99
reg = blur(reg.astype(np.float32), 3) > 0.01           # reach a few px into the bright edge, so no band colour shows between
mask = blur(reg.astype(np.float32), 4)
mask = np.clip(mask * 1.4, 0, 1)

# 3. stars: small points brighter than their surroundings, out in the sky (away from the disc and arc)
local = blur(a, 4)
glow = blur(a, 30)
star = np.clip((a - local - 10) / 40, 0, 1) * (glow < 40)

out = np.stack([np.clip(a, 0, 255), mask * 255, star * 255], -1).astype(np.uint8)
Image.fromarray(out, 'RGB').save('src/pieces/blackhole.webp', lossless=True, quality=100, method=6)
Image.fromarray((mask * 255).astype(np.uint8)).save('/tmp/refs/mask.png')
Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save('/tmp/refs/clean.png')
print('dark', dark, 'shadow px', int(reg.sum()), 'stars', int((star > 0.3).sum()))
