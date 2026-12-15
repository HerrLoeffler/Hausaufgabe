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
   intensity=(.77+.225*max(0,-sin(h)*.64+cos(h)*.65)-.11*sin(h))*(.77+.216*sin(q*pi))
   colors.append(tuple(v*intensity+.048*max(0,cos(h)*.8+sin(h)*.47)**5 for v in rgb(color)))
 def vertices(t):
  f=F+t
  hand=curves_at(b,f)@curves_at(arm,f)
  end=np.array(hand@Vector((side*.79,-.385,-.17)))
  start=np.array(curves_at(body,f)@Vector((side*(4.475 if actor!='emmi' else 4.62),-.435,.205)))
  elbow=np.array((side*max(4.83+.08*sin(t*.097),abs(end[0])+.03),min(end[1]-.1,-1.14),1.53))
  # Cubic with a soft shoulder and delayed lateral bend.
  q=np.linspace(0,1,J)[:,None]
  p1=start+np.array((side*.39,-.32,.42))
  p2=elbow+np.array((side*.04,-.48,.57))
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
def brust(a,n,side):
 # A lit volume sits behind the original jaw. The gaze and paws are separate front pieces.
 radius,yy,h,coat,bib,w,xc={'coco':(1.70,-1.98,2.4,'#1b397b','#fff7ef',.715,.045),
  'remy':(1.49,-1.86,2.39,'#9cc0f2','#aacdfb',.64,-.25),
  'emmi':(1.05,-1.99,2.33,'#f97521','#fff1db',.49,-.07),
  'wilma':(1.72,-1.895,2.5,'#ba7458','#ffe6d2',.65,-.13)}[n]
 if n=='remy' and side>0:xc=-xc
 v=[];Q=[];colors=[]
 for i in range(49):
  t=(i/48-.5)*pi
  z0=yy+h*sin(t)
  for j in range(76):
   beta=(j/75-.5)*pi*2;xx=sin(beta)*cos(t)
   zd=cos(t)*cos(beta)
   z=-.37+zd*.66
   width=w*(.93+.05*cos(t*6))*(.96-.19*sin(t))
   mix=np.clip((width-abs(sin(beta)))*25+.45,0,1)
   tone=np.array(rgb(coat))*(1-mix)+np.array(rgb(bib))*mix
   spec=max(0,-xx*.28+sin(t)*.5+zd*.72)
   occlusion=.60+.38*np.clip((-z0+.075)/1.55,0,1)
   colors.append(tuple(tone*(.72+.41*spec)*occlusion+np.array((.06,.08,.105))*(1-zd)**2))
   v.append((side*4.25+xc+radius*xx,z0,z))
   k=i*76+j
   if i and j:Q.append((k-77,k-76,k,k-1))
 mesh(n+' / Brust',v,Q,coat,a,colors=colors)
def other(body,n,side,F):
 # Contralateral shoulder and resting limb, held behind the moving one.
 col={'coco':'#204888','remy':'#9ec3f4','emmi':'#f66822','wilma':'#aa6449'}[n]
 x={'coco':1.26,'remy':1.08,'emmi':.74,'wilma':1.24}[n]
 rad={'coco':.475,'remy':.435,'emmi':.342,'wilma':.5}[n]
 p=group(n+' | Standseite',body)
 def ell(title,pos,wh,color,theta):
  V=[];Q=[];colors=[]
  for i in range(25):
   t=(i/24-.5)*pi
   for j in range(32):
    b=2*pi*j/31
    xx=sin(b)*cos(t);yy=sin(t);zz=cos(b)*cos(t)
    shine=.58+.39*max(0,.68*zz+.56*yy-xx*.5)+.058*yy
    colors.append(tuple(v*shine+.025 for v in rgb(color)))
    V.append((wh[0]*xx,wh[1]*yy,wh[2]*zz))
    q=i*32+j
    if i and j:Q.append((q-33,q-32,q,q-1))
  obj0=mesh(n+' | '+title,V,Q,color,p,colors=colors);obj0.location=pos;obj0.rotation_euler.z=radians(theta)
 ell('Schulter',(side*.12,-.72,.0),(rad,1.01,rad),col,side*18)
 ell('Pfote',(side*.28,-1.47,.05),(rad*.99,.54,rad*.81),'#774136' if n=='emmi' else col,side*2)
 if n=='wilma':
  for j in range(3):ell('Feder',(side*(.21+j*.14),-.78+j*.26,.24),(.22,.38,.16),col,side*18)
 for f,t in [(0,2.4),(14,-2.2),(27,1),(44,.1)]:k(p,F+f,(side*(4.25+x),-.344,.092),(1,0,t*side))
