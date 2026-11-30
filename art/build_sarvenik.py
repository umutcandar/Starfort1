"""Original articulated plate-armour hero. Run with Blender --background --python.

Blender master is Z up / -Y forward. glTF export converts to Y up / +Z forward.
Every decorative surface is modeled geometry or an original packed PBR texture.
"""
import bpy, math, os, sys, json
from mathutils import Vector

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.dirname(__file__))
from hero_materials import make_materials

OUT = os.path.join(BASE, 'assets', 'models')
os.makedirs(OUT, exist_ok=True)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
M = make_materials(os.path.join(OUT, 'textures'))
PARTS = []

def finish(obj, name, mat='steel', bone='chest', smooth=True):
    obj.name = name
    obj.data.materials.append(M[mat])
    obj['bind_bone'] = bone
    PARTS.append(obj)
    if obj.type == 'MESH' and smooth:
        for poly in obj.data.polygons: poly.use_smooth = True
    return obj

def mesh(name, vertices, faces, mat='steel', bone='chest', smooth=True, uvs=None):
    data=bpy.data.meshes.new(name)
    data.from_pydata(vertices, [], faces); data.update()
    obj=bpy.data.objects.new(name,data); bpy.context.collection.objects.link(obj)
    uv=data.uv_layers.new(name='UVMap')
    for poly in data.polygons:
        for li in poly.loop_indices:
            vi=data.loops[li].vertex_index
            uv.data[li].uv = uvs[vi] if uvs else (vertices[vi][0]*2, vertices[vi][2]*2)
    return finish(obj,name,mat,bone,smooth)

def bevel(obj, width=.004, segments=3):
    modifier=obj.modifiers.new('Forged rounded edges','BEVEL')
    modifier.width=width; modifier.segments=segments
    return obj

def ellipsoid(name, loc, size, mat='steel', bone='chest', seg=32):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=16, location=loc)
    obj=bpy.context.object; obj.scale=size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish(obj,name,mat,bone)

def loft(name, rings, mat='steel', bone='chest', n=32):
    # each ring z, half width, half depth, centre x, centre y
    vertices=[]; uvs=[]; faces=[]
    for r,(z,rx,ry,cx,cy) in enumerate(rings):
        for j in range(n+1):
            a=j*math.tau/n
            vertices.append((cx+rx*math.sin(a),cy-ry*math.cos(a),z))
            uvs.append((j/n, r/(len(rings)-1)))
    for r in range(len(rings)-1):
        for j in range(n):
            i=r*(n+1)+j; faces.append((i,i+1,i+n+2,i+n+1))
    faces.append(tuple(range(n-1,-1,-1)))
    last=(len(rings)-1)*(n+1); faces.append(tuple(last+j for j in range(n)))
    return mesh(name,vertices,faces,mat,bone,True,uvs)

def plate(name, outline, y, bulge=.025, thickness=.012, mat='steel', bone='chest'):
    # Rounded perimeter, distinct raised face, real solid back.
    cx=sum(p[0] for p in outline)/len(outline); cz=sum(p[1] for p in outline)/len(outline)
    vertices=[]; faces=[]
    for scale,depth in [(1,thickness), (1,0), (.95,-.006), (.45,-bulge*.86)]:
        vertices.extend([(cx+(x-cx)*scale,y+depth,cz+(z-cz)*scale) for x,z in outline])
    n=len(outline)
    for row in range(3):
        for j in range(n): faces.append((row*n+j,row*n+(j+1)%n,(row+1)*n+(j+1)%n,(row+1)*n+j))
    vertices.append((cx,y-bulge,cz)); center=len(vertices)-1
    for j in range(n): faces.append((3*n+j,3*n+(j+1)%n,center))
    faces.append(tuple(range(n-1,-1,-1)))
    obj=mesh(name,vertices,faces,mat,bone)
    # Broad forged facets should read as plates, not inflated rounded volumes.
    for polygon in obj.data.polygons:
        if polygon.index >= n*2: polygon.use_smooth=False
    return obj

