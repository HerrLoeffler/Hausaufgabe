"""Parametrische Körperteile. Eigene lokale Achse für jeden Körper und jeden Griff."""
import bpy
from mathutils import Vector,Euler
from math import sin,cos,pi,radians,copysign
from functools import lru_cache

def ident(obj,key,val):
    options=[item.identifier for item in obj.bl_rna.properties[key].enum_items]
    if val in options:
        setattr(obj,key,val)
        return
    try:setattr(obj,key,val)
    except TypeError:raise ValueError((key,val,options))

def rgb(s):
    f=lambda t:(t/255/12.92 if t<=10 else ((t/255+.055)/1.055)**2.4)
    return tuple(f(v) for v in bytes.fromhex(s.lstrip('#')))+(1.,)

@lru_cache(None)
def stoff(s,kind):
    c=rgb(s)
    mat=bpy.data.materials.new('GC31 • '+kind+' '+s)
    mat.diffuse_color=c
    mat.use_nodes=True
    nodes=mat.node_tree.nodes
    bs=next(n for n in nodes if n.type=='BSDF_PRINCIPLED')
    bs.inputs['Base Color'].default_value=c
    bs.inputs['Roughness'].default_value={'fur':.63,'velvet':.67,'metal':.3,'ink':.38,'eye':.235,'paper':.78,'satin':.44,'wood':.47}.get(kind,.45)
    if kind=='metal':bs.inputs['Metallic'].default_value=.72
    if kind in ('fur','velvet'):
        bs.inputs['Sheen Weight'].default_value=.18
        bs.inputs['Sheen Tint'].default_value=tuple(v**.55 for v in c)
        tex=nodes.new("ShaderNodeTexNoise")
        tex.inputs['Scale'].default_value=154
        tex.inputs['Detail'].default_value=2.
        coord=nodes.new("ShaderNodeTexCoord")
        bump=nodes.new("ShaderNodeBump")
        bump.inputs['Strength'].default_value=.21
        bump.inputs['Distance'].default_value=.0024
        link=mat.node_tree.links.new
        link(coord.outputs['Object'],tex.inputs['Vector'])
        link(tex.outputs['Fac'],bump.inputs['Height'])
        link(bump.outputs['Normal'],bs.inputs['Normal'])
    if kind=='glint':
        bs.inputs['Emission Color'].default_value=c
        bs.inputs['Emission Strength'].default_value=1.6
    return mat

def spline(pts,n):
    pts=[pts[0]]+list(pts)+[pts[-1]]
    for i in range(len(pts)-3):
        a,b,c,d=pts[i:i+4]
        for j in range(n):
            t=j/n
            yield tuple(y+.5*t*((z-x)+t*(2*x-5*y+4*z-w+t*(-x+3*y-3*z+w))) for x,y,z,w in zip(a,b,c,d))
    yield tuple(pts[-1])

@lru_cache(None)
def faces(n,k):
    return [tuple(reversed(range(n)))]+[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(k-1) for j in range(n)]+[tuple(range(n*(k-1),n*k))]
@lru_cache(None)
def circle(n):
    return [(cos(2*pi*j/n),sin(2*pi*j/n)) for j in range(n)]
def angle(a):return Euler(tuple(radians(v) for v in a)).to_matrix()
def power(v,p):return copysign(abs(v)**p,v)

