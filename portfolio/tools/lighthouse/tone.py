# Cleans the grain out of a baked part (Open Image Denoise) and develops it the way Blender's camera would -> <part>.webp
#   python tone.py <part> <exposure> <quality> [size]
import sys, os; sys.path.insert(0, '/tmp/oidn')
import numpy as np, bpy
from PIL import Image
part, ev, q = sys.argv[1], float(sys.argv[2]), int(sys.argv[3]); size = int(sys.argv[4]) if len(sys.argv) > 4 else 0
a = np.load(f'/tmp/lh/{part}.npy').astype(np.float32); alb = np.load(f'/tmp/lh/{part}-alb.npy').astype(np.float32); mask = a[..., 3] > 0
import pyoidn
a3 = np.ascontiguousarray(np.nan_to_num(a[..., :3])); alb = np.ascontiguousarray(np.clip(np.nan_to_num(alb), 0, 1)); h, w = a3.shape[:2]
from pyoidn import *
d = Device(); d.commit(); f = Filter(d, OIDN_FILTER_TYPE_RT); out = np.zeros_like(a3)
f.set_image(OIDN_IMAGE_COLOR, a3, OIDN_FORMAT_FLOAT3, w, h); f.set_image(OIDN_IMAGE_ALBEDO, alb, OIDN_FORMAT_FLOAT3, w, h); f.set_image(OIDN_IMAGE_OUTPUT, out, OIDN_FORMAT_FLOAT3, w, h); f.set_bool('hdr', True); f.commit(); f.execute()
out = np.where(mask[..., None], out, 0)
if part in ('room', 'tower'):                              # the frames' worn paint is too spotty: even its colour out and keep the light on it
    from PIL import ImageDraw
    bpy.ops.wm.open_mainfile(filepath='/tmp/lh/split.blend'); me = bpy.data.objects[part].data; me.calc_loop_triangles(); k = [m.name for m in me.materials].index('trim'); uv = me.uv_layers['bake'].data
    im = Image.new('L', (w, h)); dr = ImageDraw.Draw(im)
    for t in me.loop_triangles:
        if t.material_index == k: dr.polygon([(uv[l].uv.x * w, (1 - uv[l].uv.y) * h) for l in t.loops], fill=255, outline=255)
    on = np.asarray(im) > 0; c = np.maximum(alb[on], .02); mid = np.median(c, 0); out[on] *= mid * (c / mid) ** .22 / c
# spread colour into the gaps, so the page's smaller versions of the picture never pull in black
n = out.copy(); m = mask.astype(np.float32); lv = [(n * m[..., None], m)]
while min(lv[-1][1].shape) > 8:
    x, y = lv[-1]; s = lambda t: (t[::2, ::2] + t[1::2, ::2] + t[::2, 1::2] + t[1::2, 1::2]) / 4; lv.append((s(x), s(y)))
fill = lv[-1][0] / np.maximum(lv[-1][1], 1e-4)[..., None]
for x, y in reversed(lv[:-1]):
    up = fill.repeat(2, 0).repeat(2, 1); fill = x + up * (1 - np.minimum(1, y))[..., None] if y is not lv[0][1] else np.where(y[..., None] > 0, x, up)
S = bpy.context.scene; S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'; S.view_settings.exposure = ev
S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGB'
im = bpy.data.images.new('t', w, h, float_buffer=True); buf = np.ones((h, w, 4), np.float32); buf[..., :3] = fill[::-1]; im.pixels.foreach_set(buf.ravel()); im.save_render(f'/tmp/lh/{part}.png', scene=S)
p = Image.open(f'/tmp/lh/{part}.png').convert('RGB')
if size: p = p.resize((size, size * h // w), Image.LANCZOS)
p.save(f'/tmp/lh/{part}{"-" + str(size) if size else ""}.webp', quality=q, method=5)
print(part, p.size, os.path.getsize(f'/tmp/lh/{part}{"-" + str(size) if size else ""}.webp') // 1024, 'KB')
