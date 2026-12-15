"""One continuous blue cove with a pool of light beneath the contact zones.
The brand originals are only read for geometry and the texture coordinates.
Units are Blender units projected onto the focus plane."""
import numpy as np, json
from pathlib import Path
from PIL import Image
w=Path(__file__).resolve().parents[1]
g=w/'graphics'
out=w/'layout'
ensemble=[('coco',-4.17,-1.34,2.78),('remy',-1.42,-1.34,2.47),('emmi',1.47,-1.34,2.92),('wilma',4.04,-1.34,2.87)]
cast={1:ensemble,2:[],3:[('remy',3.24,-2.05,3.98)],5:[('emmi',3.65,-2.07,4.90)],7:[],11:[('wilma',3.61,-2.11,4.90)],12:[(n,x,-2.14,H*.932) for n,x,_,H in ensemble]}
zones={'remy':[(307,536),(540,584),(681,769),(1045,1116),(1118,1205)],'emmi':[(364,553),(665,886)],'coco':[(406,607),(632,782),(808,983)],'wilma':[(274,502),(600,851)]}
# Landmarks in pixels of the individual source, with optical depth in fractions of the visible height.
depths={
'coco':[(635,383,378,298,.112,.232),(658,803,275,326,.094,.224),(526,424,95,108,.042,.297),(782,372,89,98,.044,.294),(701,466,96,65,.108,.303),(464,995,132,147,.071,.165),(925,988,151,154,.086,.173),(407,758,119,166,.041,.09),(944,749,120,164,.056,.067)],
'remy':[(275,429,225,249,.077,.037),(1020,407,217,243,.065,.044),(666,451,308,273,.154,.179),(518,760,261,231,.117,.088),(654,432,76,105,.066,.252),(863,402,83,98,.046,.255),(850,538,188,119,.107,.319),(1020,557,106,95,.09,.306),(736,1002,260,125,.044,.264),(786,845,122,93,.036,.276),(460,1022,109,91,.053,.141),(1150,995,91,90,.038,.129)],
'emmi':[(667,500,304,231,.126,.184),(639,849,166,224,.117,.132),(535,441,56,60,.057,.287),(727,503,68,70,.058,.282),(575,542,90,90,.107,.274),(425,203,87,135,.059,.074),(896,326,105,109,.065,.08),(791,813,143,128,.057,.264),(435,747,69,105,.064,.242),(355,907,163,162,.031,.05)],
'wilma':[(608,497,395,300,.141,.15),(568,938,337,298,.122,.133),(447,455,139,145,.078,.264),(735,550,153,139,.084,.269),(578,594,66,74,.101,.263),(800,968,114,169,.034,.291),(349,862,142,144,.085,.261),(934,1001,92,154,.059,.261)]}
def data(n):
 im=Image.open(w.parent/'assets'/(n+'.png'))
 a=np.array(im.getchannel('A'));mask=a>=128
 y,x=np.nonzero(mask);l,t,r,b=[int(v) for v in (x.min(),y.min(),x.max()+1,y.max()+1)]
 edge=np.where(mask.any(axis=0),im.height-np.argmax(mask[::-1],axis=0),0)
 # Shared vertex lattice, subpixel interpolation of boundary intersections.
 step=5
 yy,xx=np.mgrid[t-step:b+step+1:step,l-step:r+step+1:step]
 v=a[yy,xx]
 table={};points=[];faces=[]
 def put(u,h):
  k=(round(u,3),round(h,3))
  if k not in table:table[k]=len(points);points.append(k)
  return table[k]
 def between(A,B):
  x1,y1=A;x2,y2=B
  f=(126.-float(a[y1,x1]))/(float(a[y2,x2])-float(a[y1,x1]))
  return put(x1+(x2-x1)*f,y1+(y2-y1)*f)
 flags=(v>126).astype(int);bits=flags[:-1,:-1]+flags[1:,:-1]*2+flags[1:,1:]*4+flags[:-1,1:]*8
 for i,j in zip(*np.nonzero(bits)):
  x0,y0=int(xx[i,j]),int(yy[i,j])
  corners=[(x0,y0),(x0,y0+step),(x0+step,y0+step),(x0+step,y0)]
  if bits[i,j]==15:
   faces.append([put(*o) for o in corners]);continue
  q=[]
  for k,o in enumerate(corners):
   z=corners[(k+1)%4]
   if a[o[1],o[0]]>126:q.append(put(*o))
   if (a[o[1],o[0]]>126)!=(a[z[1],z[0]]>126):q.append(between(o,z))
  if len(set(q))>=3:faces.append(list(dict.fromkeys(q)))
 X,Y=np.array(points,dtype=np.float32).T
 Z=0
 for u,k,rx,ry,rise,base in depths[n]:
  d=((X-u)/rx)**2+((Y-k)/ry)**2
  h=(base+rise*np.sqrt(np.maximum(0,1-d*.81)))*np.minimum(1,np.maximum(0,1.64-d*.84))**1.16
  Z=np.maximum(Z,h)
 den=b-t;high=(b-Y)/den
 Z*=np.clip(high*6,0,1)*.46
 uv=np.stack(((X+.5)/im.width,1-(Y+.5)/im.height),axis=1)
 verts=np.stack(((X-(l+r)*.5)/den,high,Z),axis=1)
 np.savez(out/(n+'.npz'),meta=np.array([l,t,r,b,im.width,im.height]),v=verts,uv=uv,idx=np.array([i for f in faces for i in f],dtype=np.int32),count=np.array([len(f) for f in faces],dtype=np.int32))
 print(n,len(verts),len(faces))
 return l,t,r,b,edge
