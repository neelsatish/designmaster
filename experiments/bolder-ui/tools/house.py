AL=[float(x) for x in open('/home/user/work/align.txt').read().split()]
import bpy,sys,math,os
from mathutils import Vector,Matrix
R=math.radians
W=int(sys.argv[1]);SPP=int(sys.argv[2]);passes=sys.argv[3].split(',');out=sys.argv[4];ROOM=sys.argv[5]
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene;C=S.collection
S.render.engine='CYCLES';cy=S.cycles;cy.samples=SPP;cy.use_denoising=True;cy.denoiser='OPENIMAGEDENOISE'
cy.max_bounces=8;cy.diffuse_bounces=5;cy.sample_clamp_indirect=6;cy.sample_clamp_direct=40;cy.caustics_reflective=False;cy.caustics_refractive=False
cy.use_adaptive_sampling=True;cy.adaptive_threshold=.03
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
def glow(o,name,col,st,zmax):
    for ms in o.material_slots:
        m=ms.material;N=m.node_tree.nodes;L=m.node_tree.links;b=[n for n in N if n.type=='BSDF_PRINCIPLED'][0]
        for l in list(b.inputs['Emission Color'].links)+list(b.inputs['Emission Strength'].links):L.remove(l)
        b.inputs['Emission Color'].default_value=(*col,1);b.inputs['Emission Strength'].default_value=0
        if zmax is None:em.setdefault(name,[]).append((b,st));continue
        g=N.new('ShaderNodeNewGeometry');x=N.new('ShaderNodeSeparateXYZ');L.new(g.outputs['Position'],x.inputs[0])
        c=N.new('ShaderNodeMapRange');c.inputs[1].default_value=zmax-.03;c.inputs[2].default_value=zmax+.03;c.inputs[3].default_value=1;c.inputs[4].default_value=0;L.new(x.outputs[2],c.inputs[0])
        q=N.new('ShaderNodeMath');q.operation='MULTIPLY';q.inputs[1].default_value=0;L.new(c.outputs[0],q.inputs[0]);L.new(q.outputs[0],b.inputs['Emission Strength']);em.setdefault(name,[]).append((q,st))
def light(name,kind,loc,pw,col,size=.03,rot=None,spot=None):
    l=bpy.data.lights.new(name,kind);l.energy=pw;l.color=col
    if kind=='AREA':l.size=size
    else:l.shadow_soft_size=size
    if spot:l.spot_size=R(spot);l.spot_blend=.5
    o=bpy.data.objects.new('L_'+name,l);o.location=loc;C.objects.link(o)
    if rot:o.rotation_euler=rot
    o.visible_camera=False;em.setdefault(name,[]).append((o,None));o.hide_render=True;return o

em={};CT={};PT={}
def prep():
    for m in bpy.data.materials:
        if m.node_tree and not m.name.startswith('FL'):
            for b in m.node_tree.nodes:
                if b.type=='BSDF_PRINCIPLED':
                    for q in('Emission Color','Emission Strength'):
                        for l in list(b.inputs[q].links):m.node_tree.links.remove(l)
                    b.inputs['Emission Strength'].default_value=0
def upd():bpy.context.view_layer.update()
def top(x,y,z0=2.9):
    upd();dg=bpy.context.evaluated_depsgraph_get();r=S.ray_cast(dg,Vector((x,y,z0)),Vector((0,0,-1)));return r[1].z
def on(a,x,y,rot=0,s=1,z0=2.9,**k):return put(a,(x,y,top(x,y,z0)),rot,s,**k)
def world(e,p):upd();return e.matrix_world@Vector(p)
def dirot(d):return Vector(d).to_track_quat('-Z','Y').to_euler()
WARM=(1,.62,.32)
def ctrl(n,objs,pt=None):CT[n]=[o for o in objs if o.type=='MESH'];PT[n]=pt
def tint(objs,h=.5,sat=1,val=1):
    for m in {ms.material for o in objs if o.type=='MESH' for ms in o.material_slots}:
        N=m.node_tree.nodes;L=m.node_tree.links;b=[n for n in N if n.type=='BSDF_PRINCIPLED'][0];q=b.inputs['Base Color']
        if q.links:
            f=q.links[0].from_socket;x=N.new('ShaderNodeHueSaturation');x.inputs['Hue'].default_value=h;x.inputs['Saturation'].default_value=sat;x.inputs['Value'].default_value=val;L.new(f,x.inputs['Color']);L.new(x.outputs[0],q)
