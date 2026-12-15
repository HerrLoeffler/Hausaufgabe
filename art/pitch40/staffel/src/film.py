"""One iPad, four hand-offs. The cut alternates the shared stage and the bezel close-up."""
camtrack([(1,-.38,.10,18.85),(42,-.22,.04,18.28),(83,-.06,0,18.15),(119,.09,0,18.0),(165,.12,0,18.18),
 (166,0,0,18.4),(188,0,0,17.35),(210,0,0,18.1),
 (211,0,.06,18.4),(250,.02,0,18.03),(286,-.08,-.01,17.85),(315,0,0,18),
 (316,0,0,18.32),(339,0,0,17.2),(360,0,0,18.14),
 (361,.04,.05,18.5),(396,0,0,18.14),(465,-.11,0,17.78),(510,.03,0,18.1),
 (511,0,0,18.27),(533,0,0,17.47),(555,0,0,18),
 (556,0,.01,18.18),(591,0,0,18.12),(661,0,.015,18.07),(720,.04,0,17.94),(765,-.05,.03,18.04),(840,0,0,18.12),(880,.015,0,18.02),(915,0,0,18.17),
 (916,0,0,18.35),(938,0,0,17.41),(960,0,0,18.04),
 (961,.02,0,18.38),(1008,-.01,0,18.07),(1082,-.12,.02,17.79),(1125,0,0,18.06),
 (1126,-.05,.02,18.87),(1163,0,0,18.16),(1185,0,0,18),(1200,0,0,18)])
# Speaker in a single quiet line, independent of the dolly compensation.
for j,(lo,hi,w,who,line) in enumerate(json.loads((root/'layout'/'zeilen.json').read_text())):
 c=group(who+'  /  '+line,window(cam,'Lesefassung',lo,hi))
 c.location=(0,-2.798*11.5/18,-11.5);c.scale=(11.5/18,)*3
 panel(c,'sub%d.png'%j,w/100,.56,.165)
a=stage(1);logo=label(a,0,2.38,4.12,1)
for j,(n,x,y,h) in enumerate(cast['1']):
 F=[8,87,111,135][j]
 b=group('Vorstellung '+n,a)
 panel(b,'cast%d.png'%j,2.32,.75,.107)
 panel(b,None,1.77,.018,.009,(0,-.372,.015),['#87dfff','#b0c9ff','#ffb373','#ffce86'][j])
 moves(b,[(max(1,F-10),x,-2.04,.08,0,0,0,.001),(F+1,x,-1.92,.1,0,0,0,1.04),(F+8,x,-1.92,.09,0,0,0,1),(165,x,-1.92,.09,0,0,0,1)])
# Hands attach to one rail in device space. Only the kinematic root moves while load is shared.
def pass_ipad(sc,first,second,face):
 a=stage(sc);F=chapters[sc-1]
 sockets={}
 for idx,act in enumerate([first,second]):
  if act=='klasse':continue
  side=idx*2-1
  h={'remy':5.83,'emmi':6.42,'coco':6.06,'wilma':6.04}[act]
  shift={'remy':-.33,'emmi':-.21,'coco':-.09,'wilma':.04}[act]
  b0=group('Mitspiel  /  '+act,a)
  sockets[act]=b0
  brust(b0,act,side)
  other(b0,act,side,F)
  headpiece=group('Schädel',b0)
  if side==1 and act=='remy':
   headpiece.scale.x=-1;side=-1
  mascot(headpiece,act,side*4.29+shift,(3.045 if act=='wilma' else 2.85)-h,h,sc,idx)
  if idx==0:
   moves(b0,[(F,-.06,0,0,0,0,0),(F+19,.12,.08,0,0,0,0),(F+44,-.36,-.14,0,0,0,0)])
  else:
   moves(b0,[(F,.51,-.25,0,0,0,0),(F+17,-.17,.1,0,0,0,0),(F+44,.075,.02,0,0,0,0)])

 panel(a,'theke.png',12.4,1.7,.01,(0,-3.04,3.54))
 b=group('iPad  /  '+first+' → '+second,a);device(b,10,5.36,tab=True)
 panel(b,face+'.png',10,5.36,.19)
 seq=[(0,-1.22,-.12,1.48,7,-11,5,.563),(9,-.72,.09,1.96,2,-6.8,2.15,.577),
      (17,-.265,.167,2.12,-.36,-2,.54,.583),(22,0,.11,2.13,-1,1.6,-.28,.585),
      (29,.30,.015,2.08,.38,4,-1.7,.58),(38,.89,.105,1.91,2.7,7,-2.55,.58),(44,1.21,.08,1.71,4,10,-3.75,.559)]
 moves(b,[(F+i,x*.52,y-.39,z+.70,rx,ry,rz,q*.88) for i,x,y,z,rx,ry,rz,q in seq])
 b['Geber']=first;b['Empfänger']=second
 b['Last geteilt']=[F+17,F+29]
 for name,side in [(first,-1),(second,1)]:
  hand=griff(b,name,side,F)
  if name!='klasse':bogen(a,b,hand,sockets[name],F,side,name)
 return b
