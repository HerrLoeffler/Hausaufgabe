from pathlib import Path
import math, bpy, time, traceback, numpy as np
from math import sin,cos,pi,radians,sqrt
from mathutils import Vector
assert not bpy.app.is_job_running('RENDER'), 'Blender is already rendering.'
root=Path(__file__).resolve().parents[1]
s=bpy.data.scenes.new('GradeCrew • Ein iPad für die Crew • 04')
def choice(owner,attr,opt):
    opts=[a.identifier for a in owner.bl_rna.properties[attr].enum_items]
    if opt in opts:setattr(owner,attr,opt)
    else:print(opt,opts)
r=s.render
try:r.engine="BLENDER_WORKBENCH"
except TypeError:raise
s.world=bpy.data.worlds.new("Twilight")
s.world.color=(0.018,0.023,0.105)
s.frame_start,s.frame_end=1,1200
r.fps=30
r.resolution_x,r.resolution_y,r.resolution_percentage=3840,2160,100
r.image_settings.file_format='JPEG'
r.image_settings.quality=98
s.view_settings.view_transform='Standard'
sh=s.display.shading
choice(sh,'light','FLAT')
choice(sh,'color_type','TEXTURE')
sh.show_shadows=False
sh.show_object_outline=False
sh.show_cavity=False
sh.show_specular_highlight=False
choice(s.display,'render_aa','5')
r.use_file_extension=True
r.use_overwrite=False
r.use_placeholder=False
s.render.film_transparent=False
def obj(name,data,parent=None):
    o=bpy.data.objects.new(name,data)
    s.collection.objects.link(o)
    if parent:o.parent=parent
    return o
def group(name,p=None,pos=(0,0,0)):
    o=obj(name,None,p);o.location=pos;o.empty_display_size=.14;return o
cam=obj('Dolly • 54 mm',bpy.data.cameras.new('Studio prime'))
s.camera=cam
cam.data.lens=54
cam.location=(0,0,18)
cam.data.clip_start=.1;cam.data.clip_end=160
def rgb(col):return tuple(int(col[k:k+2],16)/255 for k in (1,3,5))
def linear(c):return c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4
mats={}
def mat(color,tex=None):
    key=tex if tex else color
    if key in mats:return mats[key]
    m=bpy.data.materials.new(str(key))
    m.diffuse_color=(*[linear(u) for u in rgb(color)],1)
    if tex:
        m.use_nodes=True
        nodes=m.node_tree.nodes
        im=bpy.data.images.load(str(root/'graphics'/tex),check_existing=False) if isinstance(tex,str) else tex
        a=nodes.new('ShaderNodeTexImage');a.image=im
        a.location=(-460,180)
        b=next(n for n in nodes if n.type=='BSDF_PRINCIPLED')
        m.node_tree.links.new(a.outputs[0],b.inputs[0]);nodes.active=a
    mats[key]=m
    return m
def mesh(name,verts,faces,hexcolor,parent,smooth=True,colors=None,uv=None,tex=None):
    me=bpy.data.meshes.new(name)
    me.from_pydata(verts,[],faces)
    me.update()
    o=obj(name,me,parent)
    if colors is not None:
        atlas.append((me,colors,hexcolor))
    else:
        me.materials.append(mat(hexcolor,tex))
        if uv is not None:
            d=me.uv_layers.new()
            ar=np.array(uv,dtype=np.float32)[[l.vertex_index for l in me.loops]]
            d.data.foreach_set('uv',ar.ravel())
    return o
atlas=[]
def paint():
    if not atlas:return
    # Small padded tiles per face, interpolated from baked vertex lighting.
    N=256
    for start in range(0,len(atlas),len(atlas)):
        total=sum(len(m.polygons) for m,_,_ in atlas)
        W=N*8;H=((total+N-1)//N)*8
        pixels=np.ones((H,W,4),dtype=np.float32)
        im=bpy.data.images.new('Anodised finishes',W,H,alpha=False)
        mat1=mat('#667b90',im)
        offset=0
        for me,colors,col in atlas:
            nf=len(me.polygons)
            ns=np.array([p.loop_total for p in me.polygons])
            starts=np.cumsum(ns)-ns
            inds=np.array([l.vertex_index for l in me.loops])
            co=np.array(colors,np.float32)[inds]
            idx=np.arange(nf)+offset
            ii=np.arange(len(inds))-np.repeat(starts,ns)
            coords=np.array([[.31,.31],[.69,.31],[.69,.69],[.31,.69]],np.float32)[ii%4]
            uv=np.stack((idx%N*8,idx//N*8),1)
            uvl=me.uv_layers.new()
            arr=((np.repeat(uv,ns,0)+coords*8)/[W,H]).astype('f')
            uvl.data.foreach_set('uv',arr.ravel())
            c1=co[starts];c2=co[starts+1];c3=co[starts+2];c4=co[starts+np.minimum(ns-1,3)]
            for j in range(8):
                fy=min(1,max(0,(j-2)/3))
                left=c1*(1-fy)+c4*fy;right=c2*(1-fy)+c3*fy
                for i in range(8):
                    fx=min(1,max(0,(i-2)/3))
                    pixels[uv[:,1]+j,uv[:,0]+i,:3]=left*(1-fx)+right*fx
            offset+=nf
            me.materials.append(mat1)
        pixels[:,:,:3]=np.power(np.clip(pixels[:,:,:3],0,1),1.08)
        im.pixels.foreach_set(pixels.ravel());im.update();im.pack()
def contour(w,h,r,n=18):
    return [(cx*(w/2-r)+r*cos((k+j/n)*pi/2),cy*(h/2-r)+r*sin((k+j/n)*pi/2)) for k,(cx,cy) in enumerate([(1,1),(-1,1),(-1,-1),(1,-1)]) for j in range(n+1)]
def panel(p,tex,w,h,r=.1,pos=(0,0,0),col='#ffffff',name=''):
    q=contour(w,h,r)
    v=[(0,0,0)]+[(x,y,0) for x,y in q]
    o=mesh(name or tex or col,v,[(0,i+1,(i+1)%len(q)+1) for i in range(len(q))],col,p,False,uv=[(.5+x/w,.5+y/h) for x,y,z in v],tex=tex)
    o.location=pos
    return o
def view():
    bpy.context.window.scene=s
    for ar in bpy.context.screen.areas:
        if ar.type=='VIEW_3D':
            a=ar.spaces.active
            a.overlay.show_overlays=False
            a.region_3d.view_perspective='CAMERA'
            a.region_3d.view_camera_zoom=11
            a.shading.type='SOLID';a.shading.color_type='TEXTURE';a.shading.light='FLAT'
            a.shading.show_object_outline=False
def still(i,pct=25):
    s.frame_set(i);r.resolution_percentage=pct
    r.filepath=str(root/'proof'/('test%04d.jpg'%i))
    bpy.ops.render.render(write_still=True,scene=s.name)
    r.resolution_percentage=100
