"""Choreography. All graphics and hand contacts are parented to the actual fronts."""
# 01. The paper crosses the lens before it lands as Remy's new draft.
a=stage(1)
b=label(a,1.92,.56,6.03,1)
moves(b,[(1,1.87,.54,.54,-1,-2,0,.91),(17,1.84,.64,.56,0,1.2,0,1.007),(38,1.83,.64,.48,0,0,0,1),(66,1.86,.68,.5,0,-1.5,0,1),(84,1.1,.72,.28,2,-4,0,.95)])
intro=glyph(a,'Von der Idee zum Test.',5.44,-.89,-.63,'#D6E4FF','',.008)
moves(intro,[(1,-.82,-.79,.16,0,0,0,.93),(20,-.94,-.66,.25,0,0,0,1),(63,-.94,-.66,.25,0,0,0,1),(84,-1,-1,.1,0,0,0,.9)])
def corner(p):
 mesh('Violetter Falz',[(2.24,2.33,.012),(2.62,2.33,.012),(3.4,1.55,.012),(3.4,1.17,.012)],[(0,1,2,3)],'#6131ec',p)
def transition(t,d,which=1):
 a=group('Blatt vor der Linse',window(None,'Falz',t-15,t+12))
 screen(a,None,6.8,4.66,card=True)
 panel(a,None,6.8,4.66,.224,(0,0,0),'#ffffff')
 corner(a)
 # The fold and wordmark keep the passing surface visible up to the lens.
 panel(a,'mark.png',1.22,1.22,.19,(.09,.0,.024))
 for side in (-1,1):
  panel(a,None,2.1,.018,.008,(side*1.94,0,.012),'#d0dafa','Prägung')
 moves(a,[(t-15,d*9.6,-1.36,5.4,21,d*-24,-16,.46),(t-9,d*5.15,-.88,5.4,18,d*-21,-13,.88),
 (t-2,d*.99,-.21,6.8,5,d*-11,-8,1.52),(t,-.08,.02,6.9,-1,-d*1,-3,1.46),(t+5,-d*4.4,.74,6.6,-15,d*18,15,1.04),(t+12,-d*9.8,2.4,6.2,-28,d*26,24,.82)])
transition(85,1)
# 02. Ready workspace, no login or unrelated tutorial.
a=stage(2)
b=group('Entwurf',a)
device(b,6.8,4.66,card=True);panel(b,'remy.png',6.8,4.66,.224)
moves(b,[(85,-1.02,-.16,4.41,12,-16,4,.83),(98,-2.11,.0,.94,2,-5,.9,.946),(109,-2.08,0,.72,.8,-3,.18,.94),(149,-2.085,.01,.95,0,2,0,.941),(169,-2.07,-.015,1.15,-1,3.8,-.4,.943),(179,-2.1,0,.72,1,2,.8,.93),(195,-2.51,-1.8,.72,4,0,7,.89)])
paper(b,'seven',120,228,135,41,108)
paper(b,'topic',313,330,520,41,122)
m=panel(window(b,'Schreiben',122,155),None,5.21,.444,.005,(-.27,-.97,.024),'#f5f8ff','Einfügemarke')
for f in range(122,156):
 q=(f-122)/33;k(m,f,(-.27+2.606*q,-.97,.024),size=(max(.001,1-q),1,1))
caret=panel(window(b,'Cursor',122,159),None,.022,.28,.009,(-2.87,-.97,.031),'#6145EF')
for f in range(122,160):k(caret,f,(-2.87+min(3.71,5.21*(f-122)/33),-.97,.031))
press(b,1.86,-1.77,2.39,.56,'go','ready',167)
# 03. The task stack fans out directly from the button.
a=stage(3)
cards=[]
for j in range(5):
 d=j-1; e=j-3
 b=group('Fachkarte %s'%(j+1),window(None,'Galerie',177+j,306));cards.append(b)
 device(b,3.4,4.2,card=True)
 if j:
  panel(b,'fach%d.png'%j,3.4,4.2,.224)
 else:
  panel(window(b,'Vorher',1,228),'fach0leer.png',3.4,4.2,.224)
  panel(window(b,'Paar',229),'fach0.png',3.4,4.2,.224)
 def place(f,q):
  return (f,(q*3.71 if abs(q)<=1 else q*4.29),-.25,1.45 if q==0 else .78,1 if q==0 else 0,-q*8 if abs(q)<2 else -9*(1 if q>0 else -1),-q*1.65,.941)
 moves(b,[(177+j,-.30,-1.69,3.8-.31*j,0,0,0,.001),
 (187+j,-.73+.36*j,-.39+j*.015,5.63-.48*j,1,0,12-7*j,.58),
 (195,-1.05+.73*j,.1,6.7-.85*j,2.5,-1,13-10*j,1.089),
 (201,d*1.87,-.035,4.08-.8*j,2,0,6-4*j,1.007),
 place(215+2*j,d),place(245,d),place(258,j-2),place(272,e),place(289,e),
 (296,e*4-.44,-.21,2.11 if j==3 else .85,-1,-e*8,-2*e,.972),
 (306,-1.61 if j==3 else (e*8.81-.41),.0 if j==3 else -1.32,4.96 if j==3 else 1.56,0,6 if j==3 else -4*e,1 if j==3 else -5*e,1.16 if j==3 else .93)])
