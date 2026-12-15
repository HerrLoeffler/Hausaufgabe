"""One physical stage, blocking and ground contact baked from the actors' low vertices."""
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
import json
root=Path(__file__).resolve().parents[1]
# set in metres, in the order Coco, Remy, Emmi, Wilma. Origin is the point of support.
def v(x,ratio,yaw=0,z=0):return [x,ratio,yaw,z]
ensemble=[v(-4.22,1.56,6),v(-1.48,1.45,-8,-.25),v(1.46,1.60,-4),v(4.10,1.59,-8)]
shots={
'coco':[v(-2.2,2.24,5),None,None,None],
'crew':ensemble,
'CR':[v(-3.43,2.03,20),v(3.43,1.89,-32,-.34),None,None],
'R':[None,v(-3.59,2.07,5,-.1),None,None],
'RE':[None,v(-3.68,1.89,6,-.18),v(3.47,2.03,-15),None],
'E':[None,None,v(3.81,2.13,-13),None],
'ES':[None,None,v(3.72,2.09,-16),None],
'S':[None]*4,
'CW':[v(-3.41,2.01,17),None,None,v(3.45,2.05,-18)],
'W':[None,None,None,v(3.70,2.10,-14)]}
faces=['coco','crew','CR','R','RE','E','ES','S','S','S','CW','W','crew']
(root/'layout'/'stand.json').write_text(json.dumps({'poses':shots,'shots':faces}))
out=root/'graphics'
rng=np.random.default_rng(16)
# 20 x 10, centered at z=-.6; y=-1.87
D=170
wh,hh=20*D,10*D
u=np.arange(wh,dtype='f')[None,:]/D-10;d=np.arange(hh,dtype='f')[:,None]/D-5.6
def gaus(x,y,a,b):return np.exp(-((u-x)/a)**2-((d-y)/b)**2)
def rgbb(a):return np.float32(list(bytes.fromhex(a)))
def plane(A,B,alpha):
 return rgbb(A)+(rgbb(B)-rgbb(A))*np.clip(alpha[...,None],0,1)
slope=d+.04*np.sin(u*.87+d*1.1)+.016*np.cos(1.45*u-.355*d)
grain=np.sin(18*slope+.35*np.sin(56*slope))*.028+np.cos(slope*104+.9*np.cos(slope*25))*.014+np.sin(8.33*slope)*.018+rng.normal(0,.01,slope.shape).astype('f')
tone=.26+.33*(1-np.exp(-(u/5.5)**2))+.28*(1-np.exp(-((d-1)/2.8)**2))+grain
for line in [-3.3,-1.34,.62,2.62]:tone+=.15*np.exp(-((d-line)/.012)**2)
tone-=.24*gaus(-3.8,.4,3.,2.8)
tone-=.13*gaus(.42,0,2.9,1.4)
tone+=.063*np.sin(.69*u+.42*d)
tone-=.14*np.exp(-((u+2.6-.61*d)/.67)**2)
tone-=.14*np.exp(-((u-3.63-.61*d)/.28)**2)
wood=plane('ffedc9','b57748',tone)
# contact, projected partial occlusion and soft cast shadow
V=[np.load(root/'layout'/(n+'.npz'))['v'] for n in ('coco','remy','emmi','wilma')]
def local(depth,p,v):
 x,q,ang,z=p;r=np.deg2rad(ang)
 X=x+(v[:,0]*np.cos(r)-v[:,1]*np.sin(r))*q
 Z=z-(v[:,0]*np.sin(r)+v[:,1]*np.cos(r))*q
 H=v[:,2]*q
 for top,width,level,delta in [(.046,.032,.64,.0),(.17,.089,.42,.04),(.52,.206,.36,.15),(2.4,.46,.23,.55)]:
  mask=np.zeros((hh,wh),np.uint8)
  m=H<top
  mask[np.int32((Z[m]+5.6-H[m]*delta*.69)*D),np.int32((X[m]+10+H[m]*delta*.6)*D)]=255
  blob=Image.fromarray(mask).resize((wh//2,hh//2),Image.Resampling.BOX).filter(ImageFilter.MaxFilter(9)).point(lambda c:min(255,c*4)).filter(ImageFilter.GaussianBlur(width*D*.5)).resize((wh,hh),Image.Resampling.BILINEAR)
  depth[:]+=(np.asarray(blob)/255.*level).astype('f')
def save(arr,n):
 Image.fromarray(np.uint8(np.clip(arr,0,255))).save(out/(n+'.jpg'),quality=96,subsampling=0)
for name,poses in shots.items():
 depth=gaus(-6.48,-1.49,1.07,.62)*.58+gaus(6.39,-1.3,1.15,.88)*.51
 for pos,vert in zip(poses,V):
  if pos:local(depth,pos,vert)
 if name in ['CR','RE','CW']:depth+=.48*np.exp(-((d-1.48)/.126)**2)*np.exp(-(u/2.98)**12)
 if name in ['R','W','E','ES']:depth+=.5*gaus(1.79 if name=='R' else -1.78,1.55,3.2,.39)
 if name=='coco':depth+=.76*gaus(3.78,1.1,.92,.62)+.91*gaus(2.69,1.29,.49,.35)
 save(wood+(rgbb('3a231b')-wood)*(1-np.exp(-1.8*depth[:,:,None])),'floor'+name)
 print(name,flush=True)
for nm,a,b in [('front','da9450','875133'),('holz','E6AB65','a56131'),('rahmen','15544b','032624'),('messing','ffecaf','a66028')]:
 dim=310 if nm=='front' else 150
 x=np.linspace(0,1,1900)[None,:];y=np.linspace(0,1,dim)[:,None]
 grain=y+.025*np.cos(x*13+y*4)+.036*np.sin(x*11+y*2)
 tone=.16+.5*y+.06*np.sin(91*grain)+rng.normal(0,.021,grain.shape)+.095*np.cos(x*11)
 if nm in ('rahmen','messing'):
  tone=y*.66+.1*np.sin(x*10)+.11*np.sin(x*22)+.04*np.sin(y*17)
  if nm=='messing':tone+=.21*np.cos(y*13+x*11)
 save(plane(a,b,tone),nm)

