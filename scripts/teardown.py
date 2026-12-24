"""The things on the desk in /story/teardown, modelled part by part.

blender -b --factory-startup -P scripts/teardown.py -- <out dir> [names]
npx @gltf-transform/cli meshopt <out dir>/<name>.glb public/story/teardown/<name>.glb --level high

Every part carries `ex` (where it goes when the thing is pulled apart), `spin` and `late`;
src/story/teardown/engine.ts reads them. Units are centimetres, more or less.
"""
import bpy, bmesh, math, sys, os
from mathutils import Vector, Matrix
OUT=sys.argv[sys.argv.index('--')+1]
ONLY=sys.argv[sys.argv.index('--')+2:] 
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    MATS.clear()
MATS={}
C=dict(ink='#22292b',dark='#2f383a',grey='#8b9497',steel='#b9c0c4',light='#e6e6e0',white='#f4f3ee',yellow='#f0bd2a',red='#c93a30',green='#2f7a52',blue='#2f5fa8',brass='#c99a45',wood='#a8703e',amber='#ffb13d',orange='#ee7b2d',copper='#c67a4c',paper='#f6f2e4',mat='#4d6b5c')
def lin(h):
    r=[int(h[i:i+2],16)/255 for i in (1,3,5)]
    return [x/12.92 if x<.04045 else ((x+.055)/1.055)**2.4 for x in r]+[1]
def mat(name,rough=.5,metal=0,alpha=1,label=None):
    key=label or f'{name}_{rough}_{metal}_{alpha}'
    if key in MATS: return MATS[key]
    m=bpy.data.materials.new(key); m.use_nodes=True
    b=m.node_tree.nodes.get('Principled BSDF') or next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value=lin(C.get(name,name)); b.inputs['Roughness'].default_value=rough; b.inputs['Metallic'].default_value=metal
    if alpha<1:
        b.inputs['Alpha'].default_value=alpha
        try: m.surface_render_method='BLENDED'
        except Exception: pass
    MATS[key]=m; return m
def obj(bm,name,m):
    me=bpy.data.meshes.new(name); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free()
    o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o); me.materials.append(m); return o
def apply(o):
    bpy.context.view_layer.objects.active=o
    for ob in bpy.context.selected_objects: ob.select_set(False)
    o.select_set(True)
    for md in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=md.name)
def bevel(o,w,seg=2,ang=38):
    if w<=0: return o
    md=o.modifiers.new('b','BEVEL'); md.width=w; md.segments=seg; md.limit_method='ANGLE'; md.angle_limit=math.radians(ang); md.use_clamp_overlap=True
    apply(o); return o
def rrect(w,d,r,n=6):
    r=min(r,w/2-1e-4,d/2-1e-4); pts=[]
    for cx,cy,a0 in ((w/2-r,d/2-r,0),(-w/2+r,d/2-r,90),(-w/2+r,-d/2+r,180),(w/2-r,-d/2+r,270)):
        for i in range(n+1):
            a=math.radians(a0+90*i/n); pts.append((cx+r*math.cos(a),cy+r*math.sin(a)))
    return pts
def prism(name,pts,h,m,loc=(0,0,0),b=.06,seg=2):
    bm=bmesh.new(); vs=[bm.verts.new((x,y,0)) for x,y in pts]; f=bm.faces.new(vs)
    e=bmesh.ops.extrude_face_region(bm,geom=[f]); bmesh.ops.translate(bm,vec=(0,0,h),verts=[v for v in e['geom'] if isinstance(v,bmesh.types.BMVert)])
    o=obj(bm,name,m); bevel(o,b,seg); o.location=loc; return o
def rbox(name,w,d,h,m,loc=(0,0,0),r=.3,b=.06,seg=2,n=6): return prism(name,rrect(w,d,r,n),h,m,loc,b,seg)
def cyl(name,r,h,m,loc=(0,0,0),b=.04,n=40,r2=None,seg=2):
    bm=bmesh.new(); bmesh.ops.create_cone(bm,cap_ends=True,segments=n,radius1=r,radius2=r if r2 is None else r2,depth=h); bmesh.ops.translate(bm,vec=(0,0,h/2),verts=bm.verts)
    o=obj(bm,name,m); bevel(o,b,seg); o.location=loc; return o
def lathe(name,prof,m,loc=(0,0,0),n=40):
    bm=bmesh.new(); rings=[]
    for r,z in prof: rings.append([bm.verts.new((r*math.cos(2*math.pi*i/n),r*math.sin(2*math.pi*i/n),z)) for i in range(n)])
    for a,b in zip(rings,rings[1:]):
        for i in range(n): bm.faces.new((a[i],a[(i+1)%n],b[(i+1)%n],b[i]))
    bm.faces.new(list(reversed(rings[0]))); bm.faces.new(rings[-1])
    bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5)
    o=obj(bm,name,m); o.location=loc; return o
def cut(o,*cs):
    for c in cs:
        md=o.modifiers.new('x','BOOLEAN'); md.operation='DIFFERENCE'; md.object=c; md.solver='EXACT'; apply(o)
        bpy.data.objects.remove(c,do_unlink=True)
    return o