text1=glyph(a,'Aufgabenbeispiele',3.76,-1.88,2.63,'#e4f0ff')
moves(text1,[(196,-1.88,3.83,.54,0,0,0),(215,-1.88,2.57,.54,0,0,0),(288,-1.88,2.57,.54,0,0,0),(301,-1.88,4,.54,0,0,0)])
for j in range(2):
 b=cards[0];g=group('Echo • Wortpaar',window(b,'Treffer',226+j*2,238+j*2))
 x=(576 if j==0 else 954)/450-1.7;y=2.1-(600 if j==0 else 1017)/450
 ring(g,'Verbindung',.119,.012,'#168A82','#44DABB',1,54,8)
 for f,q in [(226,.001),(229,.87),(235,1.26),(238,.001)]:k(g,f+j*2,(x,y,.06),size=q)
# 04. Numbers and dimensions stay registered as the rectangle becomes timber.
a=stage(4)
b=group('Emmis Arbeitstisch',a)
device(b,6.8,4.66,card=True)
for t,lo,hi in [('rechteck',307,359),('terrasse',360,438)]:
 panel(window(b,'Auftragswechsel',lo,hi),t+'.png',6.8,4.66,.224)
moves(b,[(307,-1.68,0,2.47,1,5,1,.87),(320,-1.89,0,.92,1,2,.42,1.01),(341,-1.88,0,.84,0,-2,-.34,1),(371,-1.91,.055,1.01,0,-.8,0,1),(408,-1.88,.02,.84,.5,2,.24,1),(420,-1.86,0,1,0,.8,-.32,1),(438,-.07,-.12,3,2,-.84,.03,1.19)])
paper(b,'area',159,269,257,201)
for j in range(8):
 piece=paper(b,'bohle%d'%(j%4),35.5+(j+.5)*27.5,248.75,26.35,136.3,357+j*2,900,.034,.011)
 x,y,z=piece.location
 for dt,dz,beta,scv in [(0,.26,76,.01),(2,.09,36,.94),(4,0,0,1)]:
  k(piece,357+2*j+dt,(x,y,dz+z),(0,beta,0),scv)
press(b,2.00,-1.755,2.11,.56,'change',None,341,1,359)
press(b,2.00,-1.755,2.11,.56,'keep','kept',410,360)
def penpass(p,lf,at,end,x0,x1,y,c):
 h=group('Filzstrich',window(p,'Zeigestift',lf,end))
 pen=tool(h,at==750);pen.scale=(.92,.98,.92)
 moves(h,[(lf,4.1,.81,.81,32,1,-83,.03),(at-4,x0+.25,y+.24,.58,32,-1,-82,1),(at,x0,y,.07,33,1,-83,1),(end-7,x1,y,.07,34,2,-82,1),(end,5.3,y-.54,.93,21,0,-94,.23)])
penpass(b,347,358,379,-3.045,-.865,.54,'#ED6414')
# 05–06. One device through the two student interactions.
a=stage(5)
tab=group('GradeCrew Secure',a)
device(tab,10,5.36,tab=True)
moves(tab,[(439,0,-.035,2.16,2,-.55,.1,.952),(451,0,0,.48,1.8,-1,-.22,.98),(470,0,.036,.65,.38,1.04,.03,1),(511,.04,0,.62,0,-1.28,-.35,1),(543,0,.02,.61,.41,.42,.15,1),(573,0,.045,.72,0,1.1,0,1),(582,-.08,.02,.7,1.92,3.6,.18,.98),(596,0,0,.63,1,-1.68,-.08,1),(625,0,0,.6,.04,-1.26,.06,1),(662,-.02,0,.74,-.29,1.59,.18,1),(689,0,.01,.7,.62,-.23,-.16,1),(696,0,.0,.75,.77,-.32,0,.97)])
def tabface(n,f1,f2):
 u=window(tab,n,f1,f2)
 panel(u,n+'.png',10,5.36,.19)
 return u