def line(name, points, radius=.003, mat='gold', bone='chest', cyclic=False):
    data=bpy.data.curves.new(name,'CURVE'); data.dimensions='3D'
    data.resolution_u=8; data.bevel_depth=radius; data.bevel_resolution=2
    spline=data.splines.new('BEZIER'); spline.bezier_points.add(len(points)-1)
    for p,co in zip(spline.bezier_points,points):
        p.co=co; p.handle_left_type=p.handle_right_type='VECTOR' if cyclic else 'AUTO'
    spline.use_cyclic_u=cyclic
    obj=bpy.data.objects.new(name,data); bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active=obj; obj.select_set(True)
    bpy.ops.object.convert(target='MESH'); obj=bpy.context.object; obj.select_set(False)
    return finish(obj,name,mat,bone)

def edge(name, outline, y, mat='gold', bone='chest', radius=.003):
    return line(name,[(x,y,z) for x,z in outline],radius,mat,bone,True)

def cylinder(name,a,b,r,mat='steel',bone='chest',r2=None):
    a=Vector(a); b=Vector(b)
    bpy.ops.mesh.primitive_cone_add(vertices=24,radius1=r,radius2=r if r2 is None else r2,depth=(b-a).length,location=(a+b)/2)
    obj=bpy.context.object; obj.rotation_euler=(b-a).to_track_quat('Z','Y').to_euler()
    return bevel(finish(obj,name,mat,bone),.002,2)

def gem(name,loc,radius=.022,mat='glow',bone='chest'):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1,radius=radius,location=loc)
    obj=bpy.context.object; obj.scale=(.72,.42,1.3)
    return finish(obj,name,mat,bone,False)

def rivet(name,loc,bone='chest'):
    return ellipsoid(name,loc,(.007,.004,.007),'gold',bone,12)

def filigree(name,cx,z,width,height,y,bone='chest'):
    # Deliberate botanical heraldry, separately built curved stems and raised leaves.
    for side in [-1,1]:
        points=[(cx+side*width*u,y-.004*math.sin(u*math.pi),z+height*v) for u,v in [(0,0),(.3,.25),(.85,.55),(.95,.85),(.65,1)]]
        line(name+' scroll',points,.0022,'gold',bone)
        for k in [.35,.62,.82]:
            x=cx+side*width*k; zz=z+height*(k-.04)
            outline=[(x,zz),(x+side*.021,zz+.014),(x+side*.03,zz+.04),(x+side*.005,zz+.026)]
            plate(name+' leaf',outline,y-.006,.003,.002,'gold',bone)

# Underlayers carry connected limb anatomy beneath tailored rigid plates.
loft('Padded gambeson',[(.96,.19,.12,0,0),(1.08,.175,.12,0,0),(1.24,.18,.12,0,0),(1.47,.26,.15,0,0),(1.61,.225,.13,0,0),(1.65,.115,.09,0,0)],'cloth')
loft('Articulated mail waist',[(.91,.20,.14,0,0),(1.08,.19,.13,0,0),(1.23,.17,.12,0,0)],'mail','hips')
loft('Gorget leather seal',[(1.61,.115,.09,0,0),(1.77,.1,.085,0,0)],'mail','neck')

# Breastplate is one shaped convex hull, with nested cuirass lames and trim.
breast=[(-.22,1.59),(-.115,1.65),(0,1.615),(.115,1.65),(.22,1.59),(.255,1.46),(.195,1.34),(.11,1.29),(0,1.245),(-.11,1.29),(-.195,1.34),(-.255,1.46)]
plate('Chased silver breastplate',breast,-.12,.075,.018,'steel')
edge('Cuirass gilded rolled edge',breast,-.126,radius=.004)
plate('Central sternum ridge',[(-.015,1.61),(.015,1.61),(.028,1.44),(0,1.30),(-.028,1.44)],-.197,.014,.005,'gold')
for s in [-1,1]:
    filigree('Cuirass ivy engraving',s*.03,1.36,.13,.18,-.188)
    for x,z in [(s*.2,1.55),(s*.215,1.46),(s*.16,1.36)]: rivet('Cuirass fastener',(x,-.16,z))
