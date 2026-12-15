"""04 • 1-based inclusive editorial time, UHD focus plane 12 × 6.75"""
import json
cast=json.loads((root/'layout'/'cast.json').read_text())
chapters=[1,166,211,316,361,511,556,721,841,916,961,1126,1201]
names=['Coco stellt die Crew vor','Coco gibt an Remy','Remy entwirft den Test','Remy gibt an Emmi','Emmi formuliert um','Emmi reicht das iPad weiter','Secure • Wortarten','Secure • Koordinaten','Secure • Offene Antwort','Abgabe an Wilma','Wilma schlägt vor, die Lehrkraft entscheidet','Coco übergibt zurück']
for n,i in enumerate(chapters[:-1]):s.timeline_markers.new(names[n],frame=i)
def k(o,f,pos=None,rot=None,size=None):key(o,(f-1)/30,pos,rot,size)
def moves(o,table):
 for f,x,y,z,rx,ry,rz,*a in table:k(o,f,(x,y,z),(rx,ry,rz),*a)
 return o
def visible(o,start,end):
 if start>1:
  k(o,start-1,(120,0,0));k(o,start,(0,0,0))
 if end<1200:
  k(o,end,(0,0,0));k(o,end+1,(120,0,0))
 return o
def window(p,n,start,end=1200):
 return visible(group(n,p),start,end)
def sprite(p,n,x,y,w,h,top=1,last=1200,z=.018,rd=.02):
 b=window(p,n,top,last)
 tex=n+'.png' if n else None
 return panel(b,tex,w/100,h/100,rd,(x/100,y/100,z),name=n)
