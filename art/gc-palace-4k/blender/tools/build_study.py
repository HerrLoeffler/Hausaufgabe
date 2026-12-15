"""GradeCrew · Glasshouse. Run with blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P tools/build_study.py"""
import bpy, math, random, os
from math import sin,cos,pi
from mathutils import Vector
from pathlib import Path
out=Path(__file__).resolve().parents[1]
s=bpy.data.scenes.new("GC Glasshouse")
s.frame_start,s.frame_end=1,480
s.render.fps=24
s.render.resolution_x,s.render.resolution_y,s.render.resolution_percentage=3840,2160,100
s.render.filepath="//film/GradeCrew-"
try:
    s.render.engine='CYCLES'
    s.cycles.samples=6
    s.cycles.use_denoising=True
except TypeError: pass
s.world=bpy.data.worlds.new("Glasshouse • sky")
s.world.use_nodes=True
bg=next(n for n in s.world.node_tree.nodes if n.type=='BACKGROUND')
bg.inputs[0].default_value=(.63,.84,1.,1.)
bg.inputs[1].default_value=.86
def mat(name,rgb,m=0,r=.38):
    a=bpy.data.materials.new(name)
    a.use_nodes=True
    p=next(n for n in a.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    p.inputs["Base Color"].default_value=a.diffuse_color=(*rgb,1)
    p.inputs["Metallic"].default_value=m
    p.inputs["Roughness"].default_value=r
    return a
green=mat('Verdigris',(.014,.117,.127),.24)
gold=mat('Brushed brass',(.96,.54,.127),.58,.22)
cream=mat('Ivory',(.978,.858,.635))
blue=mat('Sea glass',(.257,.58,.565),.14,.28)
ink=mat('Shadow',(.008,.04,.055))
white=mat('Porcelain',(1,.981,.913))
coral=mat('Coral',(.955,.078,.046))
peach=mat('Origami', (1,.327,.15))
leaves=[mat('Sage',(.149,.423,.216)), mat('Emerald',(.02,.245,.164)),mat('Mint',(.245,.611,.321))]
def obj(name,data,material=None,at=(0,0,0)):
    o=bpy.data.objects.new(name,data)
    s.collection.objects.link(o)
    o.location=at
    if material: data.materials.append(material)
    return o
def mesh(name,v,f,ma):
    d=bpy.data.meshes.new(name)
    d.from_pydata(v,[],f)
    d.update()
    return obj(name,d,ma)
def line(a,b,rad,ma,name='Ironwork'):
    d=bpy.data.curves.new(name,'CURVE')
    d.dimensions='3D'
    d.bevel_depth=rad
    d.bevel_resolution=1
    d.use_fill_caps=True
    sp=d.splines.new('POLY')
    pts=a if b is None else [a,b]
    sp.points.add(len(pts)-1)
    for p,q in zip(sp.points,pts):p.co=(*q,1.)
    return obj(name,d,ma)
def box(x,y,z,w,l,h,ma,name='Panel',bev=0):
    v=[(x+i*w/2,y+j*l/2,z+k*h/2) for k in (-1,1) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    o=mesh(name,v,[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],ma)
    if bev:
        md=o.modifiers.new('Rounded edges','BEVEL')
        md.width=bev
        md.segments=4
    return o
def word(t,y,z,sz,ma):
    d=bpy.data.curves.new(t,'FONT')
    d.body=t
    d.align_x='CENTER'
    d.align_y='CENTER'
    d.size=sz
    d.extrude=.013
    d.bevel_depth=.003
    o=obj(t,d,ma,(0,y,z))
    o.rotation_euler.x=pi/2
    return o
for j in range(-10,45):
    for i in range(-6,6):
        box((i+.5)*1.7,j*1.7,-.064,1.694,1.694,.123,cream if (i+j)%2 else blue,'Mosaic')
for side in [-1,1]:
    for x,w,ma in [(3.3,.14,gold),(3.5,.15,green),(5.5,.19,gold),(8,3,green)]:
        box(x*side,26,.004,w,84,.012,ma,'Gallery')
    for z in [1.05,4.61,4.94,5.08]:
        line((side*6,-15,z),(side*6,67,z),.072,gold if z in (1.05,5.08) else green)
glass=mat("Glazing",(.35,.76,.9),.09,.12)
tree=glass.node_tree
p=next(n for n in tree.nodes if n.type=='BSDF_PRINCIPLED')
outnode=next(n for n in tree.nodes if n.type=='OUTPUT_MATERIAL')
mix=tree.nodes.new('ShaderNodeMixShader')
trans=tree.nodes.new('ShaderNodeBsdfTransparent')
mix.inputs[0].default_value=.074
tree.links.new(trans.outputs[0],mix.inputs[1])
tree.links.new(p.outputs[0],mix.inputs[2])
tree.links.new(mix.outputs[0],outnode.inputs['Surface'])
mesh('Glazed canopy',[(6.015*cos(i*pi/24),yy,5+5.015*sin(i*pi/24)) for i in range(25) for yy in (-15,66)],[(i,i+2,i+3,i+1) for i in range(0,48,2)],glass)
for i in range(25):
    a=pi*i/24
    x,z=6*cos(a),5+5*sin(a)
    line((x,-15,z),(x,66,z),.058 if i%4==0 else .024,green if i%4==0 else gold)
for y in range(-15,67,3):
    for d,ma,r in [(0,green,.096),(.28,gold,.045)]:
        line([((6-d)*cos(i*pi/48),y,5+(5-d)*sin(i*pi/48)) for i in range(49)],None,r,ma,'Vault')
    for i in range(24):
        a,b=i*pi/24,(i+.5)*pi/24
        line((6*cos(a),y,5+5*sin(a)),(5.72*cos(b),y,5+4.72*sin(b)),.024,green)
    for side in (-1,1):
        x=6*side
        line((x,y,0),(x,y,5),.142,green,'Colonnade')
        for z,r,h,ma in [(.4,.33,.8,green),(.86,.29,.12,gold),(1,.19,.04,gold),(4.65,.24,.1,gold),(4.9,.35,.32,green),(5.1,.37,.075,gold)]:
            line((x,y,z-h/2),(x,y,z+h/2),r,ma,'Capital')
        line([(x,y+1.5+1.5*cos(i*pi/20),3.12+1.5*sin(i*pi/20)) for i in range(21)],None,.073,green,'Arcade')
        for z in (0.25,4.9):
            line((x,y,z),(side*10,y,z),.094,green)
rng=random.Random(67)
for y in range(-10,65,6):
    for side in (-1,1):
        x=4.8*side
        line((x,y,0),(x,y,.77),.46,cream,'Planter')
        line((x,y,.71),(x,y,.81),.50,gold,'Lip')
        for k in range(19):
            a=k*2.399
            h=rng.uniform(1,2.1)
            w=rng.uniform(.36,1.3)
            v=[]
            for j in range(10):
                t=j/9
                for d in (-1,0,1):
                    q=.18*d*sin(t*pi)
                    v.append((x+w*t*cos(a)-q*sin(a),y+w*t*sin(a)+q*cos(a),.78+h*t*(1.9-t)-w*.68*t**3-.08*abs(d)*sin(t*pi)))
            mesh('Fern',v,[(i,i+3,i+4,i+1) for i in range(27) if i%3!=2],leaves[k%3])
for y,t,u in [(0,'GradeCrew','DIGITALE LEISTUNGSNACHWEISE'),(12,'Remy','PROBE ERSTELLEN'),(24,'Live','KLASSE 7a'),(36,'Wilma','KORREKTUR'),(48,'GradeCrew','GRADECREW.DE')]:
    for x in (-2.62,2.62):
        line((x,y,5.6),(x,y,9.52),.027,gold)
    box(0,y,5.13,7.26,.23,2.1,gold,t,.09)
    box(0,y-.12,5.13,7.11,.1,1.95,ink,t,.045)
    word(t,y-.21,5.38,1.06,white)
    word(u,y-.21,4.59,.271,gold)
    s.timeline_markers.new(t,frame=1+y*8)
sun=obj('Golden hour',bpy.data.lights.new('Sun','SUN'))
sun.data.energy=3.1
sun.data.color=(1,.805,.57)
sun.data.angle=.11
sun.rotation_euler=Vector((.85,-.37,-1)).to_track_quat('-Z','Y').to_euler()
plane=mesh('GradeCrew • paper plane',[(0,1.26,.055),(-.98,-.73,.27),(-.105,-.57,.01),(0,-.8,-.275),(.105,-.57,.01),(.98,-.73,.27)],[(0,1,2),(0,2,3),(0,3,4),(0,4,5)],coral)
plane.data.materials.append(peach)
for i in [1,3]: plane.data.polygons[i].material_index=1
plane.modifiers.new('Paper thickness','SOLIDIFY').thickness=.011
cam=obj('Travelling',bpy.data.cameras.new('Glasshouse 30mm'))
s.camera=cam
cam.data.lens=30
cam.data.clip_end=160
for f in range(1,481):
    t=(f-1)/24
    u=t%4
    y=-11.6+3*t-1.46*sin(u*pi/2) if t<16 else 36.4+2.8*(1-math.exp(-(t-16)/1.72))
    cam.location=(.39*sin(.81*t),y,2.79+.09*cos(1.38*t))
    cam.rotation_euler=Vector((-.038*sin(.81*t),1,.164+.026*cos(1.34*t))).to_track_quat('-Z','Y').to_euler()
    plane.location=(1.23*sin(1.41*t+.45),y+5.65+.32*cos(.71*t),2.45+.165*sin(2.42*t))
    plane.rotation_euler=(-.115+.08*cos(2.42*t),.33*sin(1.41*t+.45),-.38*cos(1.41*t+.45))
    for ob in (cam,plane):
        for key in ('location','rotation_euler'): ob.keyframe_insert(data_path=key,frame=f)
# Distant landscape and pendant fittings
for side in [-1,1]:
    for k in range(3):
        verts=[]
        for i in range(90):
            a=i*.41+side*1.9+k*3
            x=side*(12+k*6)
            verts.extend([(x,i*1.5-25,-2),(x,i*1.5-25,1.35+k*1.7+.51*sin(a)+.57*sin(.38*a))])
        mesh('Hills',verts,[(i,i+1,i+3,i+2) for i in range(0,178,2)],mat('Misty sage',[(.10,.32,.23),(.24,.53,.4),(.42,.65,.57)][k]))
    for y0 in range(-9,60,6):
        x=4.39*side
        line((x,y0,4.0),(x,y0,8.52),.022,green,'Pendant')
        line((x,y0,4.18),(x,y0,4.3),.295,gold,'Lamp')
        line((x,y0,3.69),(x,y0,4.18),.21,white,'Lamp')
        line((x,y0,3.60),(x,y0,3.69),.25,gold,'Lamp')
        for q in (-1,1):
            line((x+q*.19,y0,3.65),(x+q*.19,y0,4.2),.017,green,'Lamp')
s.frame_set(1)
bpy.context.window.scene=s
s.world.color=(.60,.83,.88)
s.view_settings.view_transform='Standard'
s.render.engine='BLENDER_WORKBENCH'
s.display.shading.light='STUDIO'
s.display.shading.color_type='MATERIAL'
s.display.shading.show_object_outline=False
s.display.shading.show_specular_highlight=True
s.display.shading.show_shadows=True
s.display.shading.shadow_intensity=.29
s.display.shading.show_cavity=True
s.display.shading.cavity_type='WORLD'
s.display.render_aa='5' if '5' in s.display.bl_rna.properties['render_aa'].enum_items.keys() else '8'
s.render.film_transparent=False
s.render.image_settings.file_format='JPEG'
s.render.image_settings.quality=96
s.render.filepath=str(out/'frames'/'GC-')
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        area.spaces.active.region_3d.view_perspective='CAMERA'
        area.spaces.active.overlay.show_overlays=False
        area.spaces.active.shading.color_type='MATERIAL'

bpy.data.libraries.write(str(out/'GradeCrew.blend'),{s},fake_user=True,compress=True)
print('Saved',s.name,len(s.objects),str(out/'GradeCrew.blend'))


import gpu
(out/'proof.txt').write_text(str((gpu.platform.renderer_get(), gpu.platform.backend_type_get(), s.name, len(s.objects),s.frame_end)))
old=s.render.filepath
s.render.filepath=str(out/'proof.jpg')
bpy.ops.render.render(write_still=True,scene=s.name)
s.render.filepath=old