def freeze(o):
    for ob in bpy.context.selected_objects: ob.select_set(False)
    o.select_set(True); bpy.context.view_layer.objects.active=o
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
def join(name,*os_):
    for o in os_: freeze(o)
    for ob in bpy.context.selected_objects: ob.select_set(False)
    for o in os_: o.select_set(True)
    bpy.context.view_layer.objects.active=os_[0]; bpy.ops.object.join(); os_[0].name=name; return os_[0]
def tube(name,pts,r,m,res=6):
    cu=bpy.data.curves.new(name,'CURVE'); cu.dimensions='3D'; cu.bevel_depth=r; cu.bevel_resolution=res//2; cu.use_fill_caps=True
    s=cu.splines.new('POLY'); s.points.add(len(pts)-1)
    for p,q in zip(s.points,pts): p.co=(*q,1)
    o=bpy.data.objects.new(name,cu); bpy.context.collection.objects.link(o)
    for ob in bpy.context.selected_objects: ob.select_set(False)
    o.select_set(True); bpy.context.view_layer.objects.active=o; bpy.ops.object.convert(target='MESH'); o=bpy.context.active_object; o.data.materials.append(m); return o
def helix(name,r,h,turns,w,m,loc=(0,0,0),n=14): 
    k=int(turns*n); o=tube(name,[(r*math.cos(i/n*2*math.pi),r*math.sin(i/n*2*math.pi),h*i/k) for i in range(k+1)],w,m,4); o.location=loc; return o
def sheet(name,w,d,label,loc=(0,0,0),rough=.35):
    """A flat face with clean UVs: the page draws on it."""
    bm=bmesh.new(); vs=[bm.verts.new(p) for p in ((-w/2,-d/2,0),(w/2,-d/2,0),(w/2,d/2,0),(-w/2,d/2,0))]; f=bm.faces.new(vs); uv=bm.loops.layers.uv.new('UVMap')
    for l,c in zip(f.loops,((0,0),(1,0),(1,1),(0,1))): l[uv].uv=c
    o=obj(bm,name,mat('white',rough,0,1,label)); o.location=loc; return o
def screw(name,loc,ex,m=None,r=.24,h=.9,turn=0):
    m=m or mat('steel',.32,1)
    head=cyl(name,r,.16,m,(0,0,h),.05,24); a=rbox('s',r*1.5,.07,.1,mat('ink',.6),(0,0,h+.1),.01,0); 
    b=rbox('s',.07,r*1.5,.1,mat('ink',.6),(0,0,h+.1),.01,0); sh=cyl('s',r*.5,h,m,(0,0,0),.02,16)
    th=helix('s',r*.52,h*.8,6,.035,m,(0,0,.06),10)
    o=join(name,head,a,b,sh,th); o.location=loc; return part(o,ex,spin=6)
PARTS=[]
def part(o,ex=(0,0,0),spin=0,late=0):
    """ex: where it goes when pulled apart; spin: turns while it comes out."""
    for ob in bpy.context.selected_objects: ob.select_set(False)
    loc=o.location.copy(); rot=o.rotation_euler.copy()
    o.select_set(True); bpy.context.view_layer.objects.active=o
    try: bpy.ops.object.shade_smooth_by_angle(angle=math.radians(34))
    except Exception as e: bpy.ops.object.shade_smooth()
    o['ex']=[float(ex[0]),float(ex[2]),-float(ex[1])]; o['spin']=float(spin); o['late']=float(late); PARTS.append(o); return o
def centre(o,p):
    """Put the origin of a joined part at p, so that it turns about itself."""
    p=Vector(p)-o.location; o.data.transform(Matrix.Translation(-p)); o.location+=p; return o
