import bpy,math,sys,os
from mathutils import Vector
mode,out,pct,smp=sys.argv[1],sys.argv[2],int(sys.argv[3]),int(sys.argv[4])
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; PH='/tmp/w/ph/'
def mat(name,img,rough=.8,nor=None,rimg=None,scale=1,tint=None,coat=0,val=1):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; l=m.node_tree.links; b=n['Principled BSDF']; b.inputs['Roughness'].default_value=rough; b.inputs['Coat Weight'].default_value=coat; b.inputs['Coat Roughness'].default_value=.12
    tc=n.new('ShaderNodeTexCoord'); mp=n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(scale,)*3; l.new(tc.outputs['UV'],mp.inputs[0])
    def tex(p,cs='sRGB'):
        t=n.new('ShaderNodeTexImage'); t.image=bpy.data.images.load(p); t.image.colorspace_settings.name=cs; l.new(mp.outputs[0],t.inputs[0]); return t
    t=tex(img); o=t.outputs[0]
    h=n.new('ShaderNodeHueSaturation'); h.inputs['Value'].default_value=val; h.inputs['Saturation'].default_value=tint or 1; l.new(o,h.inputs['Color']); l.new(h.outputs[0],b.inputs['Base Color'])
    if rimg: l.new(tex(rimg,'Non-Color').outputs[0],b.inputs['Roughness'])
    if nor: nm=n.new('ShaderNodeNormalMap'); nm.inputs[0].default_value=.8; l.new(tex(nor,'Non-Color').outputs[0],nm.inputs[1]); l.new(nm.outputs[0],b.inputs['Normal'])
    return m
def sheet(name,w,h,x,y,z,rot,m,curl=.0,seed=0,sub=60):
    import random; vs=[];fs=[];uv=[]
    for j in range(sub+1):
        for i in range(sub+1):
            u,v=i/sub,j/sub; X=(u-.5)*w; Y=(v-.5)*h
            Z=curl*(abs(u-.5)*2)**4*(.4+.6*math.sin(v*5+seed)**2)+curl*.7*(abs(v-.5)*2)**5*(.5+.5*math.sin(u*7+seed*2)); 
            fx=min(abs(u-k) for k in(.25,.5,.75)); fy=min(abs(v-k) for k in(.333,.667)); Z+=curl*.16*(math.exp(-(fx/.03)**2)+math.exp(-(fy/.03)**2)) if name=='map' else 0
            vs.append((X,Y,Z)); uv.append((u,v))
    for j in range(sub):
        for i in range(sub): a=j*(sub+1)+i; fs.append((a,a+1,a+sub+2,a+sub+1))
    me=bpy.data.meshes.new(name); me.from_pydata(vs,[],fs); ul=me.uv_layers.new(); 
    for p in me.polygons:
        p.use_smooth=True
        for li in p.loop_indices: ul.data[li].uv=uv[me.loops[li].vertex_index]
    me.materials.append(m); o=bpy.data.objects.new(name,me); sc.collection.objects.link(o); o.location=(x,y,z); o.rotation_euler=(0,0,math.radians(rot)); return o
def model(n,x,y,z=0,rot=(0,0,0),s=1,only=None,drop=None):
    before=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{PH}{n}/{n}.gltf'); new=[o for o in bpy.data.objects if o not in before]
    for o in list(new):
        if o.type=='MESH' and ((only and not any(k in o.name for k in only)) or (drop and any(k in o.name for k in drop))): bpy.data.objects.remove(o); new.remove(o)
    ms=[o for o in new if o.type=='MESH']; bpy.context.view_layer.update(); e=bpy.data.objects.new('e',None); sc.collection.objects.link(e)
    pts=[o.matrix_world@Vector(c) for o in ms for c in o.bound_box]; lo=[min(p[k] for p in pts) for k in range(3)]; hi=[max(p[k] for p in pts) for k in range(3)]; c=Vector(((lo[0]+hi[0])/2,(lo[1]+hi[1])/2,(lo[2]+hi[2])/2))
    for o in new:
        if o.parent is None: o.location-=c; o.parent=e
    e.rotation_euler=[math.radians(a) for a in rot]; e.scale=(s,)*3; bpy.context.view_layer.update()
    pts=[o.matrix_world@Vector(q) for o in ms for q in o.bound_box]; e.location=(x,y,z-min(p[2] for p in pts)); return e