def pos(x,y,z=.02):return (x/100-5,2.68-y/100,z)
def item(p,token,x,y,w,h,t,u=900,z=.024,r=.007):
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
words=tabface('text',439,582)
tooltabs(words,'tool',[(364,232),(599,232)],205,55,[(439,466,1),(467,519,0),(520,582,1)])
for j,(x,y,w,t) in enumerate([(680,322,178,484),(320,403,171,503),(335,322,144,534),(665,403,186,553)]):
 item(words,'word%d0'%j,x,y,w,66,439,t-1)
 o=item(words,'word%d1'%j,x,y,w,66,t)
 for dt,q in [(0,1),(3,1.041),(7,1)]:k(o,t+dt,size=q)
press(words,3.655,-2.205,1.94,.49,'next',None,573,mouse=False)
stylus(words,[(467,401,235),(484,715,332),(503,364,412),(520,635,237),(534,375,330),(553,728,413),(573,915,492)],447,581)
graph=tabface('graph',583,696)
tooltabs(graph,'point',[(227,277),(227,369)],377,71,[(583,647,0),(648,696,1)])
for j,(x,y,f,clr) in enumerate([(642,175,629,'#1954c0'),(816,349,670,'#d45714')]):
 a2=group('Antwort '+('B' if j else 'A'),window(graph,'Schüler setzt',f,696))
 panel(a2,None,.35,.35,.174,(0,0,.001),'#ffffff','Außenkante')
 panel(a2,'pointlabel%d.png'%j,.306,.306,.152,(0,0,.015))
 for dt,q in [(0,.65),(3,1.16),(7,1)]:k(a2,dt+f,pos(x,y,.042),size=q)
press(graph,3.655,-2.205,1.94,.49,'send','sent',689,mouse=False)
stylus(graph,[(603,370,281),(629,642,175),(648,364,375),(670,816,349),(689,913,491)],584,696)
# 07. The teacher decides. No grade automation is implied.
a=stage(7);b=group('Antwort lesen',a)
device(b,6.8,4.66,card=True)
panel(b,'wilma.png',6.8,4.66,.223)
moves(b,[(697,-1.87,.01,1.63,2,-6,1.05,.925),(710,-1.88,.01,.84,-1,-3,-.16,1),(758,-1.88,.02,.92,0,.7,-.14,1),(798,-1.86,.03,.87,0,1.62,0,1),(818,-1.85,.02,.84,.41,.9,-.05,1),(828,-1.79,-.08,.64,1,-.81,.22,.975)])
response=paper(b,'response',340,256,612,66,710,900,.02,.118)
moveIn(response,710,6,0,-.07,.009)
line=panel(window(b,'Beleg',750),None,1.29,.047,.021,(0,0,0),'#158766','Schatten')
for f,q in [(750,.01),(758,1)]:k(line,f,(-1.11+.645*q,-.427,.047),size=(q,1,1))
penpass(b,738,750,767,-1.11,.18,-.43,'#D83D3A')
for n,xx,yy,w,h,f in [('why',340,317,610,40,753),('missing',340,356,610,40,764),('pts',228.5,413,387,54,775)]:
 o=paper(b,n,xx,yy,w,h,f)
 moveIn(o,f,4,.035,-.028,.002)
press(b,2.00,-1.791,2.12,.55,'ok','yes',814,775)
# 08. Hold the wordmark and the four silhouettes. No fade to black.
a=stage(8);b=label(a,0,1.84,5.66,829)
moves(b,[(829,0,1.74,.22,-3,-4,-1,.87),(843,0,1.83,.53,0,0,0,1.007),(862,0,1.83,.36,0,0,0,1),(900,0,1.83,.36,0,0,0,1)])
o=glyph(a,'gradecrew.de',2.52,-1.26,.66,'#C6DAFF','Bold',.007)
moves(o,[(829,-1.26,.45,.04,0,0,0,.99),(843,-1.26,.71,.13,0,0,0,1),(865,-1.26,.70,.1,0,0,0,1)])
paint()
