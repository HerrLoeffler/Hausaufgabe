"""Tablet space to shoulder. Solve a bent arm on every animation sample without live Python drivers."""
from mathutils import Matrix,Euler,Vector
def curves_at(a,f):
 def read(path,default):
  value=default.copy()
  for c in curves:
   if c.data_path==path:value[c.array_index]=c.evaluate(f)
  return value
 ad=a.animation_data;curves=ad.action.layers[0].strips[0].channelbag(ad.action_slot).fcurves
 return Matrix.LocRotScale(read('location',a.location),read('rotation_euler',a.rotation_euler),read('scale',a.scale))
def bogen(a,b,arm,body,F,side,actor):
 # Forward-grip articulation remains independent. Each arm joins the same socket, never the background.
 color={'coco':'#1f478b','remy':'#9ec3fa','emmi':'#f66b24','wilma':'#ae6349'}[actor]
 R={'coco':.436,'remy':.457,'emmi':.368,'wilma':.482}[actor]
 J=19;K=28
 faces=[];colors=[]
 for i in range(J):
  q=i/(J-1)
  for j in range(K):
   h=2*pi*j/K
   if i:
    z=i*K+j; nxt=i*K+(j+1)%K
    faces.append((z-K,nxt-K,nxt,z))
   intensity=(.7+.3*max(0,sin(h)*.38+cos(h)*.91)+.13*sin(h))*(.8+.24*sin(q*pi))
   colors.append(tuple(v*intensity+.048*max(0,cos(h)*.8+sin(h)*.47)**5 for v in rgb(color)))
 def vertices(t):
  f=F+t
  hand=curves_at(b,f)@curves_at(arm,f)
  end=np.array(hand@Vector((side*.79,-.385,-.17)))
  start=np.array(curves_at(body,f)@Vector((side*(4.4 if actor!='emmi' else 4.53),-.065,.73)))
  elbow=np.array((side*max(4.96+.12*sin(t*.097),abs(end[0])+.22),min(end[1]-.23,-1.34),1.53))
  # Cubic with a soft shoulder and delayed lateral bend.
  q=np.linspace(0,1,J)[:,None]
  p1=start+np.array((side*.39,-.32,.42))
  p2=elbow+np.array((side*.35,-.75,.58))
  path=(1-q)**3*start+3*(1-q)**2*q*p1+3*(1-q)*q*q*p2+q**3*end
  axis=np.gradient(path,axis=0)
  def norm(arr):return arr/np.maximum(np.linalg.norm(arr,axis=-1,keepdims=True),.00001)
  n=norm(np.cross(axis,[0,0,1]))*side
  tangent=norm(np.cross(axis,n))*side
  az=2*pi*np.arange(K)[None,:,None]/K
  rad=np.interp(q[:,0],[0,.055,.111,.21,.42,.64,.85,.945,1],[.012,.65,.95,1.08,1.1,1.03,.94,.77,.24])[:,None,None]*R
  v=path[:,None,:]+rad*(n[:,None,:]*np.cos(az)+tangent[:,None,:]*np.sin(az))
  return v.reshape(-1,3)
 o=mesh(actor+' / Schulter bis Handgelenk',vertices(0).tolist(),faces,color,a,colors=colors)
 o.shape_key_add(name='Start')
 for t in range(1,45):
  pose=o.shape_key_add(name='Gelenke • Bild %d'%(F+t),from_mix=False)
  pose.data.foreach_set('co',np.ascontiguousarray(vertices(t),dtype='f').ravel())
  for i,q in [(-1,0),(0,1),(1,0)]:pose.value=q;pose.keyframe_insert(data_path='value',frame=F+t+i)