class Modell:
    def __init__(self,s,n,x):
        self.name=n
        self.j={}; self.p={}; self.parts=[]
        self.collection=bpy.data.collections.new(n+' • 03.1')
        s.collection.children.link(self.collection)
        self.joint("Root",(0,0,0),None)
        self.j['Root'].location.x=x
    def obj(self,name,pivot,parent,data=None):
        o=bpy.data.objects.new(self.name+' · '+name,data)
        self.collection.objects.link(o)
        if parent:
            o.parent=self.j[parent];o.location=Vector(pivot)-self.p[parent]
        return o
    def joint(self,name,pivot,parent='Root'):
        assert name not in self.j
        self.p[name]=Vector(pivot)
        o=self.j[name]=self.obj('◇ '+name,pivot,parent)
        o.empty_display_size=.07 if parent else .22
        o['Gelenk']=name
        return name
    def form(self,name,p,v,f,color,parent,kind,flat=None,bevel=None):
        v=[Vector(x) for x in v]
        if flat!=None:
            for a in v:a.z=max(a.z,flat-p[2])
        data=bpy.data.meshes.new(self.name+' • '+name)
        data.from_pydata(v,[],f)
        if bevel==None:data.polygons.foreach_set('use_smooth',[True]*len(f))
        data.update()
        data.materials.append(stoff(color,kind))
        o=self.obj(name,p,parent,data)
        if bevel:
            b=o.modifiers.new('Kanten','BEVEL')
            b.segments=4;b.width=bevel;b.harden_normals=True
        self.parts.append(o)
        return name
    def ell(self,name,center,radii,color,parent='Root',rot=(0,0,0),kind='fur',flat=None,exp=1.,segments=40):
        A=angle(rot)
        rx,ry,rz=radii
        n=segments;k=n//2+2
        if max(radii)>.23:n=max(n,64);k=max(k,36)
        v=[]
        xy=[(rx*power(x,exp),ry*power(y,exp)) for x,y in circle(n)]
        for i in range(k):
            t=(pi-.0002)*(i/(k-1)-.5)
            r=power(cos(t),exp);z=rz*power(sin(t),exp)
            v.extend(A@Vector((x*r,y*r,z)) for x,y in xy)
        return self.form(name,center,v,faces(n,k),color,parent,kind,flat)
    def box(self,name,center,size,color,parent='Root',rot=(0,0,0),bevel=.02,kind='satin'):
        A=angle(rot);x,y,z=[t*.5 for t in size]
        v=[A@Vector((i*x,j*y,k*z)) for k in (-1,1) for i,j in [(1,1),(-1,1),(-1,-1),(1,-1)]]
        return self.form(name,center,v,faces(4,2),color,parent,kind,bevel=bevel)
    def loft(self,name,rings,color,parent='Root',kind='fur',axis='Z',steps=4,sides=40,flat=None):
        P=Vector(rings[len(rings)//2][:3]);v=[]
        for x,y,z,a,b in spline(rings,steps):
            a=max(a,.0002);b=max(b,.0002)
            for u,w in circle(sides):
                du,dv=a*u,b*w
                q=(x+du,y+dv,z) if axis=='Z' else (x+du,y,z-dv) if axis=='Y' else (x,y+du,z+dv)
                v.append(Vector(q)-P)
        return self.form(name,P,v,faces(sides,len(v)//sides),color,parent,kind,flat)
    def tube(self,name,points,radii,color,parent='Root',kind='fur',steps=5,sides=20):
        base=list(spline([(*p,r) for p,r in zip(points,radii)],steps))
        pts=[Vector(p[:3]) for p in base];c=pts[len(pts)//2]
        n=None;v=[]
        for i,p in enumerate(pts):
            t=(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized()
            n=t.orthogonal().normalized() if n==None or abs(t.dot(n))>.999 else (n-t*n.dot(t)).normalized()
            b=t.cross(n)
            r=max(.0002,base[i][-1])
            v.extend((p-c)+n*(r*u)+b*(r*w) for u,w in circle(sides))
        return self.form(name,c,v,faces(sides,len(pts)),color,parent,kind)
    def eye(self,side,center,w,h,iris='#583325',parent='Kopf',gaze=(0,0),depth=None):
        a=self.joint('Auge.'+side,center,parent);b=self.joint('Blick.'+side,center,a)
        x,y,z=center;d=depth or w*.7
        self.ell("Augenweiß."+side,center,(w,d,h),'#FFF9F1',a,kind='ivory')
        x+=gaze[0];z+=gaze[1]
        for name,dx,dy,dz,r,e,clr in [('Rand',0,.807,0,.775,.368,'#201726'),('Iris',0,.89,-.014,.717,.35,iris),('Pupille',0,1.021,.048,.563,.295,'#0B0811'),('Licht',-.275,1.294,.345,.148,.154,'#FFFFFF'),('Reflex',.331,1.271,-.086,.066,.094,'#FFF9ED')]:
            self.ell(name+'.'+side,(x+w*dx,y-d*dy,z+w*dz),(w*r,d*e,w*r*1.04),clr,b,kind='eye' if dy<1.1 else 'glint')
        lid=self.joint('Lid.'+side,center,parent)
        self.tube('Lidschluss.'+side,[(center[0]+w*u,center[1]-1.51*d+d*.41*u*u,center[2]+h*(.24*u*u-.12)) for u in (-1,-.65,0,.65,1)],[.001,.008,.01,.008,.001],'#1D1121',lid,kind='ink',sides=14)
        self.j[lid].scale=(.0001,)*3
        return a
