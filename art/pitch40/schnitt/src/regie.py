"""03.2 • 1-based inclusive editorial time, UHD focus plane 12 × 6.75"""
import json
cast=json.loads((root/'layout'/'cast.json').read_text())
chapters=[1,85,196,307,439,583,697,829,901]
names=['Coco • Wie kann ich dir helfen?','Remy • Testerstellung','Aufgabenbeispiele','Emmi • Alltagsaufgabe','Secure • Wortarten','Secure • Koordinaten','Wilma • Deine Entscheidung','GradeCrew']
for n,i in enumerate(chapters[:-1]):s.timeline_markers.new(names[n],frame=i)
def k(o,f,pos=None,rot=None,size=None):key(o,(f-1)/30,pos,rot,size)
def moves(o,table):
 for f,x,y,z,rx,ry,rz,*a in table:k(o,f,(x,y,z),(rx,ry,rz),*a)
 return o
def visible(o,start,end):
 if start>1:
  k(o,start-1,(120,0,0));k(o,start,(0,0,0))
 if end<900:
  k(o,end,(0,0,0));k(o,end+1,(120,0,0))
 return o
def window(p,n,start,end=900):
 return visible(group(n,p),start,end)
def sprite(p,n,x,y,w,h,top=1,last=900,z=.018,rd=.02):
 b=window(p,n,top,last)
 tex=n+'.png' if n else None
 return panel(b,tex,w/100,h/100,rd,(x/100,y/100,z),name=n)
def paper(p,n,x,y,w,h,top=1,last=900,z=.012,rd=.02):
 return sprite(p,n,x-340,233-y,w,h,top,last,z,rd)
def moveIn(o,f,d=7,dx=0,dy=-.15,amount=.1):
 v=o.location.copy()
 for t,h,sc in [(f,1,.00001),(f+d,.05,1+amount),(f+d+4,0,1)]:
  k(o,t,(v.x+dx*h,v.y+dy*h,v.z),size=sc)
def pointer(p,x,y,f,h=1.):
 a=group('Entscheidung',window(p,'Klick',f-17,f+10))
 def shape(j,z,c,dx=0,dy=0):
  a0=[(0,0),(.04,-.359),(.13,-.27),(.203,-.402),(.269,-.364),(.191,-.236),(.317,-.211)]
  mesh('Mauszeiger',[(dx+u*j,dy+v*j,z) for u,v in a0],[(0,1,2),(2,3,4,5),(0,2,5),(0,5,6)],c,a)
 shape(1.09,0,'#506389',-.006,-.013);shape(1.064,.003,'#FFFFFF');shape(.812,.007,'#122044',.026,-.047)
 for dt,dx,dy,k0 in [(-17,1.3,-1.03,.01),(-13,.78,-.62,.92),(-5,.14,-.07,1.08),(0,0,0,.79),(4,.035,-.03,.95),(10,.25,-.2,.001)]:
  k(a,f+dt,(x+dx,y+dy,.11),size=h*k0)
def press(p,x,y,ww,hh,txt,txt2,at,start=1,stop=900,mouse=True):
 a=group(txt,window(p,'Aktion',start,stop),(x,y,.04))
 rad=.122
 panel(a,None,ww,hh,rad,(0,-.026,0),'#142C8D','Tastenkante')
 panel(window(a,txt,1,at if txt2 else 900),txt+'.png',ww,hh,rad,(0,0,.011))
 if txt2:panel(window(a,txt2,at+1,900),txt2+'.png',ww,hh,rad,(0,0,.012))
 for off,dz,q in [(-14,.03,1),(-5,.045,1.034),(0,.03,.952),(4,.041,1.018),(9,.03,1)]:k(a,at+off,(x,y,dz),size=q)
 if mouse:pointer(p,x+ww*.32,y-.04,at)
 return a
