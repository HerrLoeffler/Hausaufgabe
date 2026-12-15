"""One articulated cast for every shot. World up is Y, local animal up is Z."""
from mathutils import Euler,Matrix
voice=json.loads((root/'voices'/'mouth.json').read_text())
models={}
actors={}
FIX=Matrix.Rotation(-pi/2,4,'X')
def create_actor(n):
 data=json.loads((root/'layout'/(n+'.json')).read_text())
 kit=np.load(root/'layout'/(n+'.npz'));V=kit['v'];F=kit['f'];tex=kit['uv']
 kit.close()
 rig={};pivots={}
 anchor=group(n.title()+'  •  Auftritt')
 axis=group(n.title()+'  •  Hochachse',anchor)
 axis.rotation_euler.x=-pi/2
 for title,(pivot,parent) in data['p'].items():
  pivots[title]=Vector(pivot)
  joint=group(n.title()+' | '+title,rig[parent] if parent else axis)
  joint.location=pivots[title]-pivots[parent] if parent else Vector((0,0,0))
  joint['Gelenk']=title
  if title.startswith('Lid.'):joint.scale=(.00001,)*3
  rig[title]=joint
 for title,parent,off,nv,idx,nf,b,co,kind in data['part']:
  if parent=='Kopf' and title.startswith(('Wimper.','Lidbogen.')):parent='Auge.'+title.split('.')[1][0]
  P=V[off:off+nv].copy()
  pivot=(P.min(axis=0)+P.max(axis=0))/2;P-=pivot
  me=bpy.data.meshes.new(title+' / '+n)
  me.vertices.add(nv);me.vertices.foreach_set('co',np.ascontiguousarray(P,dtype='f').ravel())
  me.loops.add(4*nf);me.loops.foreach_set('vertex_index',np.ascontiguousarray(F[idx:idx+nf]-off,dtype=np.int32).ravel())
  me.polygons.add(nf);me.polygons.foreach_set('loop_start',np.arange(0,nf*4,4,dtype=np.int32))
  me.polygons.foreach_set('use_smooth',np.ones(nf,dtype=bool))
  me.update(calc_edges=True)
  layer=me.uv_layers.new()
  layer.data.foreach_set('uv',np.ascontiguousarray(tex[idx:idx+nf],dtype='f').ravel())
  o=obj(n.title()+' • '+title,me,rig[parent])
  o.location=Vector(pivot)-pivots[parent]
  me.materials.append(mat(co,n+'-licht.png'))
  o['Material']=kind
  o['Grundfarbe']=co
  if b and nv<=16:
   mod=o.modifiers.new('Rundung','BEVEL');mod.segments=4;mod.width=b
 anchor['Teile']=len(data['part']);anchor['Gelenke']=len(rig)
 actors[n]=anchor;models[n]=rig
for n in ('coco','remy','emmi','wilma'):create_actor(n)
C,R,E,W=[models[n] for n in ('coco','remy','emmi','wilma')]
def rot(o,keys):
 for f,x,y,z in keys:k(o,f,rot=(x,y,z))
def splay(o,keys):
 for f,x in keys:k(o,f,size=x)
def blink(r,f,side='LR',wink=False):
 for suffix in side:
  eye=r['Auge.'+suffix];lid=r['Lid.'+suffix]
  d=3 if wink else 1
  for dt,a,b in [(-4,1,.00001),(-2,.7,.00001),(-1,.27,.12),(0,.008,1),(d,.008,1),(d+1,.22,.21),(d+2,.63,.0001),(d+4,1,.00001)]:
   k(eye,f+dt,size=(1,1,a));k(lid,f+dt,size=(b,b,b))
import runpy
remy_mund=runpy.run_path(str(root/'src'/'remymund.py'))['animate']
emmi_mund=runpy.run_path(str(root/'src'/'emmimund.py'))['animate']
def speak(n):
 jaw=models[n]['Kiefer'];scale={'coco':15.5,'remy':5.4,'emmi':8.9,'wilma':24.0}[n]
 arr=voice[n]
 org=jaw.location.copy()
 for f,v in enumerate(arr):
  if v>0 or f==0 or f==1199 or arr[f-1]>0 or arr[f+1]>0:
   if n=='remy':remy_mund(models[n],k,f+1,v)
   elif n=='emmi':emmi_mund(models[n],k,f+1,v)
   else:k(jaw,f+1,org+Vector((0,-.004*v,-.014*v)),(scale*v,0,0))
for nm in models:speak(nm)
def gaze(rig,events):
 for side,sign in [('L',-1),('R',1)]:
  for f,h,v in events:
   k(rig['Blick.'+side],f,rot=(-v,0,h))
def gest(rig,joint,marks,ax):
 rot(rig[joint],[(i,a*ax[0],a*ax[1],a*ax[2]) for i,a in marks])