def shade(objs,name,col,st,lo=.35,hi=.55):
    # only the pale parts of a lamp (its shades or glass) light up
    for m in {ms.material for o in objs if o.type=='MESH' for ms in o.material_slots}:
        N=m.node_tree.nodes;L=m.node_tree.links;b=[n for n in N if n.type=='BSDF_PRINCIPLED'][0];q=b.inputs['Base Color']
        if not q.links:continue
        sp=N.new('ShaderNodeSeparateColor');L.new(q.links[0].from_socket,sp.inputs[0]);c=N.new('ShaderNodeMapRange');c.inputs[1].default_value=lo;c.inputs[2].default_value=hi;L.new(sp.outputs[2],c.inputs[0])
        x=N.new('ShaderNodeMath');x.operation='MULTIPLY';x.inputs[1].default_value=0;L.new(c.outputs[0],x.inputs[0]);b.inputs['Emission Color'].default_value=(*col,1);L.new(x.outputs[0],b.inputs['Emission Strength']);em.setdefault(name,[]).append((x,st))
def flame(name,p,r=.011,st=60):
    m=bpy.data.materials.new('FL');m.use_nodes=True;b=m.node_tree.nodes['Principled BSDF'];b.inputs['Base Color'].default_value=(0,0,0,1);b.inputs['Emission Color'].default_value=(1,.52,.16,1);b.inputs['Emission Strength'].default_value=0
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=12,radius=r,location=p);o=bpy.context.object;o.scale=(1,1,2.3);bpy.ops.object.shade_smooth();o.data.materials.append(m);o.hide_render=True;em.setdefault(name,[]).extend([(b,st),(o,'show')]);return o
def tops(objs,gap=.05,above=0):
    c={}
    for o in objs:
        for v in o.data.vertices:
            w=o.matrix_world@v.co;k=(round(w.x/.012),round(w.y/.012))
            if k not in c or w.z>c[k].z:c[k]=w
    ps=sorted(c.values(),key=lambda w:-w.z);out=[]
    for w in ps:
        if w.z<above:continue
        if all((w-q).xy.length>gap for q in out):out.append(w)
    return out
def shell(wx0,wx1,wz0,wz1,walltint,n=4,tex='painted_plaster_wall',ftint=(.95,.8,.68)):
    wall=mat('wall',tex,.45,walltint,.9);floor=mat('floor','herringbone_parquet',.55,ftint);ceil=mat('ceil','grey_plaster_02',.4,(1,.95,.9),.95);steel=mat('steel',col=(.025,.026,.028),rough=.4);sill=mat('sill','dark_wood',.8)
    X0,X1,Y0,H=-3.9,3.9,-7.6,3.05
    box('floor',(X0,Y0,-.1),(X1,.3,0),floor);box('ceil',(X0,Y0,H),(X1,.3,H+.1),ceil)
    for a,b in(((X0,0,0),(wx0,.28,H)),((wx1,0,0),(X1,.28,H)),((wx0,0,0),(wx1,.28,wz0)),((wx0,0,wz1),(wx1,.28,H)),((X0-.1,Y0,0),(X0,.3,H)),((X1,Y0,0),(X1+.1,.3,H)),((X0,Y0-.1,0),(X1,Y0,H))):box('w',a,b,wall)
    box('sill',(wx0-.06,-.09,wz0-.045),(wx1+.06,.28,wz0),sill,.006)
    for i in range(n+1):
        x=wx0+(wx1-wx0)*i/n;t=.03 if i in(0,n) else .017;box('m',(x-t,.1,wz0),(x+t,.15,wz1),steel)
    for z in(wz0+.03,wz0+(wz1-wz0)*.68,wz1-.03):box('m',(wx0,.104,z-.022),(wx1,.146,z+.022),steel)
    for a,b in(((X0,-.025,0),(X1,0,.12)),((X0,Y0,0),(X0+.025,0,.12)),((X1-.025,Y0,0),(X1,0,.12))):box('skirt',a,b,wall,.004)
    global WIN,ST;WIN=(wx0,wz1,wx1,wz0);ST=steel
H=3.05
def finish():
    prep()