gem('Azure heart seal',(0,-.223,1.485),.031)
for i in range(4):
    z=1.30-i*.065; w=.177+i*.007
    outline=[(-w,z+.025),(0,z-.012),(w,z+.025),(w-.012,z-.05),(0,z-.07),(-w+.012,z-.05)]
    plate('Floating abdominal lame %02d'%i,outline,-.137,.03,.012,'darksteel' if i%2 else 'steel','hips')
    line('Abdominal gold piping',[(x,-.17,zz) for x,zz in outline[3:]+outline[:1]],.0024,'gold','hips')

# Backplate and a full cloak with irregular pleats; not a flat image plane.
ellipsoid('Backplate',(0,.08,1.44),(.235,.105,.25),'darksteel')
cloakv=[]; cloakf=[]; cloaku=[]
cols=24; rows=20
for row in range(rows+1):
    t=row/rows; width=.22+.16*t; z=1.62-1.35*t
    for col in range(cols+1):
        u=col/cols; x=(u-.5)*width*2
        yy=.235+.13*t+math.sin(u*math.tau*5+.7*t)*(.014+.035*t)
        zz=z+(.045*math.cos(u*math.tau*3) if row==rows else 0)
        cloakv.append((x,yy,zz)); cloaku.append((u,t))
for r in range(rows):
    for c in range(cols):
        i=r*(cols+1)+c; cloakf.append((i,i+1,i+cols+2,i+cols+1))
cloak=mesh('Heavy midnight cloak',cloakv,cloakf,'cloth','chest',True,cloaku)
solid=cloak.modifiers.new('Tailored cloth thickness','SOLIDIFY'); solid.thickness=.006
for sign in [-1,1]:
    pts=[cloakv[r*(cols+1)+(0 if sign<0 else cols)] for r in range(rows+1)]
    line('Cloak woven border',pts,.004,'gold')

# Neck protection and closed sallet: no simplified toy face.
loft('Rolled steel gorget',[(1.65,.14,.115,0,0),(1.69,.155,.12,0,0),(1.735,.107,.093,0,0)],'steel','neck')
loft('Gorget gold rim',[(1.729,.108,.094,0,0),(1.74,.107,.093,0,0)],'gold','neck')
loft('Forged helmet shell',[(1.71,.087,.09,0,.01),(1.76,.115,.107,0,.008),(1.88,.13,.123,0,.012),(1.98,.115,.11,0,.018),(2.045,.068,.07,0,.023),(2.065,.012,.022,0,.023)],'darksteel','head',40)
visor=[(-.113,1.94),(-.055,1.955),(0,1.93),(.055,1.955),(.113,1.94),(.12,1.845),(.068,1.757),(0,1.73),(-.068,1.757),(-.12,1.845)]
plate('Swept steel visor',visor,-.11,.043,.008,'steel','head')
edge('Visor rolled border',visor,-.113,'gold','head',.0028)
for s in [-1,1]:
    slit=[(s*.012,1.907),(s*.096,1.929),(s*.103,1.914),(s*.016,1.893)]
    plate('Deep eye aperture',slit,-.157,.001,.001,'darksteel','head')
    line('Visor cold inner glow',[(s*.022,-.159,1.901),(s*.087,-.154,1.916)],.0017,'glow','head')
    for k in range(5):
        x=s*(.033+k*.013); zz=1.803+k*.005
        line('Visor breathing cut',[(x,-.15,zz),(x,-.15,zz+.021)],.0022,'darksteel','head')
    ellipsoid('Temple hinge',(s*.124,-.012,1.894),(.014,.027,.027),'gold','head',16)
    filigree('Helmet temple etching',s*.07,1.945,.028,.07,-.096,'head')
plate('Helm nose ridge',[(-.01,1.936),(.01,1.936),(.013,1.82),(0,1.773),(-.013,1.82)],-.163,.006,.003,'gold','head')
crest=[(-.022,1.995),(-.032,2.07),(0,2.18),(.032,2.07),(.022,1.995)]
plate('Crown blade',crest,-.028,.018,.03,'gold','head')
gem('Crown sapphire',(0,-.053,2.055),.017,'glow','head')

