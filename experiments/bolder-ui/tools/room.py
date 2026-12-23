AL=[float(x) for x in open('/home/user/work/align.txt').read().split()]
import bpy,sys,math,os
from mathutils import Vector,Matrix
R=math.radians
W=int(sys.argv[1]);SPP=int(sys.argv[2]);passes=sys.argv[3].split(',');out=sys.argv[4]
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene;C=S.collection
S.render.engine='CYCLES';cy=S.cycles;cy.samples=SPP;cy.use_denoising=True;cy.denoiser='OPENIMAGEDENOISE'
cy.max_bounces=8;cy.diffuse_bounces=5;cy.sample_clamp_indirect=6;cy.sample_clamp_direct=40;cy.caustics_reflective=False;cy.caustics_refractive=False
cy.use_adaptive_sampling=True;cy.adaptive_threshold=.02
S.render.use_persistent_data=True
def mat(n,d=None,scale=1,tint=(1,1,1),rough=None,col=None,bump=1):
    m=bpy.data.materials.new(n);m.use_nodes=True;N=m.node_tree.nodes;L=m.node_tree.links;b=N['Principled BSDF']
    if d:
        tc=N.new('ShaderNodeTexCoord');mp=N.new('ShaderNodeMapping');mp.inputs['Scale'].default_value=(scale,)*3
        L.new(tc.outputs['UV'],mp.inputs[0])
        def im(k,cs):
            i=N.new('ShaderNodeTexImage');i.image=bpy.data.images.load(f'/home/user/work/ph/t/{d}_{k}.jpg');i.image.colorspace_settings.name=cs;L.new(mp.outputs[0],i.inputs[0]);return i
        mx=N.new('ShaderNodeMix');mx.data_type='RGBA';mx.blend_type='MULTIPLY';mx.inputs[0].default_value=1
        L.new(im('d','sRGB').outputs[0],mx.inputs[6]);mx.inputs[7].default_value=(*tint,1);L.new(mx.outputs[2],b.inputs['Base Color'])
        if rough is None:L.new(im('r','Non-Color').outputs[0],b.inputs['Roughness'])
        else:b.inputs['Roughness'].default_value=rough
        nm=N.new('ShaderNodeNormalMap');nm.inputs[0].default_value=bump;L.new(im('n','Non-Color').outputs[0],nm.inputs[1]);L.new(nm.outputs[0],b.inputs['Normal'])
    else:
        b.inputs['Base Color'].default_value=(*col,1);b.inputs['Roughness'].default_value=rough
    return m
def box(n,lo,hi,m,bev=0):
    lo,hi=Vector(lo),Vector(hi);c=(lo+hi)/2;s=hi-lo
    bpy.ops.mesh.primitive_cube_add(size=1,location=c);o=bpy.context.object;o.name=n;o.scale=s;bpy.ops.object.transform_apply(location=False,scale=True)
    me=o.data;uv=me.uv_layers.active.data
    for p in me.polygons:
        a=max(range(3),key=lambda k:abs(p.normal[k]))
        for li in p.loop_indices:
            v=me.vertices[me.loops[li].vertex_index].co+c
            uv[li].uv=((v.y,v.z) if a==0 else (v.x,v.z) if a==1 else (v.x,v.y))
    o.data.materials.append(m)
    if bev:
        b=o.modifiers.new('b','BEVEL');b.width=bev;b.segments=4
    return o
def put(a,loc,rot=0,s=1,only=None):
    before=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=f'/home/user/work/ph/{a}/{a}.gltf')
    new=[o for o in bpy.data.objects if o not in before];e=bpy.data.objects.new('E_'+a,None);C.objects.link(e)
    for o in new:
        if o.parent is None:o.parent=e
        if only and not any(k in o.name for k in only):o.hide_render=True
    e.location=loc;e.rotation_euler=(0,0,R(rot));e.scale=(s,)*3;return e,new
