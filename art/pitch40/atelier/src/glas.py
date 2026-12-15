"""Spatial interface on a single shared piece of glass. UI grid 1000 x 536."""
def world(x,y):return ((x-500)*.01,(268-y)*.01)
def tile(n,x,y,w,h,top=1,last=1200,z=.018,rd=.02,p=None):
 return sprite(tablet if p==None else p,n,x-500,268-y,w,h,top,last,z,rd)
def layer(n,a,b):
 q=window(tablet,'Glas • '+n,a,b)
 panel(q,n+'.png',10,5.36,.19)
 return q
def button5(n,x,y,w,at,lo,hi,hold=True,student=False):
 return press(tablet,*world(x,y),w/100,.60,n,n+'Ok' if hold else '',at,lo,hi,not student)
def lift(q,f,dy=.04,scale1=1.05):
 home=q.location.copy()
 for dt,h,j in [(-3,0,1),(0,-.038,.954),(5,dy,scale1),(9,0,1)]:
  k(q,f+dt,home+Vector((0,h,abs(h)*.32)),size=j)
def halo(x,y,f,base='#148772',shine='#c9fbe1',rad=.221):
 tap=group('Glasimpuls',window(tablet,'Kontakt',f-1,f+9))
 ring(tap,'Berührung',rad,.022,base,shine,1,62,7)
 for dt,c0 in [(-1,.005),(1,.58),(5,1.17),(9,1.41)]:
  k(tap,f+dt,(*world(x,y),.094),size=(c0,c0,c0 if dt<7 else .3))
def status(tag,fr,to,x,y,w,h,enter=8):
 el=tile(tag,x,y,w,h,fr,to,.044,.126)
 moveIn(el,fr,enter,0,-.146,.035)
 return el
layer('start',132,167)
layer('thema',168,255)
for j,(lo,hi) in enumerate([(206,209),(210,213),(214,216),(217,255)]):
 tile('eingabe'+str(j),247,300,346,71,lo,hi)
status('eingabe4',227,255,767,300,142,71,5)
pointer(tablet,*world(890,302),226,.91)
halo(890,302,226,rad=.18)
button5('create',811,439,260,252,168,255,False)
layer('entwurf',256,347)
for i in range(3):
 x=(i-1)*3.025
 p=group('Testvorschau '+str(i+1),window(tablet,'Auffächern',258+4*i,347))
 panel(p,None,2.822,2.87,.184,(.024,-.045,0),'#a0b7ad','Kartenkante')
 panel(p,'karte'+str(i)+'.png',2.8,2.84,.177,(0,0,.03))
 a0=258+i*4
 for dt,off,ay,az,q in [(0,.17,69,-6,.025),(6,.62,32,8,.814),(12,.93,6,1,1.044),(18,1,0,0,1)]:
  k(p,a0+dt,(x*off,-.833+.92*(off-1),.061+(1-off)*1.69+i*.022),(4*(off-1),(i-1)*ay,(i-1)*az),q)
 if i==2:
  for f,z,a in [(294,.11,1),(301,.32,1.034),(311,.13,1),(317,.11,1),(335,.32,1.044),(347,.66,1.12)]:
   k(p,f,(x,-.833,z),size=a)
# Emmi exchanges the calculation for an open question. The six boxes are countable.
layer('rechnen',348,378)
button5('edit',818.5,448,247,377,348,378,False)
layer('neu',379,501)
for j in range(6):
 x=(j-2.5)*1.465
 card=group('Hochbeet '+str(j+1),window(tablet,'Wachsen',389+4*j,501))
 panel(card,'beet'+str(j)+'.png',1.35,.91,.17)
 for dt,sy,a,b0 in [(0,.04,-51,-.18),(6,.9,-11,.05),(10,1.075,3,.064),(15,1,0,0)]:
  k(card,389+4*j+dt,(x,-.856+b0,.046+.25*abs(b0)),(a,0,0),sy)
button5('save',838,462,208,468,381,501)
# Secure. A continuous ceramic pencil indicates the individual interactions.
layer('satz',502,690)
words=json.loads((root/'layout'/'woerter.json').read_text())
actions1=[(539,156,256,1),(559,*words['3'][:2],1),(578,*words['5'][:2],1),
 (601,396,256,2),(619,*words['1'][:2],2),(640,*words['6'][:2],2),(681,852,491,0)]