# Adult-proportioned legs: tapered cuisses, floating knee cops, greaves and sabatons.
for sign,side in [(-1,'R'),(1,'L')]:
    x=sign*.135; thigh='thigh.'+side; shin='shin.'+side; foot='foot.'+side
    loft('Quilted thigh '+side,[(.56,.086,.089,x,-.005),(.85,.11,.10,x,0),(1.04,.105,.095,x,0)],'mail',thigh)
    loft('Rear calf '+side,[(.15,.06,.065,x,.015),(.40,.083,.08,x,.02),(.59,.079,.081,x,0)],'leather',shin)
    outline=[(x-.085,1.0),(x+.085,1.0),(x+.09,.86),(x+.066,.64),(x,.60),(x-.066,.64),(x-.09,.86)]
    plate('Sculpted cuisse '+side,outline,-.075,.043,.012,'darksteel',thigh)
    edge('Cuisse rolled rim '+side,outline,-.08,'gold',thigh,.0028)
    filigree('Thigh decoration '+side,x,.7,.05,.2,-.115,thigh)
    for i in range(3):
        z=.98-i*.065
        plate('Hip hanging lame '+side+str(i),[(x-.11,z+.025),(x+.11,z+.025),(x+.094,z-.075),(x,z-.10),(x-.094,z-.075)],-.12,.025,.008,'steel',thigh)
    knee=[(x-.09,.64),(x,.68),(x+.09,.64),(x+.11,.57),(x+.065,.51),(x,.49),(x-.065,.51),(x-.11,.57)]
    plate('Articulated kneecap '+side,knee,-.086,.052,.013,'steel',shin)
    edge('Knee trim '+side,knee,-.09,'gold',shin,.003)
    gem('Knee setting '+side,(x,-.145,.585),.013,'glow',shin)
    outline=[(x-.072,.50),(x,.53),(x+.072,.50),(x+.066,.19),(x+.04,.13),(x-.04,.13),(x-.066,.19)]
    plate('Fluted greave '+side,outline,-.065,.04,.015,'steel',shin)
    edge('Greave trim '+side,outline,-.07,'gold',shin,.0028)
    for off in [-.035,0,.035]: line('Greave flute '+side,[(x+off,-.107,.2),(x+off*.8,-.11,.37),(x+off,-.091,.49)],.0022,'gold',shin)
    ellipsoid('Leather boot '+side,(x,-.07,.093),(.083,.16,.075),'leather',foot)
    for k in range(5):
        y=-.18+k*.055; z=.1+k*.009
        ellipsoid('Sabatons joint '+side+str(k),(x,y,z),(.086,.041,.045),'steel',foot,24)
        line('Sabatons seam '+side+str(k),[(x-.075,y-.025,z),(x,y-.037,z+.041),(x+.075,y-.025,z)],.0018,'gold',foot)

# Waist girdle, skirt panels and hanging heraldic cloth.
loft('Sword girdle',[(1.025,.204,.148,0,0),(1.079,.202,.146,0,0)],'leather','hips')
plate('Belt buckle',[(-.039,1.078),(.039,1.078),(.039,1.027),(-.039,1.027)],-.153,.009,.008,'gold','hips')
gem('Buckle stone',(0,-.171,1.053),.013,'glow','hips')
for s in [-1,1]:
    outline=[(s*.025,1.02),(s*.125,1.02),(s*.15,.65),(s*.09,.54),(s*.035,.60)]
    obj=plate('Divided heraldic tabard',outline,-.167,.01,.004,'cloth','hips')
    edge('Tabard embroidered edge',outline,-.177,'gold','hips',.0026)
    filigree('Tabard vine',s*.075,.7,.025,.2,-.181,'hips')