pass_ipad(2,'coco','remy','welcome')
pass_ipad(4,'remy','emmi','deck')
pass_ipad(6,'emmi','klasse','party')
pass_ipad(10,'klasse','wilma','done')
def task(sc):
 a=stage(sc)
 b=group('iPad  /  '+names[sc-1],a)
 device(b,10,5.36,tab=True)
 F,G=chapters[sc-1],chapters[sc]-1
 moves(b,[(F,-1.49,.085,1.77,3,7,-1.84,.608),(F+15,-1.96,.14,1.06,1.2,2,.61,.654),(F+47,-1.93,.16,1.01,0,-1.9,-.18,.664),(G-15,-1.91,.145,.95,.8,2,.27,.665),(G,-1.76,.08,1.45,3.8,5.4,-1.27,.64)])
 return b
def face(b,name,lo,hi):
 a=window(b,name,lo,hi);panel(a,name+'.png',10,5.36,.19)
 return a
b=task(3)
a=face(b,'create',211,252)
press(a,2.95,-1.94,3.05,.75,'go',None,252)
a=face(b,'ready',253,315)
for j in range(3):
 t=253+j*3;v=j-1
 d=group('Aufgabe %d'%(j+1),window(a,'Galerie',t,315))
 device(d,2.78,3.26,card=True);panel(d,'card%d.png'%j,2.78,3.26,.224)
 moves(d,[(t,.66+.6*v,-.87,1.15,30,-15*v,-8*v,.014),(t+7,v*2.83,-.13,1.02,6,-13*v,-5*v,.86),(t+14,v*3.085,-.45,.31,0,-5*v,-1.5*v,1.017),(t+20,v*3.08,-.45,.266,0,-4*v,-1.4*v,1),(306,v*3.08,-.45,.244,.45,-2*v,-.9*v,.98),(315,v*3.06,-.50,.172,0,0,0,.98)])
b=task(5);a=face(b,'raw',361,397)
press(a,2.95,-1.94,3.05,.75,'change',None,396)
a=face(b,'party',398,510)
press(a,2.95,-1.94,3.05,.75,'save','saved',501)
# A single closed-to-open sweep of the page, bevel showing its front edge.
turn=group('Emmi  /  26 : 4',window(b,'Aufgeschlagen',391,404))
for f,v in [(391,.0),(396,.996),(398,.99),(404,0)]:k(turn,f,(0,.02,.155),(0,0,0),(.0001+v,1,1))
panel(turn,None,9.96,5.26,.14,(0,0,0),'#e1eaff')
panel(turn,'mark.png',1,1,.04,(0,0,.02))
a=stage(7);tab=group('iPad  /  Klasse',a)
device(tab,10,5.36,tab=True)
moves(tab,[(556,.19,.345,.95,2,4.2,-1,.826),(569,0,.33,.62,.9,-1.7,.32,.852),(579,0,.32,.58,.35,-.4,0,.856),(597,0,.0,.63,0,.75,0,.979),(629,-.025,0,.69,.01,-1.1,-.27,.987),(685,.025,.02,.6,.35,.87,.27,.995),(714,0,.025,.66,.28,1.3,0,.98),(723,0,.03,.69,1.1,3.9,.15,.961),(753,0,0,.6,.7,-.65,-.13,.984),(798,-.024,.02,.66,.36,1.15,.16,.99),(842,.014,0,.62,.22,-.53,.1,.98),(879,0,.015,.69,.02,.15,0,.994),(906,0,.02,.62,.2,.4,-.14,.98),(915,-.187,.06,.98,2.8,-3.3,1.52,.88)])
def tabface(n,f1,f2):
 u=window(tab,n,f1,f2)
 panel(u,n+'.png',10,5.36,.19)
 return u
