# The keeper's room (run by lighthouse.py): floor, panelling, ceiling, the desk under the back window with its lamp and radio,
# and the things a keeper would have about. Everything is tagged 'room', the desk and what is on it 'desk'.
FL = Z0 + H0; DZ = .752                                              # the floor's height; the desk's
floor_m = tex_mat('floor', 'old_wooden_floor_01', 2.0, .8, value=.62)
panel = tex_mat('panel', 'white_planks_clean', 1.5, .8, tint=(.085, .15, .16), rough=.5)
boards = tex_mat('boards', 'white_planks_clean', 1.8, .7, value=.8, tint=(.92, .9, .82))
lathe('floor', [(.001, H0 + .0), (RI + .02, H0 + .0)], floor_m, Z0, group='room', flip=True); lathe('ceiling', [(RI + .02, H1), (.001, H1)], boards, Z0, group='room')
lathe('dado', [(RI - .03, H0), (RI - .03, S0 - .09)], panel, Z0, group='room', flip=True); lathe('dadocap', [(RI, S0 - .09), (RI - .07, S0 - .09), (RI - .07, S0 - .05), (RI, S0 - .05)], panel, Z0, group='room', flip=True)
lathe('skirting', [(RI - .05, H0 + .16), (RI - .05, H0)][::-1], panel, Z0, group='room', flip=True)
for y in (-1.3, -.1, 1.1): box('beam', (2 * math.sqrt(RI ** 2 - y * y), .16, .17), (0, y, H1 - .08), panel, 0, Z0, .01, group='room')
def thing(name, res, at, turn=0.0, k=1.0, only=None, group='desk', rx=0.0, ry=0.0):
    """a scan stood at `at` (metres from the tower's axis, height above the floor)"""
    o = scan(name, res, only)
    if name != 'industrial_pipe_lamp':                                # clock and lantern glasses: a saved picture can't be seen through
        bm = bmesh.new(); bm.from_mesh(o.data); mm = o.data.materials
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if 'glass' in mm[f.material_index].name], context='FACES'); bm.to_mesh(o.data); bm.free()
    v = verts(o)
    lo, hi = v.min(0), v.max(0); v = v - np.array([(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, lo[2]]); setverts(o, v * np.array(k if np.ndim(k) else (k, k, k)))
    o.rotation_euler = (rx, ry, turn); return add(o, FL + at[2], TX + at[0], TY + at[1], group)
DY = 1.66
thing('WoodenTable_01', '4k', (0, DY, 0), 0, (.95, 1.08, DZ / .5488))
lamp = thing('industrial_pipe_lamp', '4k', (-.40, DY + .1, DZ), 1.25, 1.18)
radio = ['transceiver', 'dial', 'cables', 'microphone', 'microphone_plug', 'morse_key_arm', 'morse_key_base', 'morse_key_plug', 'speaker', 'speaker_plug']
thing('vintage_radio_transceiver', '4k', (.55, DY + .06, DZ), -.24, .86, radio)
thing('binder_notebook', '2k', (.40, DY - .20, DZ), -.30, .74, ['notebook_01', 'binder_notebook'])
thing('tea_set_01', '2k', (-.335, DY - .17, DZ + .012), .9, .95, ['cup_small_01']); thing('tea_set_01', '2k', (-.33, DY - .165, DZ), .5, .95, ['saucer_circular_03'])
thing('mantel_clock_01', '2k', (.30, 2.2, .85), -.1, .6)
thing('book_encyclopedia_set_01', '2k', (-.68, DY + .14, DZ), .22, .92, [f'book{i:02d}' for i in range(12, 21)])
thing('Lantern_01', '2k', (-1.60, 1.84, .86), .5, 1.0, group='room')
thing('dining_chair_02', '2k', (-1.35, .35, 0), 2.1, 1.0, group='room')
thing('rubber_boots', '2k', (1.55, 1.2, 0), .9, .95, ['rubber_boots_l', 'rubber_boots_r'], group='room')
def onwall(name, res, a, h, k, **q): return thing(name, res, (*[c for c in on(RI - .06, a, 0)[:2]], h), a + pi, k, group='room', **q)
onwall('wall_clock', '2k', pi - .79, 1.75, .85); onwall('life_jacket', '2k', pi + 1.44, 1.1, .82)
# the lamp's light: its bulb, inside the shade
bpy.context.view_layer.update()
bv = [lamp.matrix_world @ lamp.data.vertices[i].co for p in lamp.data.polygons if 'glass' in lamp.data.materials[p.material_index].name for i in p.vertices]
BULB = sum(bv, Vector()) / len(bv); print('bulb', BULB)
l = bpy.data.lights.new('bulb', 'POINT'); l.energy = 8; l.color = (1, .62, .30); l.shadow_soft_size = .028
o = bpy.data.objects.new('bulb', l); bpy.context.scene.collection.objects.link(o); o.location = BULB; bpy.context.scene['bulb'] = tuple(BULB)
for m in lamp.data.materials:                                         # the bulb glows, and lets its own light out
    if 'glass' in m.name:
        nt = m.node_tree; out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'); em = N(nt, 'ShaderNodeEmission'); em.inputs[0].default_value = (1, .70, .36, 1); em.inputs[1].default_value = 7
        mix = N(nt, 'ShaderNodeMixShader'); lp = N(nt, 'ShaderNodeLightPath'); tr = N(nt, 'ShaderNodeBsdfTransparent')
        nt.links.new(lp.outputs['Is Shadow Ray'], mix.inputs[0]); nt.links.new(em.outputs[0], mix.inputs[1]); nt.links.new(tr.outputs[0], mix.inputs[2]); nt.links.new(mix.outputs[0], out.inputs[0])
# a second warm lamp overhead, low: the light that finds its way down from the lens
l = bpy.data.lights.new('above', 'AREA'); l.shape = 'DISK'; l.size = 1.1; l.energy = 20; l.color = (1, .74, .46); o = bpy.data.objects.new('above', l); bpy.context.scene.collection.objects.link(o); o.location = (TX, TY - .1, FL + 2.95)