wall=mat('wall','painted_plaster_wall',.45,(1.0,.86,.74),.9)
floor=mat('floor','herringbone_parquet',.55,(.95,.8,.68))
ceil=mat('ceil','grey_plaster_02',.4,(1,.95,.9),.95)
steel=mat('steel',col=(.025,.026,.028),rough=.4)
sill=mat('sill','dark_wood',.8)
rug=mat('rug','curly_teddy_natural',1.6,(1,.93,.84),1,bump=2)
X0,X1,Y0,H=-3.9,3.9,-7.6,3.05
box('floor',(X0,Y0,-.1),(X1,.3,0),floor)
box('ceil',(X0,Y0,H),(X1,.3,H+.1),ceil)
wx0,wx1,wz0,wz1=-3.0,.15,.78,2.72
box('w1',(X0,0,0),(wx0,.28,H),wall);box('w2',(wx1,0,0),(X1,.28,H),wall)
box('w3',(wx0,0,0),(wx1,.28,wz0),wall);box('w4',(wx0,0,wz1),(wx1,.28,H),wall)
box('wl',(X0-.1,Y0,0),(X0,.3,H),wall);box('wr',(X1,Y0,0),(X1+.1,.3,H),wall);box('wb',(X0,Y0-.1,0),(X1,Y0,H),wall)
box('sill',(wx0-.06,-.09,wz0-.045),(wx1+.06,.28,wz0),sill,.006)
for i in range(5):
    x=wx0+(wx1-wx0)*i/4;t=.03 if i in(0,4) else .017
    box('m',(x-t,.1,wz0),(x+t,.15,wz1),steel)
for z in(wz0+.03,wz0+(wz1-wz0)*.68,wz1-.03):box('m',(wx0,.1,z-.022),(wx1,.15,z+.022),steel)
for a,b in(((X0,-.025,0),(X1,0,.12)),((X0,Y0,0),(X0+.025,0,.12)),((X1-.025,Y0,0),(X1,0,.12))):box('skirt',a,b,wall,.004)
box('rug',(-2.75,-3.9,0),(1.15,-1.2,.03),rug,.012)
put('Sofa_01',(-1.55,-.72,0),0,1.28)
put('throw_pillows_01',(-1.0,-.76,.52),8,.8)
put('side_table_tall_01',(.02,-.62,0),0,.86)
arm,_=put('desk_lamp_arm_01',(.05,-.5,.70),-38,1)
put('coffee_table_round_01',(-.95,-2.35,.03),20,.86)
put('tea_set_01',(-.95,-2.3,.455),30,1)
pend,_=put('modern_ceiling_lamp_01',(-.95,-2.2,0),0,1)
put('modern_wooden_cabinet',(1.62,-.33,0),0,.88)
tv,_=put('Television_01',(1.86,-.36,.60),-6,1.12)
pipe,_=put('industrial_pipe_lamp',(.86,-.32,.60),18,1.15)
put('potted_plant_04',(2.5,-.33,.60),0,.9)
put('fancy_picture_frame_01',(1.5,-.02,1.93),0,1.75)
put('scandinavian_masonry_heater',(3.16,-.72,0),-18,.97)
put('potted_plant_01',(-3.35,-.75,0),40,1.2)
put('Ukulele_01',(.42,-.12,.30),0,1.15)
put('small_wooden_table_01',(2.85,-2.2,0),0,.7) if 0 else None
# pendant: drop so its flex meets the ceiling, opal globe that can light
bpy.context.view_layer.update()
pend.location.z=H-1.17
em={}
for m in bpy.data.materials:
    if m.node_tree:
        for b in m.node_tree.nodes:
            if b.type=='BSDF_PRINCIPLED':
                for q in('Emission Color','Emission Strength'):
                    for l in list(b.inputs[q].links):m.node_tree.links.remove(l)
                b.inputs['Emission Strength'].default_value=0
            if b.type=='EMISSION':b.inputs[1].default_value=0