def export(name):
    for o in bpy.data.objects: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=f'{OUT}/{name}.glb',export_format='GLB',export_extras=True,export_apply=True,export_yup=True,export_tangents=False,export_animations=False,export_materials='EXPORT')
    tri=sum(len(p.vertices)-2 for o in bpy.data.objects if o.type=='MESH' for p in o.data.polygons)
    print('OK',name,len(PARTS),'parts',tri,'tris',os.path.getsize(f'{OUT}/{name}.glb')//1024,'KB')

def chip(w,d,h,loc,m=None,pins=0):
    b=rbox('chip',w,d,h,m or mat('ink',.55),loc,.04,.03,1,2); xs=[b]
    for i in range(pins):
        x=loc[0]-w/2+w*(i+.5)/pins
        for s in (-1,1): xs.append(rbox('pin',w/pins*.45,.16,.08,mat('steel',.3,1),(x,loc[1]+s*(d/2+.06),loc[2]),.01,0,1,1))
    return xs
def smd(cells,z,seed=3):
    out=[]; k=seed
    for (x0,y0,x1,y1,n) in cells:
        for i in range(n):
            k=(k*16807)%2147483647; a=k/2147483647; k=(k*16807)%2147483647; b=k/2147483647
            out.append(rbox('smd',.26,.14,.1,mat(('brass','ink','steel','wood')[k%4],.5),(x0+(x1-x0)*a,y0+(y1-y0)*b,z),.01,.01,1,1))
    return out

def pen():
    # Along x, as if it lay on the desk.
    R=Matrix.Rotation(math.radians(90),4,'Y'); z=.95
    def lay(o,x): o.matrix_world=Matrix.Translation((x,0,z))@R; return o
    bl=mat('blue',.3); st=mat('steel',.22,1)
    part(lay(lathe('tip',[(.1,0),(.16,.05),(.34,1.1),(.52,1.5),(.52,1.8),(.4,1.8),(.4,2.0)],st),-7.5),(-3.4,0,0))
    g=[(.58,0),(.64,.06)]; 
    for i in range(9): g+= [(.64,.2+i*.26),(.58,.25+i*.26),(.58,.33+i*.26),(.64,.38+i*.26)]
    g+=[(.64,2.7),(.58,2.76)]
    part(lay(lathe('grip',g,mat('ink',.75)),-5.7),(-1.2,0,0))
    part(lay(lathe('refill',[(.05,0),(.07,.1),(.12,.5),(.12,.6),(.2,.62),(.2,1.5),(.17,1.5),(.17,8.6),(.2,8.6),(.2,8.8)],mat('brass',.28,1)),-7.4),(0,0,2.6))
    part(lay(helix('spring',.27,1.7,9,.045,st),-6.2),(-1.8,0,2.6))
    b=lathe('barrel',[(.54,0),(.6,.06),(.6,5.2),(.56,5.3),(.56,5.34)],bl); w=cyl('w',.4,8,bl,(0,0,-1),0); cut(b,w); part(lay(b,-2.9),(1.4,0,0))
    part(lay(lathe('ring',[(.56,0),(.64,.04),(.64,.24),(.56,.28)],mat('brass',.25,1)),2.42),(2.6,0,0))
    t=lathe('top',[(.6,0),(.6,2.6),(.52,3.0),(.36,3.1)],bl); w=cyl('w',.26,8,bl,(0,0,-1),0); cut(t,w); part(lay(t,2.72),(4.0,0,0))
    c=join('clip',rbox('clip',3.6,.34,.1,st,(4.0,0,z+.82),.1,.03),rbox('c',.3,.34,.34,st,(5.62,0,z+.54),.08,.03),cyl('c',.13,.2,st,(2.45,0,z+.66),.04,20)); centre(c,(4,0,z+.8)); part(c,(4.0,0,1.9))
    part(lay(lathe('cam',[(.2,0),(.2,.3),(.32,.36),(.32,.8),(.22,.9)],mat('white',.5)),4.6),(3.6,0,-0.0),spin=1)
    part(lay(lathe('button',[(.24,0),(.24,1.0),(.2,1.1),(.1,1.14)],st),5.6),(6.2,0,0))

def multimeter():
    y=mat('yellow',.5); k=mat('ink',.6)
    b=join('back',rbox('back',5.2,8.8,1.0,y,(0,0,0),.7,.16,3),rbox('i',4.5,8.1,.05,k,(0,0,1.0),.5,0)); part(b,(0,0,0))
    part(join('battery',rbox('battery',2.6,1.7,.72,mat('ink',.4),(0,-2.7,1.06),.14,.08),rbox('w',1.0,1.72,.74,mat('orange',.45),(-.8,-2.7,1.05),.1,.07),cyl('t',.22,.18,mat('steel',.3,1),(1.42,-2.35,1.4),.03,20),cyl('t',.3,.18,mat('steel',.3,1),(1.42,-3.0,1.4),.03,6)),(0,-.6,1.5))
    g=mat('green',.45)
    p=[rbox('board',4.4,5.9,.14,g,(0,.95,1.1),.2,.02)]+chip(1.2,1.2,.2,(.9,-.6,1.24),pins=7)+chip(.8,.5,.16,(-1.2,-.9,1.24),pins=4)
    for r in (.55,.85,1.15,1.45): 
        q=cyl('c',r+.07,.03,mat('brass',.3,1),(0,1.0,1.24),0,48); cut(q,cyl('x',r-.04,.2,g,(0,1.0,1.2),0,48)); p.append(q)
    p+=smd([(-2,-1.8,2,-1.2,14),(-2,2.6,2,3.6,10)],1.24); part(join('board',*p),(0,0,3.0))
    part(join('fuse',cyl('fuse',.17,1.1,mat('light',.1,0,.55),(0,0,.12),.02,20),cyl('f',.2,.24,mat('steel',.25,1),(0,0,0),.03,20),cyl('f',.2,.24,mat('steel',.25,1),(0,0,1.1),.03,20)),(0,0,0)); f=PARTS[-1]; f.rotation_euler=(0,math.radians(90),0); f.location=(-1.9,-1.1,1.5); f['ex']=[-1.9,4.4,1.2]
    l=join('lcd',rbox('lcd',3.9,1.9,.2,mat('dark',.5),(0,2.95,1.36),.1,.03),); part(l,(0,0,4.6)); s=sheet('lcdface',3.6,1.6,'face_meter',(0,2.95,1.57)); part(s,(0,0,4.6))
    fr=join('front',rbox('front',5.2,8.8,.9,y,(0,0,1.02),.7,.18,3))
    cut(fr,rbox('x',3.7,1.7,3,y,(0,2.95,0),.15,0),cyl('x',1.62,3,y,(0,.35,0),0,64),*[cyl('x',.3,3,y,(x,-3.3,0),0,28) for x in (-1.5,0,1.5)],rbox('x',4.7,8.2,.62,y,(0,0,.98),.5,0))
    rim=[rbox('h',.7,3.4,1.86,k,(sx*2.5,sy*2.55,.03),.3,.12) for sx in (-1,1) for sy in (-1,1)]
    tick=[rbox('t',.07,.26,.03,k,(2.0*math.sin(a),.35+2.0*math.cos(a),1.915),.01,0,1,1) for a in [math.radians(d) for d in range(-150,151,25)]]
    for t,a in zip(tick,range(-150,151,25)): t.rotation_euler=(0,0,-math.radians(a))
    part(join('front',fr,*tick),(0,0,6.5)); part(join('holster',*rim),(0,0,7.6))
    part(join('jacks',*[j for x,c in ((-1.5,'red'),(0,'ink'),(1.5,'red')) for j in (lathe('j',[(.29,0),(.29,.6),(.16,.6),(.16,.1)],mat(c,.45),(x,-3.3,1.34),28),)]),(0,-.4,5.4))
    d=join('dial',cyl('dial',1.55,.5,k,(0,.35,1.5),.1,56,seg=3),rbox('d',.62,2.7,.42,mat('dark',.5),(0,.35,1.95),.28,.08),rbox('d',.1,.9,.03,mat('white',.4),(0,1.15,2.37),.02,0)); centre(d,(0,.35,1.5)); d.rotation_euler=(0,0,-.6); part(d,(0,0,8.9),spin=.6)
    for i,(x,yy) in enumerate(((-2.0,3.9),(2.0,3.9),(-2.0,-3.9),(2.0,-3.9))): screw(f'screw{i}',(x,yy,1.0),(x*.12,yy*.06,9.6+i*.35),r=.2)
    for i,(c,x) in enumerate((('red',4.3),('ink',5.5))):
        o=join(f'probe{i}',lathe(f'probe{i}',[(.02,0),(.09,.4),(.09,1.6),(.26,1.7),(.4,1.8),(.4,1.95),(.26,2.1),(.3,3.4),(.26,6.0),(.14,6.3)],mat(c,.42),n=28),lathe('p',[(.02,-.02),(.095,.4),(.095,1.5)],mat('steel',.2,1),n=20))
        o.rotation_euler=(math.radians(90),0,math.radians(4-i*7)); o.location=(x,3.6,.42); part(o,(1.0+i*.5,0,0))

def laptop():
    al=mat('steel',.42,.85); k=mat('ink',.55); W,D=11,7.4
    part(rbox('bottom',W,D,.22,al,(0,0,.1),.5,.07,3),(0,0,0))
    part(join('battery',*[rbox('b',2.7,2.2,.24,mat('dark',.5),(-3.1+i*3.1,-2.0,.34),.15,.05) for i in range(3)],*[rbox('l',1.2,.5,.01,mat('light',.6),(-3.1+i*3.1,-2.0,.585),.04,0) for i in range(3)]),(0,-.5,1.5))
    p=[rbox('board',9.6,2.9,.12,mat('green',.45),(0,1.6,.34),.2,.02)]+chip(1.3,1.3,.16,(.2,1.6,.46),mat('steel',.3,1))+chip(1.9,.6,.14,(-2.2,2.3,.46),pins=9)+chip(1.9,.6,.14,(-2.2,1.2,.46),pins=9)+smd([(-4.4,.5,4.4,2.8,26)],.46)
    part(join('board',*p),(0,0,2.9))
    fr=cyl('fan',1.1,.24,k,(3.4,1.6,.48),.04,40); cut(fr,cyl('x',.92,1,k,(3.4,1.6,.56),0,40)); bl=[]
    for i in range(13):
        a=i/13*2*math.pi; q=rbox('v',.62,.05,.16,mat('dark',.5),(3.4+.55*math.cos(a),1.6+.55*math.sin(a),.55),.01,0,1,1); q.rotation_euler=(0,0,a+.5); bl.append(q)
    o=join('fan',fr,cyl('h',.26,.18,mat('steel',.3,1),(3.4,1.6,.55),.03,24),*bl); centre(o,(3.4,1.6,.5)); part(o,(5.2,0,3.4),spin=.5)
    dk=rbox('deck',W,D,.34,al,(0,0,.34),.5,.09,3); cut(dk,rbox('x',9.7,3.6,1,al,(0,1.25,.56),.12,0),rbox('x',W-.5,D-.5,.24,al,(0,0,.3),.4,0)); part(dk,(0,0,5.4))
    ks=[]; rows=[(14,0),(14,.0),(13,0),(12,0)]
    for r,(n,_) in enumerate(rows):
        w=9.5/n
        for i in range(n): ks.append(rbox('k',w-.12,.6,.16,k,(-4.75+w*(i+.5),2.62-r*.72,.62),.09,.04,2,3))
    for x,w in ((-4.1,1.2),(-2.7,1.2),(0,3.9),(2.7,1.2),(4.1,1.2)): ks.append(rbox('k',w,.6,.16,k,(x,2.62-4*.72,.62),.09,.04,2,3))
    part(join('keys',*ks),(0,0,6.6)); part(rbox('pad',3.6,2.1,.06,mat('grey',.35,.7),(0,-2.1,.66),.18,.02),(0,-.4,6.4))
    # The lid stands open: built flat, then turned about the hinge.
    H=Matrix.Translation((0,D/2-.1,.72))@Matrix.Rotation(math.radians(72),4,'X')
    def lid(o):
        bpy.context.view_layer.update()
        o.matrix_world=H@o.matrix_world; return o
    n=H.to_3x3()@Vector((0,0,1)); up=9.2
    def e(k,z=0): return (n.x*k,n.y*k,n.z*k+up+z)
    lb=join('lid',rbox('lid',W,D,.18,al,(0,D/2,-.18),.5,.07,3)); part(lid(lb),e(-2.4))
    pn=rbox('panel',W-.5,D-.5,.08,mat('dark',.4),(0,D/2,.0),.35,.02); part(lid(pn),e(0))
    sc=sheet('screen',W-1.1,D-1.3,'face_laptop',(0,D/2+.05,.1)); part(lid(sc),e(0))
    bz=rbox('bezel',W-.3,D-.3,.07,k,(0,D/2,.1),.42,.03); cut(bz,rbox('x',W-1.1,D-1.3,1,k,(0,D/2+.05,-.3),.1,0)); part(lid(bz),e(2.2))
    part(join('hinge',*[cyl('h',.17,1.3,mat('dark',.4,.6),(0,0,0),.03,20) for _ in range(1)]),(0,0,0)); h=PARTS.pop(); bpy.data.objects.remove(h)
    hs=[]
    for x in (-3.6,3.6):
        q=cyl('h',.19,1.5,mat('dark',.4,.6),(0,0,0),.03,20); q.rotation_euler=(0,math.radians(90),0); q.location=(x-.75,D/2-.1,.72); hs.append(q)
    part(join('hinge',*hs),(0,.6,4.6))
    for i,(x,yy) in enumerate(((-4.9,-3.1),(4.9,-3.1),(-4.9,3.1))): screw(f'screw{i}',(x,yy,-.1),(x*.05,yy*.1,7.4+i*.5),r=.19,h=.8)
    screw('stuck',(4.9,3.1,-.1),(0,0,.34),mat('red',.4,.3,1,'stuck'),r=.27,h=.84)

def board():
    b=mat('blue',.42); st=mat('steel',.28,1); go=mat('brass',.28,1)
    p=rbox('pcb',9,5.6,.22,b,(0,0,.5),.35,.03); cut(p,*[cyl('x',.22,1,b,(x,y,0),0,24) for x in (-4.1,4.1) for y in (-2.4,2.4)])
    tr=[]
    def trace(*pts):
        for (x0,y0),(x1,y1) in zip(pts,pts[1:]):
            L=math.hypot(x1-x0,y1-y0); q=rbox('t',L+.08,.08,.02,go,((x0+x1)/2,(y0+y1)/2,.715),.03,0,1,2); q.rotation_euler=(0,0,math.atan2(y1-y0,x1-x0)); tr.append(q)
    for i in range(6): trace((-.8+i*.32,1.0),(-.8+i*.32,1.4+.12*i),(-1.9+i*.72,2.2))
    for i in range(6): trace((-.8+i*.32,-1.0),(-.8+i*.32,-1.35-.1*i),(-1.9+i*.72,-2.2))
    trace((1.2,.3),(2.4,.3),(3.0,.9)); trace((1.2,-.2),(2.9,-.2),(3.4,.3)); trace((-1.2,.2),(-2.6,.2))
    part(join('pcb',p,*tr,*[cyl('v',.12,.03,go,(x,y,.71),0,16) for x,y in ((3.0,.9),(3.4,.3),(-2.6,.2),(2.0,-1.4),(-2.2,-1.2))]),(0,0,0))
    ch=chip(2.2,2.0,.34,(0,0,.78),pins=9); part(join('chip',*ch,cyl('d',.1,.01,mat('grey',.6),(-.85,.75,1.12),0,16)),(0,0,2.6)); part(sheet('chipface',1.9,1.0,'face_chip',(0,-.1,1.126),.6),(0,0,2.6))
    u=rbox('usb',1.5,1.5,.62,st,(-4.0,0,.74),.1,.04); cut(u,rbox('x',1.6,1.2,.4,st,(-4.3,0,.85),.05,0)); part(join('usb',u,rbox('t',.9,.8,.12,mat('white',.5),(-4.0,0,.98),.02,0)),(-1.6,0,1.5))
    part(join('crystal',rbox('crystal',.55,1.1,.34,st,(-2.1,.9,.74),.26,.06)),(-.5,.4,3.7))
    for i,(x,y) in enumerate(((-2.4,-1.0),(2.3,-1.3))):
        c=join(f'cap{i}',cyl('c',.38,.95,mat('dark',.35),(x,y,.74),.08,32),cyl('c',.36,.04,mat('steel',.25,1),(x,y,1.67),0,32),rbox('c',.2,.06,.8,mat('light',.5),(x,y-.36,.82),.02,0),*[cyl('l',.04,.7,st,(x+s*.14,y,.05),0,10) for s in (-1,1)]); part(c,(0,0,4.6+i*.5))
    for i,y in enumerate((2.3,-2.3)):
        q=[rbox('h',5.2,.5,.6,mat('ink',.6),(0,y,.72),.04,.03,1,2)]+[rbox('p',.12,.12,1.5,go,(-2.36+k*.525,y,.0),.01,.02,1,1) for k in range(10)]; part(join(f'header{i}',*q),(0,(.8 if y>0 else -.8),1.8))
    part(join('reset',rbox('r',.8,.8,.3,st,(3.5,-1.6,.72),.06,.03),cyl('r',.24,.24,mat('red',.4),(3.5,-1.6,1.0),.05,24)),(.6,-.3,3.0))
    r=[lathe('res',[(.14,0),(.2,.06),(.2,.22),(.15,.3),(.15,.78),(.2,.86),(.2,1.02),(.14,1.08)],mat('paper',.5),n=24)]+[cyl('b',.158,.08,mat(c,.5),(0,0,.33+i*.12),0,24) for i,c in enumerate(('red','ink','orange','brass'))]
    o=join('resistor',*r); o.rotation_euler=(0,math.radians(90),0); o.location=(1.7,1.0,.98); freeze(o); w=tube('w',[(1.3,1.0,.1),(1.3,1.0,.98),(3.2,1.0,.98),(3.2,1.0,.1)],.035,st); o=join('resistor',o,w); centre(o,(2.2,1,.9)); part(o,(.2,.2,4.4))
    dome=lathe('led',[(.52,0),(.52,.14),(.44,.14),(.44,.8),(.42,.98),(.34,1.16),(.2,1.27),(.04,1.31)],mat('amber',.18,0,.86,'led'),(3.4,.6,1.5),32); part(dome,(0,0,6.2))
    part(join('ledlegs',*[cyl('l',.045,1.6,st,(3.4+s*.17,.6,0),0,10) for s in (-1,1)],rbox('a',.3,.12,.24,st,(3.32,.6,1.66),.02,.01),rbox('a',.12,.1,.34,st,(3.58,.6,1.62),.02,.01)),(0,0,6.2))

def keypad():
    c=mat('light',.5); k=mat('ink',.6); st=mat('steel',.35,.9); pit=1.62
    pos=[(-4.05+(i%5)*pit,.86 if i<5 else -.76) for i in range(10)]
    b=rbox('case',10.6,4.6,1.1,mat('dark',.5),(0,0,0),.55,.16,3); cut(b,rbox('x',9.9,3.9,1.2,k,(0,0,.25),.35,0)); part(b,(0,0,0))
    part(rbox('foam',9.7,3.7,.16,mat('orange',.95),(0,0,.28),.3,.03),(0,0,1.4))
    p=[rbox('board',9.6,3.6,.14,mat('green',.45),(0,0,.5),.3,.02)]+chip(1.0,1.0,.14,(4.3,-1.0,.64),pins=6)+smd([(-4.5,-1.7,3.2,1.7,16)],.64); part(join('board',*p),(0,0,2.6))
    pl=rbox('plate',9.7,3.7,.12,st,(0,0,1.0),.3,.02); cut(pl,*[rbox('x',1.08,1.08,1,st,(x,y,.6),.05,0,1,1) for x,y in pos],cyl('x',.6,1,st,(4.05,0,.6),0,32)); part(pl,(0,0,4.0))
    part(join('switches',*[q for x,y in pos for q in (rbox('s',1.06,1.06,.62,k,(x,y,.66),.08,.05,2,3),rbox('s',.9,.9,.3,mat('dark',.4),(x,y,1.28),.1,.1,2,3),rbox('s',.4,.14,.36,mat('orange',.4),(x,y,1.5),.02,.01,1,1),rbox('s',.14,.4,.36,mat('orange',.4),(x,y,1.5),.02,.01,1,1))]),(0,0,5.4))
    fr=rbox('frame',10.6,4.6,.5,c,(0,0,1.1),.55,.12,3); cut(fr,rbox('x',8.3,3.4,2,c,(-.81,.05,.6),.22,0),cyl('x',.85,2,c,(4.35,0,.6),0,40)); part(fr,(0,0,7.0))
    for i,(x,y) in enumerate(pos):
        bm=bmesh.new(); lo=rrect(1.5,1.5,.18,4); hi=rrect(1.12,1.12,.2,4); r=[[bm.verts.new((*q,0)) for q in lo],[bm.verts.new((*q,.72)) for q in hi]]; n=len(lo)
        for a in range(n): bm.faces.new((r[0][a],r[0][(a+1)%n],r[1][(a+1)%n],r[1][a]))
        bm.faces.new(r[1]); bm.faces.new(list(reversed(r[0]))); o=obj(bm,f'key{i}',mat('orange' if i==4 else 'white',.55)); bevel(o,.07,3); o.location=(x,y,1.62); part(o,(0,0,8.6+((i*7)%5)*.28),late=.04*i)
        part(sheet(f'keyface{i}',.86,.86,f'face_key{i}',(x,y,2.345),.55),(0,0,8.6+((i*7)%5)*.28),late=.04*i)
    kn=cyl('knob',.78,.95,mat('steel',.3,1),(4.35,0,1.5),.1,48,seg=3); g=[rbox('g',.06,.06,.8,mat('dark',.5),(4.35+.79*math.cos(a),.79*math.sin(a),1.56),.01,0,1,1) for a in [i/28*2*math.pi for i in range(28)]]; o=join('knob',kn,*g,rbox('m',.09,.4,.03,mat('orange',.4),(4.35,.44,2.44),.02,0)); centre(o,(4.35,0,1.5)); part(o,(0,0,9.4),spin=.5)
    for i,(x,y) in enumerate(((-4.95,2.0),(4.95,2.0),(-4.95,-2.0),(4.95,-2.0))): screw(f'screw{i}',(x,y,.75),(x*.06,y*.06,8.6+i*.3),r=.17,h=.8)

def certificate():
    w=mat('wood',.5); W,D=10.4,7.8
    part(join('back',rbox('back',W-.8,D-.8,.14,mat('#8f7a5c',.9),(0,0,.1),.05,.02),rbox('leg',1.5,4.4,.1,mat('dark',.7),(0,-.4,.02),.1,.03)),(0,0,0))
    part(rbox('paper',W-1.0,D-1.0,.03,mat('paper',.8),(0,0,.27),.02,0),(0,0,2.0)); part(sheet('paperface',W-1.0,D-1.0,'face_cert',(0,0,.31),.8),(0,0,2.0))
    m=rbox('mount',W-.9,D-.9,.1,mat('#23405f',.85),(0,0,.33),.03,.02); cut(m,rbox('x',W-2.9,D-2.9,1,w,(0,0,0),.02,0)); part(m,(0,0,4.0))
    part(rbox('glass',W-.85,D-.85,.07,mat('white',.04,0,.16),(0,0,.46),.05,.02),(0,0,5.8))
    fr=[]
    for s,(L,rot,x,y) in enumerate(((W,0,0,-D/2),(D,90,W/2,0),(W,180,0,D/2),(D,270,-W/2,0))):
        bm=bmesh.new(); prof=[(0,0),(0,.62),(.12,.74),(.3,.74),(.42,.62),(.52,.62),(.62,.5),(.62,.3),(.5,.3),(.5,0)]; a=[bm.verts.new((-L/2+p,p,z)) for p,z in prof]; b=[bm.verts.new((L/2-p,p,z)) for p,z in prof]; n=len(prof)
        for i in range(n): bm.faces.new((a[i],a[(i+1)%n],b[(i+1)%n],b[i]))
        bm.faces.new(a); bm.faces.new(list(reversed(b))); o=obj(bm,'f',w); bevel(o,.025,2); o.rotation_euler=(0,0,math.radians(rot)); o.location=(x,y,.06); fr.append(o)
        v=((0,-1.2),(1.2,0),(0,1.2),(-1.2,0))[s]; o.name=f'frame{s}'; part(o,(v[0],v[1],7.4))
    for i,(x,y) in enumerate(((-3,-3.35),(3,-3.35),(-3,3.35),(3,3.35))):
        part(join(f'clip{i}',rbox('c',.4,.9,.06,mat('steel',.3,1),(x,y,.24),.08,.02),cyl('c',.1,.1,mat('dark',.4),(x,y+(.2 if y<0 else -.2),.28),.02,14)),(0,.7*(1 if y>0 else -1),1.0))

def ball():
    R=4.2; bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=1,radius=1); L=(bm.edges[:][0]).calc_length()
    bmesh.ops.bevel(bm,geom=bm.verts[:],offset=L/3,offset_type='OFFSET',segments=1,profile=.5,affect='VERTICES')
    faces=[[v.co.copy() for v in f.verts] for f in bm.faces]; bm.free(); hx=pt=0
    for f in faces:
        cen=sum(f,Vector())/len(f); n=cen.normalized(); q=bmesh.new(); vs=[q.verts.new(cen+(v-cen)*.972) for v in f]; q.faces.new(vs)
        bmesh.ops.poke(q,faces=q.faces[:]); bmesh.ops.subdivide_edges(q,edges=q.edges[:],cuts=4,use_grid_fill=True)
        for v in q.verts: v.co=v.co.normalized()*R
        outer=q.faces[:]; e=bmesh.ops.extrude_face_region(q,geom=outer); 
        for v in [g for g in e['geom'] if isinstance(g,bmesh.types.BMVert)]: v.co*=1.045
        bmesh.ops.recalc_face_normals(q,faces=q.faces); five=len(f)==5
        nm=f'pent{pt}' if five else f'hex{hx}'; pt+=five; hx+=(not five)
        o=obj(q,nm,mat('ink',.5) if five else mat('white',.5)); bevel(o,.07,2,50); c=n*R; centre(o,c); o.location=c+Vector((0,0,R+.25)); part(o,tuple(n*(3.3 if five else 2.5)+Vector((0,0,2.6))))
    s=lathe('bladder',[(max(.02,3.95*math.sin(i/24*math.pi)),-3.95*math.cos(i/24*math.pi)) for i in range(25)],mat('orange',.6),n=48); v=cyl('v',.3,.24,mat('ink',.5),(0,0,3.86),.05,24)
    o=join('bladder',s,v); o.location=(0,0,R+.25); part(o,(0,0,2.6))