def inks(i,x,y,w,periods):
 for j,(f,t,selected) in enumerate(periods):
  q=tile('tinte'+str(i)+str(int(selected)),x,y,w,63,f,t,.029,.302)
  if selected:lift(q,f,.026,1.045)
inks(0,156,256,202,[(502,538,0),(539,600,1),(601,690,0)])
inks(1,396,256,243,[(502,600,0),(601,690,1)])
for o5,fr in [('3',559),('5',578),('1',619),('6',640)]:
 x,y,w=words[o5]
 tile('wort'+o5+'0',x,y,w,57,502,fr-1,.026,.057)
 el=tile('wort'+o5+'1',x,y,w,57,fr,690,.027,.077)
 lift(el,fr,.031,1.023)
button5('forward',852,491,180,681,502,690,False,True)
layer('plan',691,810)
inks(2,170,290,234,[(691,704,0),(705,751,1),(752,810,0)])
inks(3,170,414,234,[(691,751,0),(752,810,1)])
actions2=[(705,170,290,2),(727,619,217,2),(752,170,414,1),(774,796,335,1),(804,852,491,0)]
for j,(x,y,fr,kind,sz,theta) in enumerate([(619,217,727,sonne,.877,-11),(796,335,774,beere,1.045,9)]):
 xx,yy=world(x,y)
 point=tile('punkt'+str(j),x,y,37,37,fr,810,.086,.18)
 splay(point,[(fr,.24),(fr+4,1.19),(fr+8,1)])
 plant=kind(window(tablet,'Am Pflanzort',fr+2,810))
 for dt,q,ay,az in [(2,.001,26,3),(8,.7,12,-5),(15,1.06,2,2),(20,1,-1,0),(31,1,2,-2),(37,1,0,.2)]:
  if fr+dt>810:continue
  k(plant,fr+dt,(xx,yy+.17,.219),(0,theta+ay,az),sz*q)
button5('forward',852,491,180,804,691,810,False,True)
layer('schreiben',811,898)
for j,(lo,hi) in enumerate([(833,839),(840,842),(843,845),(846,848),(849,853),(854,898)]):
 tile('nein'+str(j),176,406,210,58,lo,hi)
button5('submit',843,491,198,895,811,898,True,True)
actions3=[(833,103,406,0),(895,843,491,0)]
layer('fertig',899,954)
# One pencil. Pressure changes tilt, Z clearance and nib travel between targets.
def hand(start,stop,list5):
 pen=pencil(window(tablet,'Schülerstift',start,stop))
 x0,y0=world(*list5[0][1:3])
 k(pen,start,(-.63 if start>600 else -3.4,-3.69,.55),(42,0,-143),.86)
 for i,(f,x,y,clr) in enumerate(list5):
  xx,yy=world(x,y)
  hue=[('#11816b','#b0e5ca'),('#ea7119','#ffe196'),('#176fc0','#b1e6ff')][clr]
  halo(x,y,f,*hue,.219 if clr else .17)
  angle=-131-10*(xx/4)+6*sin(f)
  for off,a,b0,d,alpha,beta in [(-5,.26,-.32,.32,35,-6),(-1,.037,-.048,.12,29,-1),(0,0,0,.038,24,0),(2,.013,-.009,.08,27,.5),(6,.27,-.32,.38,34,4)]:
   k(pen,f+off,(xx+a,yy+b0,d),(alpha,-3,angle+beta),.88)
  if i+1<len(list5):
   f2,x2,y2,clr2=list5[i+1];x2,y2=world(x2,y2)
   if f2-f>16:
    k(pen,round((f2+f)/2),((xx+x2)*.5+.65,min(yy,y2)-.6,.64),(39,-2,angle+8),.88)
    if f2-f>33:
     k(pen,f+13,(xx+1.23,yy-1.42,.51),(36,0,-127),.88)
     k(pen,f2-13,(x2+.76,y2-1.03,.51),(34,0,-136),.88)
 k(pen,stop,(5.81,-3.86,.52),(28,0,-135),.86)
hand(523,690,actions1);hand(691,810,actions2);hand(818,905,actions3)
# Wilma presents a proposal. It remains editable until the teacher confirms.
layer('wertung',955,1110)
status('pruef0',981,1110,725,255,435,62,7)
status('pruef1',1010,1110,725,328,435,62,7)
status('vorschlag',1039,1092,725,405,435,69,7)
tile('entschieden',725,405,435,69,1093,1110,.044,.126)
button5('confirm',833,486,218,1092,1044,1110,True)