def emit(name,o,col,st):
    m=bpy.data.materials.new(name);m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(.8,.78,.74,1);b.inputs['Roughness'].default_value=.25
    b.inputs['Emission Color'].default_value=(*col,1);b.inputs['Emission Strength'].default_value=0
    o.data.materials.clear();o.data.materials.append(m);em.setdefault(name,[]).append((b,st))
def light(name,kind,loc,pw,col,size=.03,rot=None,spot=None):
    l=bpy.data.lights.new(name,kind);l.energy=pw;l.color=col
    if kind=='AREA':l.size=size
    else:l.shadow_soft_size=size
    if spot:l.spot_size=R(spot);l.spot_blend=.5
    o=bpy.data.objects.new('L_'+name,l);o.location=loc;C.objects.link(o)
    if rot:o.rotation_euler=rot
    o.visible_camera=False;em.setdefault(name,[]).append((o,None));o.hide_render=True;return o
WARM=(1,.62,.32)
gz=pend.location.z+.42
def glow(o,name,col,st,zmax):
    for ms in o.material_slots:
        m=ms.material;N=m.node_tree.nodes;L=m.node_tree.links;b=[n for n in N if n.type=='BSDF_PRINCIPLED'][0]
        for l in list(b.inputs['Emission Color'].links)+list(b.inputs['Emission Strength'].links):L.remove(l)
        b.inputs['Emission Color'].default_value=(*col,1);b.inputs['Emission Strength'].default_value=0
        if zmax is None:em.setdefault(name,[]).append((b,st));continue
        g=N.new('ShaderNodeNewGeometry');x=N.new('ShaderNodeSeparateXYZ');L.new(g.outputs['Position'],x.inputs[0])
        c=N.new('ShaderNodeMapRange');c.inputs[1].default_value=zmax-.03;c.inputs[2].default_value=zmax+.03;c.inputs[3].default_value=1;c.inputs[4].default_value=0;L.new(x.outputs[2],c.inputs[0])
        q=N.new('ShaderNodeMath');q.operation='MULTIPLY';q.inputs[1].default_value=0;L.new(c.outputs[0],q.inputs[0]);L.new(q.outputs[0],b.inputs['Emission Strength']);em.setdefault(name,[]).append((q,st))
glow([o for o in pend.children if o.type=='MESH'][0],'pendant',(1,.70,.42),20,pend.location.z+.545)
for o in bpy.data.objects:
    if 'pipe_lamp_bulb' in o.name:glow(o,'pipe',(1,.62,.3),40,None)
def world(e,p):return e.matrix_world@Vector(p)
bpy.context.view_layer.update()
def dirot(d):return Vector(d).to_track_quat('-Z','Y').to_euler()
# arm lamp: light sits in the mouth of the shade
hp=world(arm,(.02,-.235,.70));hd=arm.matrix_world.to_3x3()@Vector((0,-.55,-.8))
light('arm','SPOT',hp,62,WARM,.03,dirot(hd),150)
light('pipe','POINT',world(pipe,(0,-.075,.235)),13,WARM,.018)
# telly
tp=world(tv,(-.07,-.235,.225));td=tv.matrix_world.to_3x3()@Vector((0,-1,0))
bpy.ops.mesh.primitive_plane_add(size=1);sc=bpy.context.object;sc.name='tvscreen'
sc.parent=tv;sc.location=(-.077,-.203,.232);sc.rotation_euler=(R(90),0,0);sc.scale=(.375,.30,1);emit('tv',sc,(1,1,1),3);sc.hide_render=True;em['tv'].append((sc,'show'))
light('tv','AREA',tp+td*.03,9,(1,1,1),.33,dirot(td))
# stove: glow behind the door and on the floor
hs=[o for o in bpy.data.objects if o.name.startswith('E_scand')][0]
sd=hs.matrix_world.to_3x3()@Vector((0,-1,0));sp=world(hs,(0,-.5,.55))
bpy.ops.mesh.primitive_plane_add(size=1);fw=bpy.context.object;fw.parent=hs;fw.location=(.0,-.478,.55);fw.rotation_euler=(R(90),0,0);fw.scale=(.27,.23,1)
fw.data.materials.append(mat('fire',col=(.004,.003,.003),rough=.12))
for a,b in(((-.165,-.485,.41),(.165,-.40,.435)),((-.165,-.485,.665),(.165,-.40,.69)),((-.165,-.485,.41),(-.135,-.40,.69)),((.135,-.485,.41),(.165,-.40,.69))):
    q=box('fr',a,b,steel,.004);q.parent=hs