if ROOM=='bedroom':
    shell(.0,1.75,.86,2.52,(.50,.80,1.22),2)
    box('rug',(-3.2,-3.6,0),(2.0,-1.3,.03),mat('rug','curly_teddy_natural',1.6,(1,.9,.8),1,bump=2),.012)
    put('GothicBed_01',(-2.35,-.95,0),-90,1.12);put('throw_pillows_01',(-1.72,-1.05,.68),-8,.72);put('hanging_picture_frame_03',(-2.45,-.02,2.0),0,1.7)
    put('painted_wooden_nightstand',(-.62,-.55,0),0,1.0)
    oil,oo=on('vintage_oil_lamp',-.64,-.52,20,.85);on('alarm_clock_01',-.47,-.66,-14,.95)
    put('Rockingchair_01',(.95,-1.0,-.1),-28,1.08)
    put('vintage_wooden_drawer_01',(2.85,-.52,0),0,1.0);cn,co_=on('brass_candleholders',2.7,-.45,0,.8);put('ornate_mirror_01',(2.85,-.03,1.92),0,1.35)
    on('potted_plant_04',3.45,-.45,0,1)
    ch,cc=put('Chandelier_02',(-.1,-2.0,H-.97),12,1.05)
    prep();upd()
    shade(cc,'pendant',(1,.72,.45),9);p=world(ch,(0,0,.30));light('pendant','POINT',p,60,(1,.70,.42),.2);ctrl('pendant',cc,p)
    p=world(oil,(0,0,.36));light('oil','POINT',p,20,(1,.55,.24),.03);light('oil','POINT',p+Vector((0,-.16,.05)),4,(1,.55,.24),.05)
    shade([o for o in oo if o.name.startswith('vintage_oil_lamp')],'oil',(1,.5,.2),5,.3,.6);ctrl('oil',oo,p)
    ms=[o for o in co_ if o.type=='MESH'];z=top(2.7,-.45);T=[w for w in tops(ms,.05,0) if w.z>world(cn,(0,0,.2)).z][:16]
    for w in T:flame('candles',w+Vector((0,0,.016)),.008,70)
    for m in ms:
        t=[w for w in T if (w-sum((m.matrix_world@Vector(b) for b in m.bound_box),Vector())/8).xy.length<.25]
        if t:light('candles','POINT',sum(t,Vector())/len(t)+Vector((0,0,.05)),5+2.2*len(t),(1,.50,.18),.05)
    PT['flames']=T;ctrl('candles',ms,sum(T,Vector())/max(1,len(T)))
if ROOM=='kitchen':
    shell(-3.0,-.55,.95,2.55,(1.15,.80,.36),3,ftint=(1.05,.95,.85))
    put('round_wooden_table_01',(-1.75,-1.75,0),20,.86)
    put('painted_wooden_chair_01',(-2.85,-1.7,0),82,1);put('painted_wooden_chair_01',(-.72,-1.95,0),-100,1);put('painted_wooden_chair_01',(-1.6,-.72,0),6,1)
    on('wicker_basket_01',-1.85,-1.75,15,.9);
    for x,y,a in((-1.92,-1.78,'food_apple_01'),(-1.82,-1.72,'food_pears_asian_01'),(-1.76,-1.80,'food_apple_01'),(-1.88,-1.68,'food_pears_asian_01')):on(a,x,y,40*x,1.1)
    on('tea_set_01',-1.45,-1.95,200,.8,only=['_']) 
    lamp,lo_=put('hanging_industrial_lamp',(-1.75,-1.75,H-.02),0,1.0)
    put('painted_wooden_cabinet',(.38,-.36,0),0,.86);on('vintage_electric_kettle',.12,-.35,30,.95);on('wooden_cutting_board',.62,-.35,12,.9);on('croissant',.6,-.35,30,1.0)
    st,so=put('electric_stove',(1.30,-.40,0),0,1.14);on('pot_enamel_01',1.18,-.55,10,1.05,z0=1.6);on('brass_pan_01',1.44,-.30,-60,.9,z0=1.6)
    put('painted_wooden_cabinet',(2.18,-.36,0),0,.86);mw,mo=on('vintage_microwave',2.18,-.36,0,.78,z0=1.6)
    put('painted_wooden_cabinet_02',(3.32,-.42,0),0,1.0);put('wall_clock',(.38,-.01,2.05),0,1.35)
    sc,sco=put('industrial_wall_sconce',(1.30,-.01,1.98),0,1.15)
    put('painted_wooden_shelves',(2.18,-.01,1.62),0,.8);put('potted_plant_01',(-3.4,-.6,0),60,1.0);on('potted_plant_04',2.02,-.12,0,.55,z0=2.2)
    on('brass_pot_01',3.3,-.5,0,.8,z0=1.35)
    prep();upd()
    p=world(lamp,(0,0,-1.30));light('pendant','SPOT',p,95,(1,.72,.45),.09,dirot((0,0,-1)),165);glow([o for o in lo_ if o.type=='MESH'][0],'pendant',(1,.74,.46),14,p.z-.0+.03);ctrl('pendant',lo_,p)
    p=world(sc,(0,-.20,.02));light('sconce','SPOT',p,34,WARM,.03,dirot((0,.12,-1)),150);ctrl('sconce',sco,p)
    # oven: a warm light behind the door glass, and the rings
    OV=[world(st,(x,-.338,z)) for x,z in((-.17,.66),(.17,.66),(.17,.47),(-.17,.47))]
    c=sum(OV,Vector())/4;light('oven','AREA',c+Vector((0,-.05,0)),16,(1,.40,.10),.30,dirot((0,-1,-.45)));ctrl('oven',so,c);PT['ovenq']=OV