def cyl(x,y,z,r,L,ang,col,tip):
    for (rr,ll,off,cc) in((r,L,0,col),(r*1.0,.012,L/2+.006,(.82,.70,.5)),(r*.45,.010,L/2+.015,tip)):
        bpy.ops.mesh.primitive_cylinder_add(radius=rr,depth=ll,location=(x+math.cos(ang)*off,y+math.sin(ang)*off,z+r),rotation=(math.pi/2,0,ang+math.pi/2)); o=bpy.context.object
        m=bpy.data.materials.new('p'); m.use_nodes=True; b=m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value=(*cc,1); b.inputs['Roughness'].default_value=.35; o.data.materials.append(m); bpy.ops.object.shade_smooth()
T=PH+'green_metal_rust/textures/' if os.path.isdir(PH+'green_metal_rust/textures') else PH+'green_metal_rust/'
fs=[f for f in os.listdir(T)]; g=lambda k:T+next(f for f in fs if k in f.lower())
table=mat('table',g('diff'),nor=g('nor'),rimg=None,rough=.55,scale=3.2,tint=.95,val=.42); P=mode=='p'
sheet('table',3,3,0,0,0,0,table,sub=1)
M=mat('map','/tmp/w/map_tex.png',rough=.75); FO=mat('folder','/tmp/w/folder_tex.png',rough=.85); PL=mat('paper','/tmp/w/site/img/paper.webp',rough=.9)
if P:
    sheet('map',.50,.55,.035,-.03,.002,-4,M,curl=.007,seed=2); sheet('pp',.21,.297,-.17,.235,.0095,7,PL,curl=.002,seed=4)
    sheet('folder',.40,.30,-.005,.325,.012,2.5,FO,curl=.004,seed=1)
    model('binoculars',.165,-.255,0,(0,0,28)); model('seadogs_compass',-.205,-.02,.004,(0,0,20),.9); model('plastic_thermos',-.235,-.30,0,(0,0,-30),.95)
    cyl(.10,.075,.010,.0042,.15,math.radians(118),(.55,.02,.015),(.5,.02,.01)); cyl(.135,.045,.010,.0042,.13,math.radians(96),(.02,.07,.42),(.02,.06,.4))
    model('cigarette_pack',.205,.10,.006,(90,0,160),.95)
    W,H=1170,2532; loc=(0,-.20,1.75); look=(0,-.035,0); fov=1.08; lamp=(.34,.62,.60)
else:
    sheet('map',.62,.68,.30,-.02,.002,-3,M,curl=.007,seed=2); sheet('pp',.21,.297,-.33,.19,.003,8,PL,curl=.002,seed=4)
    sheet('folder',.44,.33,-.36,.165,.007,2.5,FO,curl=.004,seed=1)
    model('binoculars',.66,-.27,0,(0,0,28)); model('seadogs_compass',.03,-.27,.006,(0,0,20),.9); model('plastic_thermos',-.72,.24,0,(0,0,-30)); model('signal_flashlight',-.71,-.02,0,(90,0,-60),1.05)
    cyl(.36,.02,.010,.0045,.16,math.radians(118),(.55,.02,.015),(.5,.02,.01)); cyl(.42,-.03,.010,.0045,.14,math.radians(96),(.02,.07,.42),(.02,.06,.4)); model('cigarette_pack',.70,.10,.0,(90,0,160),.95)
    W,H=2400,1350; loc=(0,-.22,1.75); look=(0,-.03,0); fov=.86; lamp=(.12,.55,.62)
def light(t,loc,look,e,size,col):
    d=bpy.data.lights.new('l',t); d.energy=e; d.color=col; o=bpy.data.objects.new('l',d); sc.collection.objects.link(o); o.location=loc; o.rotation_euler=(Vector(look)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    if t=='SPOT': d.spot_size=size; d.spot_blend=.85; d.shadow_soft_size=.045
    if t=='AREA': d.size=size
light('SPOT',lamp,(lamp[0]*.25,.08,0),27 if P else 38,math.radians(116),(1,.76,.48)); light('AREA',(-1.2,-1.1,1.1),(0,-.1,0),3.2,.9,(.50,.66,1))
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.35,.45,.6,1); w.node_tree.nodes['Background'].inputs[1].default_value=.05
c=bpy.data.cameras.new('c'); co=bpy.data.objects.new('c',c); sc.collection.objects.link(co); co.location=loc; co.rotation_euler=(Vector(look)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); c.sensor_fit='VERTICAL'; c.angle=2*math.atan(fov/2/1.76); c.dof.use_dof=True; c.dof.focus_distance=1.75; c.dof.aperture_fstop=5.6; sc.camera=co
sc.render.engine='CYCLES'; sc.cycles.samples=smp; sc.cycles.use_denoising=True; sc.render.resolution_x=W; sc.render.resolution_y=H; sc.render.resolution_percentage=pct; sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; sc.view_settings.exposure=.35; sc.render.filepath=out; bpy.ops.render.render(write_still=True)