def glyph(p,t,w,x,y,col='#FFFFFF',weight='Bold',depth=.02):
 o=lettering(p,t,w,col,weight,depth=depth)
 o.location=(x,y,.012)
 return o
def label(p,x,y,W,F):
 a=group('Wortmarke',p)
 d=W*.18
 ico=group('Signet',a,(-W*.5+d*.5,0,0))
 edge(ico,d,d,d*.20,[(-.007,-.002,'#FFFFFF',.05),(.022,-.025,'#B7CDF8',.5),(.02,-.102,'#6B80D3',.86),(.00,-.125,'#3941B8',.67)])
 panel(ico,'mark.png',d,d,d*.20)
 title=glyph(a,'GradeCrew',W*.767,-W*.267,0)
 moves(ico,[(F,-W*.5+.5*d,0,.19,1,-17,3,.94),(F+13,-W*.5+.5*d,0,0,0,6,-3,1.045),(F+23,-W*.5+.5*d,0,0,0,0,0,1)])
 a.location=(x,y,.15)
 return a
# Relief with a registered focal surface. All 4 brand albedos are used as supplied.
# Rotations take place in the real volume. The frame nearest the reference has an exact perspective projection.
def mascot(p,n,x,y,H,sc,idx):
 npz=np.load(root/'layout'/(n+'.npz'))
 V=npz['v'].copy();T=npz['uv'];idxs=npz['idx'];count=npz['count'];npz.close()
 X,Y,Z=V.T
 P=V*H
 P[:,0]+=x;P[:,1]+=y
 P[:,:2]*=(1-P[:,2:]/18)
 me=bpy.data.meshes.new('Original • '+n)
 me.vertices.add(len(P));me.vertices.foreach_set('co',np.ascontiguousarray(P,dtype='f').ravel())
 me.loops.add(len(idxs));me.loops.foreach_set('vertex_index',idxs)
 me.polygons.add(len(count));me.polygons.foreach_set('loop_start',np.array(np.cumsum(count)-count,dtype=np.int32))
 me.update(calc_edges=True)
 uv=me.uv_layers.new()
 uv.data.foreach_set('uv',np.ascontiguousarray(T[idxs],dtype='f').ravel())
 o=obj(n.capitalize()+' • Originalrelief',me,p)
 me.materials.append(mat('#ffffff','../../assets/'+n+'.png'))
 o['Vorlage']=n+'.png';o['Standfläche']='Markenmaß bis zur letzten sichtbaren Deckung'
 o.shape_key_add(name='Grundhaltung')
 def soft(lo,hi,Y):
  Q=np.clip((Y-lo)/(hi-lo),0,1);return Q*Q*(3-2*Q)
 def axis(nm,pivot,angles,weight,keys):
  S=o.shape_key_add(name=nm)
  S.slider_min=-1.;S.slider_max=1.6
  from mathutils import Euler
  axis=np.array([x+pivot[0]*H,y+pivot[1]*H,pivot[2]*H],dtype='f')
  R=np.array(Euler(tuple(map(radians,angles))).to_matrix(),dtype='f')
  D=P-axis
  M=P+weight[:,None]*(D@R.T-D)
  S.data.foreach_set('co',np.ascontiguousarray(M,dtype='f').ravel())
  for i,q in keys:
   S.value=q;S.keyframe_insert(data_path='value',frame=i)
 A,B=chapters[sc-1],chapters[sc]-1
 head=soft(.42,.67,Y)
 if sc==8:
  wink=[(829,0),(841+idx*2,.23),(852+idx*2,0),(864+idx*2,1),(877+idx, .63),(900,.63)]
  axis('Blick zur Bühne',(0,.52,.06),(-2.2,-6.5,2.4),head,wink)
  return
 table={
  'coco':[(1,.52),(10,-.27),(19,-.45),(26,.04),(38,.66),(47,.36),(55,-.16),(65,-.75),(78,-.95),(84,-.74)],
  'remy':[(85,-.38),(98,.42),(110,.25),(125,-.38),(136,.56),(149,.32),(158,-.19),(167,.88),(179,-.31),(195,-.5)],
  'emmi':[(307,-.45),(319,-.2),(329,.75),(345,-.15),(355,.4),(368,.72),(380,-.36),(397,-.03),(411,.85),(421,.15),(438,-.3)],
  'wilma':[(697,-.68),(718,.37),(735,-.33),(752,.72),(763,.34),(780,-.4),(798,.08),(813,.16),(819,.81),(827,-.23)]}
 axis('Kopf • Impuls',(0,.47,.074),(5.5,-7.2,3.8),head,table[n])
 axis('Brust • Gewichtsverlagerung',(0,.2,.08),(-3,3,1.58),soft(.17,.56,Y),[(A,0),(A+19,.62),(A+44,-.55),(B-20,.35),(B,0)])
 if n=='coco':
  axis('Flosse • Übergabe',(.18,.445,.06),(14,0,17),soft(.24,.34,X)*soft(.22,.29,Y)*(1-soft(.405,.565,Y)),[(1,0),(11,.16),(19,.8),(31,.2),(54,0),(66,1),(81,.34)])
 if n=='remy':
  axis('Rüssel • Anschlag',(.103,.55,.13),(-8,8,7.1),soft(.17,.31,X)*soft(.47,.52,Y)*(1-soft(.594,.66,Y)),[(85,.22),(101,.46),(130,-.36),(146,.46),(160,.6),(167,-.43),(175,.2),(186,0)])
 if n=='emmi':
  axis('Marker • Antwort',(-.114,.43,.105),(0,0,-8),soft(.34,.404,Y)*(1-soft(.53,.608,Y))*(1-soft(-.14,-.088,X)),[(307,0),(336,.1),(348,.69),(357,.41),(370,0),(402,.21),(426,-.12)])
 if n=='wilma':
  axis('Schreibflügel • Korrektur',(-.22,.415,.08),(2,0,6),soft(.23,.36,Y)*(1-soft(.47,.6,Y))*(1-soft(-.11,.037,X)),[(697,.0),(733,.4),(752,.84),(766,.07),(800,.17),(816,.0)])