# Arms, shoulder guards, vambraces, individually articulated fingers.
for sign,side in [(-1,'R'),(1,'L')]:
    upper='upper_arm.'+side; fore='forearm.'+side; hand='hand.'+side
    shoulder=(sign*.29,0,1.58); elbow=(sign*.405,-.015,1.27); wrist=(sign*.455,-.08,1.045)
    cylinder('Mail upper arm '+side,shoulder,elbow,.077,'mail',upper,.068)
    cylinder('Leather forearm '+side,elbow,wrist,.064,'leather',fore,.047)
    # Lamellar pauldron shells grow from the shoulder and overlap, with asymmetric ornamental ridges.
    for k in range(3):
        x=sign*(.29+.045*k); z=1.64-.065*k
        outline=[(x-sign*.10,z+.04),(x+sign*.055,z+.055),(x+sign*.155,z-.035),(x+sign*.10,z-.105),(x-sign*.07,z-.08)]
        plate('Overlapping pauldron '+side+str(k),outline,-.055,.076,.015,'steel' if k!=1 else 'darksteel',upper)
        edge('Shoulder gold edging '+side+str(k),outline,-.06,'gold',upper,.0032)
        for p in [outline[0],outline[2]]: rivet('Pauldron rivet',(p[0],-.067,p[1]),upper)
    filigree('Shoulder heraldry '+side,sign*.31,1.565,.06,.09,-.133,upper)
    for k in range(2):
        outline=[(sign*(.34+k*.065),1.64-k*.045),(sign*(.37+k*.07),1.765-k*.04),(sign*(.445+k*.07),1.615-k*.05)]
        plate('Swept shoulder fin '+side+str(k),outline,.015,.016,.028,'gold',upper)
    x=sign*.39
    outline=[(x-.056,1.46),(x+.056,1.46),(x+.062,1.29),(x,1.245),(x-.062,1.29)]
    plate('Rerebrace '+side,outline,-.08,.035,.014,'steel',upper)
    x=sign*.407
    ellipsoid('Elbow cop '+side,(x,-.017,1.267),(.08,.075,.08),'darksteel',fore)
    plate('Elbow flared fan '+side,[(x-sign*.02,1.31),(x+sign*.13,1.33),(x+sign*.09,1.22),(x,1.22)],-.031,.021,.012,'steel',fore)
    x=sign*.44
    outline=[(x-.057,1.24),(x+.057,1.24),(x+.052,1.05),(x,1.015),(x-.052,1.05)]
    plate('Tapered vambrace '+side,outline,-.095,.03,.014,'steel',fore)
    edge('Vambrace trim '+side,outline,-.1,'gold',fore,.0028)
    filigree('Vambrace engraving '+side,x,1.07,.025,.12,-.13,fore)
    palm=(sign*.455,-.085,1.015)
    ellipsoid('Gauntlet palm '+side,palm,(.052,.042,.067),'leather',hand)
    for j in range(4):
        xx=palm[0]+(j-1.5)*.024
        for k in range(3):
            zz=1.026-k*.025; yy=-.116-(.005 if k==1 else 0)
            ellipsoid('Articulated gauntlet finger '+side,(xx,yy,zz),(.011,.014,.018),'steel',hand,12)
    ellipsoid('Thumb armour '+side,(palm[0]-sign*.055,-.1,1.014),(.017,.028,.032),'steel',hand,16)

# Longsword, forged as an actual diamond cross section with gilded fuller.
sx=-.455; sy=-.15
cylinder('Sword leather grip',(sx,sy,.91),(sx,sy,1.075),.023,'leather','hand.R')
for k in range(9):
    z=.924+k*.017
    line('Grip spiral',[(sx+.024*math.sin(a),sy+.024*math.cos(a),z+a/math.tau*.014) for a in [i*math.tau/16 for i in range(17)]],.0018,'gold','hand.R')
ellipsoid('Sword pommel',(sx,sy,1.102),(.032,.025,.039),'gold','hand.R')
gem('Pommel sapphire',(sx,sy-.027,1.106),.015,'glow','hand.R')
line('Swept quillons',[(sx-.13,sy,.86),(sx-.085,sy,.9),(sx,sy,.905),(sx+.085,sy,.9),(sx+.13,sy,.86)],.017,'gold','hand.R')
vertices=[(sx-.044,sy,.884),(sx,sy-.018,.884),(sx+.044,sy,.884),(sx,sy+.018,.884),
          (sx-.033,sy,.26),(sx,sy-.012,.26),(sx+.033,sy,.26),(sx,sy+.012,.26),(sx,sy,.12)]
