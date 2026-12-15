"""Interaktive Regievorschau aus denselben Körperteilen wie in Blender.
Python 3, nur Standardbibliothek. Ausgabe mit absoluten Ruhekoordinaten.
"""
import base64
import json
import runpy
import struct
import sys
from math import cos, sin, sqrt, atan2
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

SRC = Path(__file__).resolve().parent
OUT = SRC.parent / 'stage' / 'netz.json'
DETAIL = .78
CAST = ('Remy', 'Emmi', 'Coco', 'Wilma')


class Vector(tuple):
    """Von teile.py verwendete Vektoroperationen."""
    def __add__(a,b):
        return Vector((a[0]+b[0], a[1]+b[1], a[2]+b[2]))

    def __sub__(a,b):
        return Vector((a[0]-b[0], a[1]-b[1], a[2]-b[2]))

    def __mul__(a,q):
        return Vector((a[0]*q, a[1]*q, a[2]*q))

    def dot(a,b):
        return a[0]*b[0] + a[1]*b[1] + a[2]*b[2]

    def cross(a,b):
        x,y,z = a
        u,v,w = b
        return Vector((y*w-z*v, z*u-x*w, x*v-y*u))

    def normalized(a):
        return a*(1/sqrt(a.dot(a))) if any(a) else a

    def orthogonal(a):
        x,y,z = a
        # Gleiche Wahl einer stabilen Basis wie bei mathutils.Vector.
        if abs(x) > max(abs(y), abs(z)):
            return Vector((-y-z,x,x))
        if abs(y) > abs(z):
            return Vector((y,-x-z,y))
        return Vector((z,z,-x-y))


class Euler(tuple):
    def to_matrix(self):
        return self

    def __matmul__(self,point):
        x,y,z = point
        a,b,c = self
        y,z = cos(a)*y-sin(a)*z, sin(a)*y+cos(a)*z
        z,x = cos(b)*z-sin(b)*x, sin(b)*z+cos(b)*x
        return Vector((cos(c)*x-sin(c)*y, sin(c)*x+cos(c)*y,z))


with patch.dict(sys.modules, {'bpy':SimpleNamespace(),
                              'mathutils':SimpleNamespace(Vector=Vector,Euler=Euler)}):
    Modell = runpy.run_path(str(SRC / 'teile.py'))['Modell']


def umfang(n):
    return max(8, 2*round(n*DETAIL*.5))

class WebModell(Modell):
    def __init__(self,name):
        self.name = name
        self.j, self.p, self.joints = {}, {}, {}
        self.parts, self.v, self.i = [], bytearray(), bytearray()
        self.scale = 1
        self.joint('Root',(0,0,0),None)

    def joint(self,name,pivot,parent='Root'):
        assert name not in self.j and (parent in self.j or not parent)
        self.p[name] = Vector(pivot)
        self.j[name] = SimpleNamespace()
        self.joints[name] = [list(pivot),parent]
        return name

    def ell(self,name,center,radii,color,parent='Root',rot=(0,0,0),kind='fur',
            flat=None,exp=1.,segments=40):
        # Das Original erhöht bei großen Körpern die Mindestauflösung auf
        # 64 Segmente. Ähnlichkeitstransformation für den kleineren Web-Puffer.
        self.scale = 8 if max(radii)>.23 else 1
        if self.scale>1:
            segments = max(64,segments)
        try:
            return super().ell(name,center,tuple(r/self.scale for r in radii),
                               color,parent,rot,kind,flat,exp,umfang(segments))
        finally:
            self.scale = 1

    def loft(self,name,rings,color,parent='Root',kind='fur',axis='Z',steps=4,
             sides=40,flat=None):
        return super().loft(name,rings,color,parent,kind,axis,
                            max(1,round(steps*DETAIL)),umfang(sides),flat)

    def tube(self,name,points,radii,color,parent='Root',kind='fur',steps=5,sides=20):
        return super().tube(name,points,radii,color,parent,kind,
                            max(1,round(steps*DETAIL)),umfang(sides))
    def form(self,name,p,v,f,color,parent,kind,flat=None,bevel=None):
        assert parent in self.j
        vs=np.asarray(v,dtype='f')*self.scale+np.array(p,dtype='f')
        if flat is not None:vs[:,2]=np.maximum(flat,vs[:,2])
        faces=[]
        for a in f:
            if len(a)==4:faces.append(a)
            else:
                for k in range(1,len(a)-1):faces.append((a[0],a[k],a[k+1],a[k+1]))
        self.parts.append((name,parent,color,kind,vs,np.asarray(faces,'i'),bevel or 0))
        return name

import numpy as np,subprocess
from PIL import Image
w=SRC.parent
def unit(M):return M/np.maximum(np.linalg.norm(M,axis=-1,keepdims=True),1.e-13)
def normal(v,faces):
    pp=v[faces]
    n=np.cross(pp[:,2]-pp[:,0],pp[:,3]-pp[:,1])
    if (n*pp[:,0]).sum()<0:faces[:]=faces[:,::-1];n=-n
    out=np.zeros_like(v)
    for i in range(4):np.add.at(out,faces[:,i],unit(n))
    out=unit(out)
    # close the latitudinal seam at the poles
    return out