def stage(sc):
 a=window(None,names[sc-1],chapters[sc-1],chapters[sc]-1 if sc!=5 else 696)
 # The printed contact texture has 14.4 units of overscan.
 panel(a,'studio%d.jpg'%sc,14.4*(1+.065/18),8.1*(1+.065/18),.002,(0,0,-.065))
 for j,act in enumerate(cast[str(sc)]):mascot(a,*act,sc,j)
 return a
def camtrack(t):
 for f,x,y,z in t:k(cam,f,(x,y,z))
cam.data.clip_start=.4
camtrack([(1,-.38,.05,17.42),(25,0,.01,18),(57,.085,0,17.78),(84,.12,.02,17.43),
 (85,-.03,.08,18.34),(112,0,0,18.06),(160,-.08,-.03,17.81),(185,-.14,-.05,17.78),(195,-.1,0,17.93),
 (196,0,0,18.35),(245,0,.12,18.1),(284,.09,0,18.15),(306,-.18,.03,17.6),
 (307,-.23,0,18.61),(340,.0,0,18.1),(372,-.1,-.06,17.84),(421,-.04,0,17.84),(438,.07,0,18.3),
 (439,0,0,18.3),(505,.06,-.09,17.98),(575,.0,0,18.07),(609,-.055,0,18.12),(667,.045,.02,18),(696,0,0,18.11),
 (697,-.03,.02,18.52),(718,0,0,18.11),(756,-.11,-.02,17.75),(815,-.07,-.09,17.9),(828,0,0,18.08),
 (829,0,-.22,18.89),(855,0,-.02,18.15),(878,0,0,18),(900,0,0,18)])