faces=[(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,8),(5,6,8),(6,7,8),(7,4,8),(3,2,1,0)]
mesh('Tempered diamond-section blade',vertices,faces,'steel','hand.R',False)
line('Blade etched fuller',[(sx,sy-.019,.86),(sx,sy-.016,.6),(sx,sy-.013,.29)],.0015,'gold','hand.R')
for k in range(5):
    z=.78-k*.072
    plate('Blade seal engraving',[(sx-.008,z),(sx,z+.012),(sx+.008,z),(sx,z-.012)],sy-.019,.001,.001,'gold','hand.R')

# Tall convex kite shield with a separate rim, braces, heraldic sculpture and rivets.
sx=.525; sy=-.235
shield=[(sx-.205,1.405),(sx-.12,1.49),(sx+.12,1.49),(sx+.205,1.405),(sx+.18,1.13),(sx+.11,.86),(sx,.73),(sx-.11,.86),(sx-.18,1.13)]
plate('Forged convex kite shield',shield,sy,.085,.03,'darksteel','hand.L')
edge('Shield cast bronze rim',shield,sy-.006,'gold','hand.L',.009)
inner=[(sx+(x-sx)*.9,1.16+(z-1.16)*.9) for x,z in shield]
edge('Shield silver inner rim',inner,sy-.027,'steel','hand.L',.003)
for x,z in inner: rivet('Shield perimeter rivet',(x,sy-.033,z),'hand.L')
for s in [-1,1]: filigree('Shield carved ivy',sx,1.02,.115,.35,sy-.083,'hand.L')
glyph=[(sx,1.415),(sx+.034,1.306),(sx+.088,1.254),(sx+.04,1.225),(sx+.029,1.12),(sx,1.055),(sx-.029,1.12),(sx-.04,1.225),(sx-.088,1.254),(sx-.034,1.306)]
plate('Original sentry crest',glyph,sy-.09,.014,.01,'gold','hand.L')
gem('Shield blue centerpiece',(sx,sy-.112,1.265),.035,'glow','hand.L')
cylinder('Shield handle',(.435,-.14,.96),(.435,-.14,1.13),.024,'leather','hand.L')

# Apply constructive modifiers and make compact material batches with exact rigid bone weights.
for obj in PARTS:
    bpy.ops.object.select_all(action='DESELECT'); obj.select_set(True); bpy.context.view_layer.objects.active=obj
    for modifier in list(obj.modifiers): bpy.ops.object.modifier_apply(modifier=modifier.name)
    group=obj.vertex_groups.new(name=obj['bind_bone']); group.add(list(range(len(obj.data.vertices))),1,'REPLACE')

bpy.ops.object.select_all(action='DESELECT')
for obj in PARTS: obj.select_set(True)
bpy.context.view_layer.objects.active=PARTS[0]
bpy.ops.object.join(); body=bpy.context.object; body.name='Sarvenik • crafted armour'
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)

arm=bpy.data.armatures.new('Sarvenik skeleton'); rig=bpy.data.objects.new('Sarvenik',arm)
bpy.context.collection.objects.link(rig); bpy.context.view_layer.objects.active=rig
bpy.ops.object.select_all(action='DESELECT'); rig.select_set(True); bpy.ops.object.mode_set(mode='EDIT')
def bone(name,head,tail,parent=None):
    b=arm.edit_bones.new(name); b.head=head; b.tail=tail
    if parent: b.parent=arm.edit_bones[parent]
    return b