def paper(p,n,x,y,w,h,top=1,last=1200,z=.012,rd=.02):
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
def press(p,x,y,ww,hh,txt,txt2,at,start=1,stop=1200,mouse=True):
 a=group(txt,window(p,'Aktion',start,stop),(x,y,.04))
 rad=.122
 panel(a,None,ww,hh,rad,(0,-.026,0),'#142C8D','Tastenkante')
 panel(window(a,txt,1,at if txt2 else 1200),txt+'.png',ww,hh,rad,(0,0,.011))
 if txt2:panel(window(a,txt2,at+1,1200),txt2+'.png',ww,hh,rad,(0,0,.012))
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
 npz=np.load(root/'layout'/(n+('-kopf' if sc in [2,4,6,10] else '')+'.npz'))
 V=npz['v'].copy();T=npz['uv'];idxs=npz['idx'];count=npz['count'];meta=npz['meta'];npz.close()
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
 from mathutils import Euler
 u=T[:,0]*meta[4]-.5;v=(1-T[:,1])*meta[5]-.5;U=H/(meta[3]-meta[1])
 A,B=chapters[sc-1],chapters[sc]-1
 def anchor(h,j):
  return np.argmin((u-h)**2+(v-j)**2)
 def patch(h,j,ww,hh,feather=.52):
  return 1-soft(feather,1,np.sqrt(((u-h)/ww)**2+((v-j)/hh)**2))
 def track(*rows):return [(A+i,q) for i,q in rows]
 def pulse(i,d=9,a=1):return track((max(0,i-d),0),(i,a),(i+d+2,0))
 eyes=FACES[n]
 el=[anchor(ex,ey) for ex,ey,*_ in eyes]
 ekeys=[[],[]]
 def axis(nm,pivot,angles,weight,keys,shift=(0,0,0)):
  S=o.shape_key_add(name=nm);S.slider_min=-1.2;S.slider_max=1.6
  origin=P[anchor(*pivot)]
  R=np.array(Euler(tuple(map(radians,angles))).to_matrix(),dtype='f')
  D=P-origin;offset=weight[:,None]*(D@R.T-D+U*np.array(shift,dtype='f'))
  S.data.foreach_set('co',np.ascontiguousarray(P+offset,dtype='f').ravel())
  for i,q in keys:
   S.value=q;S.keyframe_insert(data_path='value',frame=i)
  for j,m in enumerate(el):
   if np.linalg.norm(offset[m])>.0001:ekeys[j].append((offset[m],keys))
 insert=sc in [2,4,6,10]
 assem=sc in (1,12) or insert
 cue=(14+idx*8) if insert else [29,93,115,142][idx] if sc==1 else 21+idx*4 if sc==12 else {3:40,5:38,11:65}[sc]
 hmask=soft(.387,.619,Y)
 turning=track((0,.14),(cue-14,-.24),(cue,.86),(cue+13,-.09),(B-A,.25))
 if sc==1 and idx==0:turning=track((0,-.52),(19,.34),(38,-.3),(51,.18),(64,.16),(84,-1.03),(117,-.58),(143,-.94),(164,-.5))
 if not assem:turning=track((0,-.6),(14,.86),(27,.12),(cue,.77),(cue+13,-.38),(B-A-26,.32),(B-A-12,-.86),(B-A,-.25))
 axis('01 · Hals | Nicken und Blick',(635,655),(5.5,-8.4,5.6),hmask,turning)
 axis('02 · Brust | Atemzug',(618,875),(-3.2,0,.18),soft(.17,.48,Y),track((0,0),(26,.87),(63,0),(92,.75),(132,-.13),(171,.8)),(0,7,5))
 axis('03 · Rumpf | Gewicht zum Partner',(584,900),(1.2,-4,-1.85),soft(.19,.62,Y),track((0,-.1),(cue-9,.56),(cue+8,-.52),(B-A-8,.57),(B-A,.4)))
 def part(name,origin,R,region,marks,shift=(0,0,0)):
  axis(name,origin,R,patch(*region),marks,shift)
 for j,(ex,ey,rx,ry,col,ang) in enumerate(eyes):
  suf=[' L',' R'][j];side=2*j-1
  if n!='wilma':
   off={'coco':[101,105],'remy':[121,131],'emmi':[113,124]}[n][j]
   part('Braue'+suf,(ex,ey-off),(1.4,-3.6,-7.2*side),(ex,ey-off,90,52),pulse(cue-6+j*4,10),(side*1,11,3))
  else:
   xx=[331,889][j]
   part('Ohrfeder'+suf,(xx,259),(5,5,side*7),(xx+side*87,247+j*93,174,145),pulse(cue+j*5,12))
  part('Augenfokus'+suf,(ex,ey),(0,-6,0),(ex,ey,rx*1.12,ry*1.06,.6),track((0,0),(cue-10,.15),(cue-6,.91),(cue+8,.91),(cue+12,0),(B-A-19,0),(B-A-13,-.73),(B-A,0)),(5.5,2.4,.4))
 beats={1:[7,15,23,33,45,68,77,92,106,119,135,149],3:[6,19,32,49,66],5:[5,16,25,37,48,62,70,83,98],11:[5,17,28,47,63,78,87],12:[6,19,35,48,58]}
 active=(n=='coco' or not assem) and not insert
 mouth=[(A,0)]
 for beat in beats[sc] if active else [cue]:
  mouth.extend(track((beat-3,0),(beat,.58+.35*sin(beat*.41)),(beat+4,0)))
 if n=='coco':
  part('Schnabel | Unterkiefer',(676,480),(8,1,1),(705,518,129,65,.4),mouth,(0,-14,5))
  for j,side in enumerate((-1,1)):
   part('Flosse | '+('links' if j==0 else 'rechts'),(670+side*178,605),(12,-4*side,side*15),(670+side*311,817,140,251,.49),pulse((28 if j==0 else 149) if sc==1 else 28+j*11,14))
  part('Fußspitze | Takt',(899,1075),(8,0,3),(924,924,106,115),pulse(cue+8,7))
 if n=='remy':
  part('Rüssel | Beugen',(740,470),(-7,6,9),(995,537,272,119),pulse(cue+1,19))
  part('Rüsselspitze | Zeigen',(944,559),(4,7,9),(1065,548,111,99),pulse(cue+7,9))
  for j,side in enumerate((-1,1)):
   xx=[235,1082][j]
   part('Ohr | '+str(j+1),(xx-side*160,391),(4,-side*17,side*3.1),(xx,440,249,302),pulse(cue+5+j*4,14))
   part('Tippfaust | '+str(j+1),(556+side*56,728),(6,2,side*3.2),(651+side*95,803,87,74),track(*[(i,(i//5+j)%2) for i in range(0,55,5)]),(0,-8,3))
  part('Schwanz | Schwung',(339,892),(5,3,-8),(277,806,112,118),pulse(cue-8,12))
 if n=='emmi':
  part('Kiefer | Sprechen',(560,538),(4,2,0),(542,590,115,57),mouth,(1,-8,4))
  for j,side in enumerate((-1,1)):
   xx=[436,893][j]
   part('Ohrspitze | '+str(j+1),(xx,336+j*75),(3,side*12,side*6.2),(xx,201+j*101,123,159),pulse(cue-4+j*9,8))
  part('Pfote | Textmarker',(500,789),(2,-3,9),(375,704,127,164),pulse(cue+3,18))
  part('Schweif | Gegenbewegung',(490,1012),(-5,9,-7),(308,933,200,189),pulse(cue+10,19))
  part('Blatt | Kante',(796,909),(0,-9,4),(847,817,157,173),pulse(cue-4,17))
 if n=='wilma':
  part('Schnabel | Antwort',(536,593),(5,2,1.3),(549,625,78,42),mouth,(0,-10,5))
  part('Schreibflügel | Haken',(280,839),(5,1,6.6),(382,849,244,197),pulse(cue+6,17))
  part('Flügel | Papier halten',(949,941),(0,-8,-3),(909,1001,149,191),pulse(cue+14,11))
  part('Brustfedern | Nachlauf',(529,1002),(-2,3,1.2),(569,1151,222,102),pulse(cue+3,17),(0,5,1))
 blinks={(1,0):[(47,0),(121,2)],(1,1):[(39,2),(144,2)],(1,2):[(59,2),(152,2)],(1,3):[(29,2),(106,2)],(3,0):[(26,2),(89,2)],(5,0):[(25,2),(117,0)],(11,0):[(19,2),(102,2)]}
 ticks=blinks.get((sc,idx),[([33,11,49,20][idx],0 if idx==0 else 2)])
 if insert:ticks=[(8 if idx==0 else 35,2)] if n in ['remy','emmi'] else []
 for j,(ex,ey,rx,ry,col,ang) in enumerate(eyes):
  lid(p,n,j,P[el[j]],U,rx,ry,col,ang,ekeys[j],[(A+f,e<2) for f,e in ticks if e==2 or e==j])
def stage(sc):
 a=window(None,names[sc-1],chapters[sc-1],chapters[sc]-1 if sc!=7 else 915)
 bg=sc if sc not in [4,6,10] else 2
 panel(a,'studio%d.jpg'%bg,14.4*(1+.85/18),8.1*(1+.85/18),.002,(0,0,-.85))
 for j,act in enumerate(cast[str(bg)]):mascot(a,*act,sc,j)
 return a
cam.data.clip_start=.4
def camtrack(t):
 for f,x,y,z in t:k(cam,f,(x,y,z))