def phone():
    W,D=4.9,10.2; al=mat('steel',.3,.95); k=mat('ink',.5)
    b=[rbox('back',W-.1,D-.1,.1,mat('#33504a',.18),(0,0,.1),.75,.04,3,8)]; part(join('back',*b),(0,0,0))
    cm=[rbox('cam',2.1,2.1,.2,k,(-1.1,3.7,.22),.45,.06)]
    for x,y in ((-1.6,4.2),(-.6,4.2),(-1.6,3.2)): cm+=[cyl('l',.4,.1,al,(x,y,.4),.03,32),cyl('l',.3,.13,mat('#101a26',.05),(x,y,.4),.02,32)]
    part(join('camera',*cm),(0,.4,1.7))
    f=rbox('frame',W,D,.52,al,(0,0,.18),.8,.12,3,8); cut(f,rbox('x',W-.5,D-.5,2,al,(0,0,0),.6,0,2,8)); sb=[rbox('s',.1,1.4,.2,al,(W/2,1.4,.34),.04,.03),rbox('s',.1,.8,.2,al,(-W/2,2.2,.34),.04,.03),rbox('s',.1,.8,.2,al,(-W/2,1.2,.34),.04,.03)]; part(join('frame',f,*sb),(0,0,3.0))
    part(join('battery',rbox('battery',2.4,6.0,.26,mat('dark',.5),(-.75,-1.1,.26),.12,.05),rbox('b',1.5,2.6,.01,mat('light',.6),(-.75,-1.1,.525),.06,0)),(-.1,0,4.4))
    p=[rbox('board',1.5,7.2,.12,mat('green',.45),(1.3,.4,.3),.1,.02)]+chip(1.0,1.0,.14,(1.3,2.2,.42),al)+chip(.9,1.2,.14,(1.3,.5,.42))+smd([(.8,-2.8,1.8,-.8,12)],.42); part(join('board',*p),(.3,0,5.4))
    part(join('speaker',rbox('speaker',3.4,.9,.24,k,(0,-4.3,.28),.1,.04),*[cyl('d',.06,.02,al,(-1.2+i*.27,-4.3,.52),0,10) for i in range(10)]),(0,-.5,4.9))
    part(rbox('display',W-.35,D-.35,.08,k,(0,0,.62),.65,.02,2,8),(0,0,7.2)); part(sheet('displayface',W-.7,D-.7,'face_phone',(0,0,.71),.2),(0,0,7.2))
    part(rbox('glass',W-.12,D-.12,.07,mat('white',.03,0,.14),(0,0,.74),.74,.025,2,8),(0,0,9.0))