bone('root',(0,0,0),(0,0,.2))
bone('hips',(0,0,.95),(0,0,1.18),'root')
bone('chest',(0,0,1.18),(0,0,1.64),'hips')
bone('neck',(0,0,1.64),(0,0,1.77),'chest')
bone('head',(0,0,1.77),(0,0,2.08),'neck')
for s,side in [(-1,'R'),(1,'L')]:
    bone('upper_arm.'+side,(s*.29,0,1.58),(s*.405,-.015,1.27),'chest')
    bone('forearm.'+side,(s*.405,-.015,1.27),(s*.455,-.08,1.045),'upper_arm.'+side)
    bone('hand.'+side,(s*.455,-.08,1.045),(s*.455,-.08,.98),'forearm.'+side)
    bone('thigh.'+side,(s*.135,0,1.03),(s*.135,0,.58),'hips')
    bone('shin.'+side,(s*.135,0,.58),(s*.135,.015,.15),'thigh.'+side)
    bone('foot.'+side,(s*.135,.015,.15),(s*.135,-.19,.08),'shin.'+side)
bpy.ops.object.mode_set(mode='OBJECT')
body.parent=rig; modifier=body.modifiers.new('Animated armour joints','ARMATURE'); modifier.object=rig
for p in rig.pose.bones: p.rotation_mode='XYZ'

scene=bpy.context.scene; scene.render.fps=30
rig.animation_data_create()
def keyframe(frame,rotations):
    for p in rig.pose.bones:
        p.rotation_euler=tuple(math.radians(v) for v in rotations.get(p.name,(0,0,0)))
        p.keyframe_insert(data_path='rotation_euler',frame=frame,group=p.name)

def action(name,frames):
    rig.animation_data.action=bpy.data.actions.new(name)
    for f,pose in frames: keyframe(f,pose)
    act=rig.animation_data.action
    track=rig.animation_data.nla_tracks.new(); track.name=name
    strip=track.strips.new(name,1,act); strip.name=name; track.mute=True
    rig.animation_data.action=None

action('Idle',[(1,{}),(40,{'chest':(1.5,0,0),'head':(0,0,2),'upper_arm.R':(0,1,0),'upper_arm.L':(0,-1,0)}),(80,{})])
action('Attack',[(1,{}),(8,{'chest':(0,-9,-13),'upper_arm.R':(-72,-16,-28),'forearm.R':(-24,0,0),'head':(0,0,10)}),(15,{'chest':(6,11,20),'upper_arm.R':(-32,34,20),'forearm.R':(-18,0,0),'upper_arm.L':(-14,0,5)}),(25,{'chest':(2,0,7),'upper_arm.R':(-10,0,9)}),(34,{})])
action('Guard',[(1,{}),(9,{'upper_arm.L':(-27,-18,-15),'forearm.L':(-45,0,0),'hand.L':(67,0,0),'chest':(4,0,-5),'head':(5,0,2),'upper_arm.R':(-20,0,0)}),(22,{'upper_arm.L':(-29,-18,-15),'forearm.L':(-46,0,0),'hand.L':(69,0,0),'chest':(5,0,-5),'head':(6,0,2),'upper_arm.R':(-20,0,0)}),(34,{})])
# Natural movement clips for the next exported battle asset.
action('Walk',[(1,{}),(7,{'thigh.R':(24,0,0),'shin.R':(-23,0,0),'thigh.L':(-19,0,0),'upper_arm.L':(8,0,0),'upper_arm.R':(-8,0,0)}),(13,{}),(19,{'thigh.L':(24,0,0),'shin.L':(-23,0,0),'thigh.R':(-19,0,0),'upper_arm.R':(8,0,0),'upper_arm.L':(-8,0,0)}),(25,{})])
action('Hit',[(1,{}),(5,{'chest':(-11,0,5),'head':(-8,0,0),'upper_arm.L':(8,0,-9),'thigh.R':(7,0,0)}),(12,{'chest':(-3,0,1)}),(18,{})])
action('Defeat',[(1,{}),(8,{'chest':(14,0,-8),'thigh.R':(-20,0,0),'shin.R':(34,0,0)}),(18,{'chest':(35,0,-15),'thigh.R':(-38,0,0),'shin.R':(67,0,0),'thigh.L':(-20,0,0),'shin.L':(35,0,0),'head':(20,0,0)}),(30,{'root':(0,-68,0),'chest':(18,0,-15),'head':(20,0,0),'thigh.R':(-20,0,0),'shin.R':(24,0,0)})])
scene.frame_start=1; scene.frame_end=80; scene.frame_set(1)
for p in rig.pose.bones: p.rotation_euler=(0,0,0)