def make(number,crew):
 # The backdrop lies .065 behind the focal plane. It overscans to leave room for camera parallax.
 width=14.4;height=8.1;cols=4320;rows=2430
 u=np.linspace(-width/2,width/2,cols,dtype=np.float32)[None,:]
 arr=np.empty((rows,cols,3),np.uint8)
 tint=number in [4,7]
 for i in range(0,rows,120):
  y=np.linspace(height/2,-height/2,rows,dtype=np.float32)[i:i+120,None]
  def bell(x,b,wx,wy):return np.exp(-.5*(((u-x)/wx)**2+((y-b)/wy)**2))
  c=np.zeros((y.shape[0],cols,3),np.float32)
  def add(term,rgb):c[:]+=term[:,:,None]*np.array(rgb,dtype=np.float32)
  c[:]=[6,14,39]
  add(bell(-4.3,1.46,4.5,4.16),[1,34,48]);add(bell(4.34,-.1,4,4.77),[21,13,51])
  add(bell(.6,1.51,4.3,3.8),[2,5,14])
  # A cool pool, with occlusion in the center of the base of each figure.
  if not crew:
   add(bell(-3.9,.55,2.62,2.14),[16,21,75]);add(bell(4.4,-1.7,2.41,2.18),[28,7,67])
  add(bell(.5,-2.6,6,.83),[17,24,30])
  xc=5.14 if number!=1 else -4.46
  for j in range(6):
   d=np.abs(np.sqrt(((u-xc)*.887)**2+(y-4.9)**2)-5.33-j*.289)
   add(np.exp(-1*(d/.007)**2)*(.54+.31*np.sin(u*.87+j*.07)),[30,50,73])
  for n,mx,my,H in crew:
   l,t,r,b,edge=geo[n]
   U=H/(b-t)
   def x(v):return (v-(l+r)*.5)*U+mx
   def yy(v):return my+(b-v)*U
   add(bell(mx,my+.65*H,.43*H,.385*H),([12,36,52] if n in ['remy','coco'] else [44,25,48]))
   add(bell(mx,my+.07*H,.57*H,.15*H),[16,24,29])
   ao=.48*bell(mx+.018*H,my,.35*H,.046*H)
   for a,z in zones[n]:
    xx=np.arange(a,z)
    contour=yy(np.interp(u,x(xx),edge[a:z])).astype('f')
    yc=yy(edge[a:z].max())
    k=bell(x((a+z)*.5),yc+.002*H,.39*(z-a)*U,.016*H)
    ao=1-(1-ao)*(1-k*.63)
    contact=np.exp(-.5*((y-contour-.001*H)/(.0068*H))**2-.5*((contour-yc)/(.027*H))**2-.55*((u-x((z+a)*.5))/(.49*(z-a)*U))**6)
    ao=1-(1-ao)*(1-.96*contact)
   c*=1-ao[:,:,None]*.92
  arr[i:i+120]=np.uint8(np.clip(c+np.random.default_rng(i).uniform(-.8,.8,(*c.shape[:2],1)),0,255))
 Image.fromarray(arr).save(g/f'studio{number}.jpg',quality=98,subsampling=0)
if __name__=='__main__':
 geo={n:data(n) for n in zones}
 (out/'cast.json').write_text(json.dumps(cast))
 for k,v in cast.items():make(k,v)
