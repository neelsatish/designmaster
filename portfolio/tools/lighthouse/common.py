# Shared by the lighthouse scripts: loading Poly Haven scans and textures (CC0, fetched into /tmp/ph), the dawn sky the
# page draws (src/sky.js), and small mesh helpers. Blender's z is up; the page first sees the island from -y.
import bpy, glob, math
import numpy as np
from mathutils import Vector

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

def scan(name, res='2k', only=None):
    """a scan as one mesh, its own shading kept; only: keep the parts whose names end so"""
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=glob.glob(f'/tmp/ph/{name}_{res}/*.gltf')[0])
    new = [o for o in bpy.data.objects if o not in before]; ms = [o for o in new if o.type == 'MESH' and (not only or any(o.name.split('.')[0].endswith(k) for k in only))]
    bpy.ops.object.select_all(action='DESELECT')
    for o in ms: o.select_set(True)
    bpy.context.view_layer.objects.active = ms[0]
    bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
    if len(ms) > 1: bpy.ops.object.join()
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    o = bpy.context.view_layer.objects.active; o.name = name
    for x in new:
        try:
            if x != o: bpy.data.objects.remove(x)
        except ReferenceError: pass
    return o

def verts(o):
    a = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('co', a); return a.reshape(-1, 3)
def setverts(o, a):
    o.data.vertices.foreach_set('co', a.astype(np.float32).ravel()); o.data.update()

def decimate(o, faces):
    n = len(o.data.polygons)
    if n <= faces: return
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = faces / n
    bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='d')

def mesh(name, v, f, uv=None, smooth=True, mat=None):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(map(float, p)) for p in v], [], [tuple(map(int, q)) for q in f]); me.update()
    if uv is not None:
        l = me.uv_layers.new(name='UVMap'); idx = np.empty(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', idx)
        l.data.foreach_set('uv', np.asarray(uv, np.float32)[idx].ravel())
    me.polygons.foreach_set('use_smooth', [smooth] * len(me.polygons))
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    if mat: me.materials.append(mat)
    return o

def img(path, data=False):
    i = bpy.data.images.load(path, check_existing=True)
    if data: i.colorspace_settings.name = 'Non-Color'
    return i

def N(nt, t, **k):
    n = nt.nodes.new(t)
    for a, v in k.items(): setattr(n, a, v)
    return n

def tex_mat(name, tex, scale=1.0, bump=1.0, tint=None, metal=0.0, rough=None, box=True, spec=0.35, value=1.0, sat=1.0):
    """a Poly Haven texture laid on by position (box) or by UV, `scale` metres to a repeat"""
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; L = nt.links; b = nt.nodes['Principled BSDF']
    c = N(nt, 'ShaderNodeTexCoord'); mp = N(nt, 'ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1 / scale,) * 3
    L.new(c.outputs['Object' if box else 'UV'], mp.inputs[0])
    def T(kind, data):
        t = N(nt, 'ShaderNodeTexImage', image=img(glob.glob(f'/tmp/ph/tex/{tex}/{kind}.*')[0], data))
        if box: t.projection = 'BOX'; t.projection_blend = 0.25
        L.new(mp.outputs[0], t.inputs[0]); return t
    d = T('diff', False); hs = N(nt, 'ShaderNodeHueSaturation'); hs.inputs['Saturation'].default_value = sat; hs.inputs['Value'].default_value = value
    L.new(d.outputs[0], hs.inputs['Color']); col = hs.outputs[0]
    if tint:
        mx = N(nt, 'ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY'); mx.inputs[0].default_value = 1; mx.inputs[7].default_value = (*tint, 1)
        L.new(col, mx.inputs[6]); col = mx.outputs[2]
    L.new(col, b.inputs['Base Color'])
    if rough is None: L.new(T('rough', True).outputs[0], b.inputs['Roughness'])
    else: b.inputs['Roughness'].default_value = rough
    bp = N(nt, 'ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = 0.02 * scale
    L.new(T('disp', True).outputs[0], bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal'])
    b.inputs['Metallic'].default_value = metal; b.inputs['Specular IOR Level'].default_value = spec
    return m

def plain(name, col, rough=0.5, metal=0.0, emit=0.0, spec=0.5):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    b.inputs['Specular IOR Level'].default_value = spec
    if emit: b.inputs['Emission Color'].default_value = (*col, 1); b.inputs['Emission Strength'].default_value = emit
    return m

# the haze, row by row from the horizon up, as in src/sky.js (height above the horizon, in screen heights)
ROWS = [(0, '6a8da4'), (.05, '7da1b7'), (.09, '8bafc3'), (.15, '9bbfd1'), (.23, 'a5cbde'), (.33, 'a6d1e5'), (.45, '9ecbe0'), (.6, '8fbdd2'), (.9, '7aa9c0')]
def sky(sun_az, sun_el=0.15, sun=2.0, dome=1.0, sea=0.35):
    """the same haze as light: sun_az in radians from +y (behind the island), positive toward +x"""
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; nt = w.node_tree; L = nt.links
    g = N(nt, 'ShaderNodeTexCoord'); sx = N(nt, 'ShaderNodeSeparateXYZ'); L.new(g.outputs['Generated'], sx.inputs[0])
    r = N(nt, 'ShaderNodeValToRGB'); cr = r.color_ramp
    lin = lambda h: tuple((int(h[i:i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4)) + (1,)
    while len(cr.elements) > 1: cr.elements.remove(cr.elements[-1])
    cr.elements[0].position = 0; cr.elements[0].color = (0.02, 0.035, 0.05, 1)
    a = cr.elements.new(0.485); a.color = (0.045, 0.08, 0.11, 1)
    for s, h in ROWS:
        z = math.sin(math.atan(s / 1.1)); e = cr.elements.new(0.5 + 0.5 * z); e.color = lin(h)
    ad = N(nt, 'ShaderNodeMath', operation='MULTIPLY_ADD'); ad.inputs[1].default_value = .5; ad.inputs[2].default_value = .5
    L.new(sx.outputs[2], ad.inputs[0]); L.new(ad.outputs[0], r.inputs[0]); bg = nt.nodes['Background']; L.new(r.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = dome
    l = bpy.data.lights.new('sun', 'SUN'); l.energy = sun; l.color = (1, .93, .84); l.angle = math.radians(5)
    o = bpy.data.objects.new('sun', l); bpy.context.scene.collection.objects.link(o)
    d = Vector((math.sin(sun_az) * math.cos(sun_el), math.cos(sun_az) * math.cos(sun_el), math.sin(sun_el))); o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    return o

def shot(path, eye, at, w=1200, h=750, focal=1.1, samples=24, shift=0.0):
    S = bpy.context.scene; c = bpy.data.cameras.new('cam'); c.sensor_fit = 'VERTICAL'; c.sensor_height = 24; c.lens = 24 * focal; c.clip_end = 5000; c.clip_start = .02; c.shift_y = shift
    o = bpy.data.objects.new('cam', c); S.collection.objects.link(o); o.location = eye; o.rotation_euler = (Vector(eye) - Vector(at)).to_track_quat('Z', 'Y').to_euler(); S.camera = o
    S.render.engine = 'CYCLES'; S.cycles.samples = samples; S.cycles.use_denoising = True; S.cycles.max_bounces = 5
    S.render.resolution_x = w; S.render.resolution_y = h; S.render.image_settings.file_format = 'JPEG'; S.render.image_settings.quality = 92
    S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'
    S.render.filepath = path; bpy.ops.render.render(write_still=True)