# Export the character alone; studio remains in the editable Blender master.
bpy.ops.object.select_all(action='DESELECT'); rig.select_set(True); body.select_set(True); bpy.context.view_layer.objects.active=rig
export_kw=dict(filepath=os.path.join(OUT,'sarvenik.glb'),export_format='GLB',use_selection=True,export_animations=True,export_skins=True,export_yup=True,export_apply=False,export_force_sampling=True,export_image_format='JPEG',export_image_quality=90)
props=bpy.ops.export_scene.gltf.get_rna_type().properties
if 'export_animation_mode' in props: export_kw['export_animation_mode']='ACTIONS'
if 'export_anim_single_armature' in props: export_kw['export_anim_single_armature']=True
bpy.ops.export_scene.gltf(**export_kw)

# Deliberate studio scene, also used to inspect the finished asset from a second angle.
floor=bpy.data.materials.new('Studio blue charcoal'); floor.diffuse_color=(.019,.027,.046,1); floor.use_nodes=True
floor.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.019,.027,.046,1)
floor.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.68
bpy.ops.mesh.primitive_cylinder_add(vertices=96,radius=.79,depth=.09,location=(0,0,-.027))
podium=bpy.context.object; podium.name='Presentation plinth'; podium.data.materials.append(floor); bevel(podium,.018,4)
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.076)); bpy.context.object.data.materials.append(floor)
world=scene.world or bpy.data.worlds.new('Studio'); scene.world=world; world.use_nodes=True
world.node_tree.nodes['Background'].inputs['Color'].default_value=(.09,.13,.22,1)
world.node_tree.nodes['Background'].inputs['Strength'].default_value=.45
def area(name,loc,power,color,size,target=(0,0,1.1)):
    data=bpy.data.lights.new(name,'AREA'); data.energy=power; data.color=color; data.shape='DISK'; data.size=size
    obj=bpy.data.objects.new(name,data); bpy.context.collection.objects.link(obj); obj.location=loc
    obj.rotation_euler=(Vector(target)-obj.location).to_track_quat('-Z','Y').to_euler()
area('Warm portrait key',(-3,-4,5),1000,(1,.86,.68),4)
area('Silver-blue rim',(3,2,3.8),1400,(.45,.66,1),3)
area('Frontal softbox',(1,-4,2.4),550,(.8,.88,1),3)
area('Top armour strip',(-1,1,5),1000,(1,.76,.42),2)
data=bpy.data.cameras.new('Hero camera'); camera=bpy.data.objects.new('Hero camera',data); bpy.context.collection.objects.link(camera); scene.camera=camera
camera.location=(3,-6.7,3); camera.rotation_euler=(Vector((0,0,1.06))-camera.location).to_track_quat('-Z','Y').to_euler(); data.type='ORTHO'; data.ortho_scale=2.85
scene.render.engine='CYCLES'; scene.cycles.samples=48
scene.cycles.use_denoising=True
scene.render.resolution_x=1000; scene.render.resolution_y=1200; scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG'; scene.render.film_transparent=False
scene.view_settings.view_transform='AgX'
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT,'sarvenik.blend'))
scene.render.filepath=os.path.join(OUT,'sarvenik-preview.png'); bpy.ops.render.render(write_still=True)
camera.location=(-3,5.8,2.7); camera.rotation_euler=(Vector((0,0,1.08))-camera.location).to_track_quat('-Z','Y').to_euler()
scene.render.resolution_x=800; scene.render.resolution_y=1000
scene.render.filepath=os.path.join(OUT,'sarvenik-rear.png'); bpy.ops.render.render(write_still=True)
print('SARVENIK_COMPLETE',json.dumps({'vertices':len(body.data.vertices),'polygons':len(body.data.polygons),'bones':len(arm.bones),'materials':len(body.data.materials),'glb':os.path.getsize(os.path.join(OUT,'sarvenik.glb'))}))