def counter():
    g=mat('green',.38); st=mat('steel',.25,1); k=mat('ink',.55); S=1.18
    def egg(w,d,n=64): return [(w/2*math.copysign(abs(math.cos(a))**.86,math.cos(a)),d/2*math.copysign(abs(math.sin(a))**.86,math.sin(a))) for a in [i/n*2*math.pi for i in range(n)]]
    lo=prism('lower',egg(6.6,8.0),1.0,g,(0,0,0),.36,5); cut(lo,prism('x',egg(5.9,7.3),1.0,g,(0,0,.4),0)); part(lo,(0,0,0))
    part(join('coin',cyl('coin',1.25,.3,st,(0,-1.5,.42),.05,48),cyl('c',1.05,.02,mat('steel',.45,1),(0,-1.5,.72),0,48)),(0,0,1.5))
    p=[prism('board',egg(5.4,6.8),.14,mat('blue',.45),(0,0,.86),.02,1)]+chip(1.1,1.1,.14,(1.3,-1.9,1.0),pins=6)+smd([(-2,-2.6,.4,-1.6,8)],1.0); part(join('board',*p),(0,0,3.0))
    part(join('dome',lathe('dome',[(.95,0),(.8,.12),(.5,.24),(.05,.3)],mat('brass',.25,1),(0,-.9,1.02),40)),(0,0,4.2)); part(helix('spring',.62,.9,5,.06,st,(0,-.9,1.1)),(0,0,5.2),spin=1)
    part(rbox('lcd',3.9,1.7,.22,mat('dark',.5),(0,1.9,1.04),.16,.04),(0,3.4,5.6)); part(sheet('lcdface',3.6,1.4,'face_counter',(0,1.9,1.27)),(0,3.4,5.6))
    up=prism('upper',egg(6.6,8.0),1.1,g,(0,0,1.0),.42,6); cut(up,prism('x',egg(5.9,7.3),1.0,g,(0,0,.6),0),rbox('x',3.7,1.5,3,g,(0,1.9,.5),.3,0),cyl('x',1.42,3,g,(0,-.9,.5),0,56),cyl('x',.36,3,g,(1.95,-2.5,.5),0,28)); part(up,(0,0,6.9))
    part(join('ring',lathe('ring',[(1.42,0),(1.56,.06),(1.56,.16),(1.42,.2),(1.3,.2),(1.3,0)],st,(0,-.9,2.04),56)),(0,0,8.0))
    part(join('button',cyl('button',1.26,.86,st,(0,-.9,1.62),.16,56,seg=4)),(0,0,9.2)); part(join('reset',cyl('reset',.32,.6,mat('red',.4),(1.95,-2.5,1.62),.07,28)),(.2,-.2,8.8))
    part(join('loop',tube('loop',[(-3.2+.9*math.cos(a),0+1.0*math.sin(a),1.0) for a in [math.radians(d) for d in range(70,291,10)]],.13,st)),(-1.8,0,0))

ALL=dict(pen=pen,multimeter=multimeter,laptop=laptop,board=board,keypad=keypad,certificate=certificate,ball=ball,phone=phone,counter=counter)
for n in (ONLY or ALL):
    reset(); PARTS.clear()
    ALL[n](); export(n)