light('stove','AREA',sp+sd*.05,34,(1,.30,.06),.26,dirot(sd+Vector((0,0,-.35))))
# worlds
w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;N=w.node_tree.nodes;L=w.node_tree.links;bg=N['Background']
tc=N.new('ShaderNodeTexCoord');mp=N.new('ShaderNodeMapping');env=N.new('ShaderNodeTexEnvironment');L.new(tc.outputs['Generated'],mp.inputs[0]);L.new(mp.outputs[0],env.inputs[0]);L.new(env.outputs[0],bg.inputs[0])
lp=N.new('ShaderNodeLightPath');sm=N.new('ShaderNodeMix');sm.data_type='FLOAT';L.new(lp.outputs['Is Camera Ray'],sm.inputs[0]);L.new(sm.outputs[0],bg.inputs[1]);sm.inputs[2].default_value=sm.inputs[3].default_value=0
SKY={'dawn':('kiara_1_dawn',AL[0],15),'day':('kiara_4_mid-morning',AL[1],95),'late':('kiara_7_late-afternoon',AL[2],6),'dusk':('kiara_9_dusk',AL[3],5)}
# camera
cam=bpy.data.cameras.new('c');co=bpy.data.objects.new('c',cam);C.objects.link(co);S.camera=co
co.location=(.12,-6.75,1.4);co.rotation_euler=(R(90),0,0);cam.sensor_width=36;cam.lens=31.5;cam.shift_y=-.012
S.render.resolution_x=W;S.render.resolution_y=int(W*9/16)
S.view_settings.view_transform='Raw';S.render.image_settings.file_format='OPEN_EXR';S.render.image_settings.color_depth='16'
def allp():
    from bpy_extras.object_utils import world_to_camera_view as v
    bpy.context.view_layer.update()
    r={}
    r['fire']=[list(v(S,co,fw.matrix_world@Vector(p))[:2]) for p in((-.5,.5,0),(.5,.5,0),(.5,-.5,0),(-.5,-.5,0))]
    r['tv']=[list(v(S,co,sc.matrix_world@Vector(p))[:2]) for p in((-.5,.5,0),(.5,.5,0),(.5,-.5,0),(-.5,-.5,0))]
    for n,p in dict(pendant=(-.95,-2.2,gz),arm=hp,pipe=world(pipe,(0,-.06,.25)),stove=sp,win0=(wx0,.12,wz1),win1=(wx1,.12,wz0)).items():r[n]=list(v(S,co,Vector(p))[:2])
    import json;json.dump(r,open('room/points.json','w'));print(r)
allp()
import time
for p in passes:
    t=time.time()
    for k,v in em.items():
        for o,st in v:
            if st is None:o.hide_render=k!=p
            elif st=='show':o.hide_render=k!=p
            else:(o.inputs[1] if o.type=='MATH' else o.inputs['Emission Strength']).default_value=st if k==p else 0
    if p in SKY:
        h,u,st=SKY[p];env.image=bpy.data.images.load(f'/home/user/work/ph/h/{h}.hdr');mp.inputs['Rotation'].default_value=(0,0,2*math.pi*(.5-u)-math.pi/2);sm.inputs[2].default_value=st;sm.inputs[3].default_value={'dawn':.8,'day':1,'late':.16,'dusk':.2}[p]
    else:sm.inputs[2].default_value=sm.inputs[3].default_value=0
    S.render.filepath=f'/home/user/work/{out}/{p}.exr';bpy.ops.render.render(write_still=True);print('PASS',p,round(time.time()-t),flush=True)