def render(n):
    m=WebModell(n)
    runpy.run_path(str(SRC / (n+'.py')))['build'](m)
    if n=='emmi':runpy.run_path(str(SRC/'emmimund.py'))['add'](m)
    if n=='remy':runpy.run_path(str(SRC/'remymund.py'))['add'](m)
    pos=[];normals=[];cols=[];fs=[];params=[];parts=[];nv=nf=0
    for name,parent,color,kind,v,f,b in m.parts:
        pos.append(v);normals.append(normal(v,f))
        cc=np.array(list(bytes.fromhex(color.lstrip('#')))[:3])/255.
        coat=np.tile(cc,(len(v),1))
        if n=='coco' and name=='Herzmaske':
            coat-=np.exp(-((np.abs(v[:,0])-.325)/.078)**2-((v[:,2]-1.392)/.062)**2)[:,None]*[0,.168,.211]
        cols.append(coat)
        params.extend([kind]*len(v))
        fs.append(f+nv)
        parts.append([name,parent,nv,len(v),nf,len(f),b,color,kind])
        nv+=len(v);nf+=len(f)
    P,N,C,F=[np.vstack(x) for x in (pos,normals,cols,fs)];K=np.array(params)
    I=np.vstack((F[:,[0,1,2]],F[:,[0,2,3]])).astype('<i4')
    print(n,nv,nf,len(parts),P.min(0),P.max(0),flush=True)
    hidden=np.zeros(len(P),bool)
    for name,parent,a,b,*_ in parts:hidden[a:a+b]=parent.startswith(('Auge.','Blick.','Lid.','Sprechmund','Zunge'))
    I=I[~hidden[I[:,0]]]
    data=struct.pack('ii',len(P),len(I))+P.astype('f').tobytes()+N.astype('f').tobytes()+I.tobytes()
    oc=np.frombuffer(subprocess.run([w/'layout'/'licht'],input=data,capture_output=True,check=True).stdout,'f').reshape(-1,3)
    amb=oc[:,0]/np.maximum(.00001,oc[:,1]);vis=np.clip(oc[:,2]/6,0,1)
    # diffuse studio, large west window, warm bounce from the worktop, rim
    lit=lambda x:np.maximum(0,N@unit(np.array(x)))[:,None]
    key=lit([-.73,-.84,1.15]);fill=lit([.72,-.62,.14]);rim=lit([.46,.65,.95])
    sheen=lit([-.28,-1,.49]);low=lit([-.19,-.12,-1])
    facing=lit([0,-1,.10])
    ao=np.clip(1.-.52*amb[:,None]-.09*vis[:,None],.32,1)
    litcolor=C*(.646+.35*key+.106*fill+.15*rim+.063*low)*np.array([1.035,1.,.992])
    litcolor+=.08*key**4*np.array([1.,.875,.68])+.032*fill*np.array([.56,.82,1.])
    litcolor+=np.maximum(0,1-facing)**2*(.04+rim*.288)*np.array([1.,.93,.84])
    litcolor+=.035*low*np.array([1.,.75,.41])
    gloss=np.select([K=='glint',K=='eye',K=='metal',K=='satin',K=='ink'],[0,.21,.6,.095,.075],.014)
    litcolor+=gloss[:,None]*(sheen**42+lit([.55,-1,.55])**80*.41+rim**24*.46)
    litcolor*=ao
    litcolor[K=='glint']=C[K=='glint']
    fur=np.isin(K,['fur','velvet'])
    # Palette tiles padded against texture bleeding. Each quad has an independent two-dimensional texture.
    tile=10; W=384;H=(nf+W-1)//W
    out=np.zeros((H*tile,W*tile,3),np.uint8)
    rng=np.random.default_rng(128)
    for j in range(0,nf,6400):
        idx=np.arange(j,min(nf,j+6400))
        faces=F[idx]
        colors=litcolor[faces]
        mask=fur[faces[:,0]][:,None]*np.minimum(1,np.linalg.norm(P[faces[:,0]]-P[faces[:,2]],axis=1)[:,None]*20)
        R=idx//W*tile;X=idx%W*tile
        for a in range(tile):
            fy=np.clip((a-1.6)/(tile-4.2),0,1)
            lo=colors[:,0]*(1-fy)+colors[:,3]*fy;hi=colors[:,1]*(1-fy)+colors[:,2]*fy
            for b in range(tile):
                fx=np.clip((b-1.6)/(tile-4.2),0,1)
                val=lo*(1-fx)+hi*fx
                if b==0:noise=rng.normal(0,.012,(len(idx),1))
                noise=noise*.69+rng.normal(0,.012,(len(idx),1))
                out[R+a,X+b]=np.uint8(np.clip((val+noise*mask)*255+.5,0,255))
    Image.fromarray(out).save(w/'graphics'/(n+'-licht.png'),compress_level=2)
    uv=np.array([[.21,.21],[.79,.21],[.79,.79],[.21,.79]],'f')
    idx=np.arange(nf)
    U= (np.stack([idx%W,idx//W],axis=1)[:,None,:]+uv)/[W,H]
    U[:,:,1]=1-U[:,:,1]
    np.savez(w/'layout'/(n+'.npz'),v=P.astype('f'),f=F,uv=U.astype('f'))
    (w/'layout'/(n+'.json')).write_text(json.dumps({'p':m.joints,'part':parts},ensure_ascii=False))
if __name__=='__main__':
    for n in sys.argv[1:] or ['coco','remy','emmi','wilma']:render(n)