if ROOM=='study':
    shell(-2.75,-.35,1.0,2.6,(.34,.50,.40),3,ftint=(.8,.62,.5))
    box('rug',(-2.9,-3.7,0),(1.4,-1.35,.03),mat('rug','curly_teddy_natural',1.6,(.95,.55,.42),1,bump=2),.012)
    put('metal_office_desk',(-1.55,-.55,0),0,1.05)
    lp,lpo=on('classic_laptop',-1.5,-.5,0,.8);dl,dlo=put('desk_lamp_arm_01',(-2.35,-.42,.0),30,.8);dl.location.z=top(-2.35,-.42,1.5)+.06;tint(dlo,.62,.9,.75)
    on('vintage_microscope',-.75,-.45,-25,1.1);on('binder_notebook',-.95,-.6,10,1) if os.path.exists('ph/binder_notebook') else None
    put('mid_century_lounge_chair',(.55,-1.55,.03),-38,.92)
    put('wooden_bookshelf_worn',(1.62,-.32,0),0,1.0)
    upd();dg=bpy.context.evaluated_depsgraph_get();z=2.0;sh=[]
    while z>.02:
        r=S.ray_cast(dg,Vector((1.62,-.36,z)),Vector((0,0,-1)))
        if not r[0]:break
        if r[2].z>.7 and r[1].z>.03:sh.append(r[1].z)
        z=r[1].z-.002
    print('SHELVES',sh)
    sh=[a for a in sh if a<1.95];pat=[(1.02,1.62),(1.30,),(1.05,1.66),(1.45,),(1.02,1.6),(1.2,)]
    for i,a in enumerate(sh):
        for x in pat[i%6]:put('book_encyclopedia_set_01',(x,-.33,a),0,.95 if i%2 else 1.0)
    if len(sh)>1:ln,lno=put('Lantern_01',(1.98 if len(sh)>1 else 1.6,-.36,sh[1]),15,.95)
    put('drawer_cabinet',(3.0,-.34,0),0,1.0);on('dutch_ship_medium',3.0,-.34,0,.036);on('mantel_clock_01',3.0,-.36,0,1,z0=1.45);on('Camera_01',2.75,-.35,20,1,z0=1.1)
    put('fancy_picture_frame_02',(.42,-.02,1.95),0,1.15);put('vintage_suitcase',(3.0,-1.15,0),-12,.75);put('potted_plant_02',(-3.4,-.75,0),0,1.25)
    ce,ceo=put('lantern_chandelier_01',(-.6,-2.1,H),20,1.05)
    prep();upd()
    p=world(ce,(0,0,-.62));light('pendant','POINT',p,85,(1,.62,.30),.07);ctrl('pendant',ceo,p)
    p=world(dl,(.02,-.235,.70));light('desk','SPOT',p,48,WARM,.03,dirot(dl.matrix_world.to_3x3()@Vector((0,-.55,-.8))),150);ctrl('desk',dlo,p)
    scr=[o for o in lpo if 'screen' in o.name][0];bb=[scr.matrix_world@v.co for v in scr.data.vertices];print('SCREEN',min(b.x for b in bb),max(b.x for b in bb),min(b.y for b in bb),max(b.y for b in bb),min(b.z for b in bb),max(b.z for b in bb))
    lo3=Vector([min(b[i] for b in bb) for i in range(3)]);hi3=Vector([max(b[i] for b in bb) for i in range(3)])
    c=(lo3+hi3)/2;c.y=lo3.y-.03;light('laptop','AREA',c,5,(.62,.80,1),.25,dirot((0,-1,-.1)));ctrl('laptop',lpo,c);PT['screenbox']=[lo3,hi3]
    p=world(ln,(0,0,.12));light('lantern','POINT',p,12,(1,.5,.18),.02);light('lantern','POINT',p+Vector((0,-.10,0)),5,(1,.5,.18),.04);flame('lantern',p,.010,60);ctrl('lantern',lno,p)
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
    upd();V=lambda p:[round(v(S,co,Vector(p))[0],4),round(1-v(S,co,Vector(p))[1],4)]
    r={'win':V((WIN[0],.12,WIN[1]))+V((WIN[2],.12,WIN[3]))}
    for n,ob in CT.items():
        q=[V(o.matrix_world@Vector(b)) for o in ob for b in o.bound_box];r[n]={'b':[min(a[0] for a in q),min(a[1] for a in q),max(a[0] for a in q),max(a[1] for a in q)],'p':V(PT[n])}
    for n in('flames','ovenq','screenbox'):
        if n in PT:r[n]=[V(a) for a in PT[n]]
    import json;json.dump(r,open(f'/home/user/work/house/{ROOM}.json','w'));print(json.dumps(r))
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
    S.render.filepath=f'/home/user/work/{out}/{ROOM}_{p}.exr';bpy.ops.render.render(write_still=True);print('PASS',p,round(time.time()-t),flush=True)