def pos(x,y,z=.02):return (x/100-5,2.68-y/100,z)
def item(p,token,x,y,w,h,t,u=1200,z=.024,r=.007):
 return sprite(p,token,x-500,268-y,w,h,t,u,z,r)
def touchmark(p,x,y,f,h=.2):
 a=group('Berührung',window(p,'Kontakt',f-1,f+7))
 ring(a,'Touch',h,.014,'#5064A6','#8292DE',1,52,10)
 for dt,u in [(-1,.001),(2,.71),(5,1.1),(7,.001)]:k(a,f+dt,pos(x,y,.103),size=u)
def tooltabs(p,token,coord,w,h,intervals):
 for j,(x,y) in enumerate(coord):
  for low,high,active in intervals:
   item(p,token+str(j)+str(int(active==j)),x,y,w,h,low,high)
def stylus(p,stations,start,end):
 a=group('Eingabestift',window(p,'Hand des Schülers',start,end));pen=pencil(a)
 pen.scale=(.95,1.25,1)
 for j,(f,x,y) in enumerate(stations):
  if j==0:k(a,start,pos(x+247,y+170,.75),(34,0,-133),.8)
  if j:
   g,x0,y0=stations[j-1];t=round((g+f)/2)
   k(a,t,pos((x+x0)/2+11,(y+y0)/2+24,.48),(34,2,-129+(j%3)*3),1)
  for off,dz in [(-3,.164),(0,.078),(2,.143)]:
   k(a,f+off,pos(x,y,dz),(33,0,-130+(j%3)*4),1)
  touchmark(p,x,y,f)
 k(a,end,pos(x+168,y+135,.7),(28,0,-118),.88)
words=tabface('text',556,720)
tooltabs(words,'tool',[(364,232),(599,232)],205,55,[(556,573,2),(574,630,0),(631,720,1)])
for j,(x,y,w,t) in enumerate([(680,322,178,592),(320,403,171,610),(335,322,144,649),(665,403,186,670)]):
 item(words,'word%d0'%j,x,y,w,66,556,t-1)
 o=item(words,'word%d1'%j,x,y,w,66,t)
 for dt,q in [(0,1),(3,1.041),(7,1)]:k(o,t+dt,size=q)
press(words,3.655,-2.205,1.94,.49,'next',None,709,mouse=False)
stylus(words,[(574,401,235),(592,715,332),(610,364,412),(631,635,237),(649,375,330),(670,728,413),(709,915,492)],557,719)
graph=tabface('graph',721,840)
tooltabs(graph,'point',[(227,277),(227,369)],377,71,[(721,733,2),(734,780,0),(781,840,1)])
for j,(x,y,f,clr) in enumerate([(642,175,756,'#1954c0'),(816,349,804,'#d45714')]):
 a2=group('Antwort '+('B' if j else 'A'),window(graph,'Schüler setzt',f,840))
 panel(a2,None,.35,.35,.174,(0,0,.001),'#ffffff','Außenkante')
 panel(a2,'pointlabel%d.png'%j,.306,.306,.152,(0,0,.015))
 for dt,q in [(0,.65),(3,1.16),(7,1)]:k(a2,dt+f,pos(x,y,.042),size=q)
press(graph,3.655,-2.205,1.94,.49,'next',None,832,mouse=False)
stylus(graph,[(734,370,281),(756,642,175),(781,364,375),(804,816,349),(832,913,491)],721,840)
query=tabface('open',841,915)
item(query,'student',207,357,278,61,852)
mask=panel(window(query,'Schüler schreibt',852,878),None,2.81,.68,.01,(0,0,.037),'#f6f8fd')
for t in range(852,879):
 u=(t-852)/26;k(mask,t,pos(207+141*u,357,.04),size=(max(.001,1-u),1,1))
press(query,3.655,-2.205,1.94,.49,'send','sent',906,mouse=False)
stylus(query,[(906,913,491)],886,915)
b=task(11);a=face(b,'wilma',961,1125)
for tex,x,y,w,h,t in [('right',251,339,403,60,994),('reason',709,355,487,91,1027),('pts',322,462,545,75,1035)]:
 el=item(a,tex,x,y,w,h,t,r=.10 if tex=='pts' else .001)
 moveIn(el,t,d=6,dy=-.05,amount=.022)
press(a,2.95,-1.94,3.05,.75,'accept','accepted',1107,1037)
a=stage(12);brand=label(a,0,2.09,5.47,1126)
glyph(a,'gradecrew.de',2.24,-1.12,1.106,'#c9ddff','Bold',.009)
paint()
