"""Warm, deep garden studio. One carriage runs along a brass-lined rail."""
info=json.loads((root/'layout'/'stand.json').read_text())
floorY=-1.87
table=group('Ateliertisch')
for fr,shft in [(1,0),(490,0),(508,-.96),(522,-1.47),(905,-1.47),(906,0)]:k(table,fr,(0,shft,0))
def place(o,x,y,z,sc=1,angle=0):
 o.location=(x,y,z);o.scale=(sc,)*3;o.rotation_euler.y=radians(angle);return o
def pose(n,pose,f):
 if not pose:k(actors[n],f,(60,0,0),(0,0,0),1)
 else:
  x,h,d,z=pose
  k(actors[n],f,(x,floorY,z),(0,d,0),h)
for j,title in enumerate(info['shots']):
 first,last=chapters[j],chapters[j+1]-1
 for n,pos in zip(actors,info['poses'][title]):
  pose(n,pos,first);pose(n,pos,last)
 ground=window(table,'Ateliertisch  •  '+title,first,last)
 top=panel(ground,'floor'+title+'.jpg',20,10,.015,(0,floorY,-.6))
 top.rotation_euler.x=-pi/2
if (root/'graphics'/'fenster.jpg').exists():panel(None,'fenster.jpg',20,11,.05,(0,0,-5),'#d0ebc2','Gewächshaus • Panorama')
else:panel(None,None,20,11,.05,(0,0,-5),'#d0ebc2','Gewächshaus • Panorama')
# Solid table fascia. A fine strip of brass casts a warm, reflected hue.
panel(table,'front.jpg',19,2,.014,(0,floorY-1,4.399))
panel(table,'messing.jpg',19,.048,.01,(0,floorY-.058,4.414))
panel(table,'rahmen.jpg',19,1.74,.01,(0,floorY-.994,4.406))
panel(table,'messing.jpg',19,.019,.005,(0,floorY-.137,4.414))
for X,Z,H,A in [(-6.48,-1.49,4.21,-28),(6.39,-1.3,4.67,48)]:
 place(monstera(table),X,floorY,Z,H,A)
# Two side views of the workbench, leading lines behind the hands.
for X in (-7.15,7.15):
 panel(None,'rahmen.jpg',.154,11,.003,(X,1.6,-3.93))
 panel(None,'messing.jpg',.025,11,.003,(X-.069,1.6,-3.92))
# Foreground flower in the establishing shot.
hero=window(None,'Schulgarten • In der Werkstatt',1,50)
place(becher(hero),3.76,floorY,1.08,1.76,-5)
def topf():
 G=_Garden(hero,'Blumentopf')
 G.part('Untersetzer')
 G.spin([(0,.001,'#7B372C'),(0,.162,'#883B2A'),(.006,.176,'#BD6241'),
        (.031,.182,'#DB8153'),(.039,.18,'#EE9D70'),(.041,.177,'#F9B587'),
        (.041,.165,'#D38250'),(.033,.162,'#A64C30'),(.025,.16,'#873326'),(.024,.001,'#632E25')],44)
 G.part('Terrakotta')
 G.spin([(.022,.126,'#6B2F21'),(.045,.136,'#A74F33'),(.055,.14,'#B95A38'),
            (.148,.158,'#D56D46'),(.179,.164,'#DF8057'),(.19,.166,'#EE9460'),
            (.193,.1665,'#FFE6C5'),(.202,.168,'#FFEDC7'),(.203,.1683,'#DE7A4F'),
            (.221,.171,'#B75133'),(.224,.172,'#8E3B28'),(.226,.184,'#B96344'),
            (.231,.187,'#DA7751'),(.264,.19,'#E28152'),(.272,.19,'#E99668'),
            (.277,.188,'#F2A57C'),(.278,.184,'#FAC19A'),(.278,.17,'#E78A5C'),
            (.275,.167,'#B15333'),(.248,.161,'#6E3023'),(.14,.134,'#763729')],52)
 G.part('Erde')
 G.egg((0,.252,0),(.163,.016,.163),'#523529',26,8)
 return G.flush()
place(topf(),2.69,floorY,1.29,.57)
place(sonne(hero),2.69,floorY+.461,1.29,1.34,-12)
# Each label is a small rounded enamel plate with metal sides.
def plaque(parent,name,x,y,z,w,h,rad=.08,sign=False):
 q=group('Emaille • '+name,parent,(x,y,z))
 edge(q,w,h,rad,[(.0,0,'#427e6b',.15),(.021,-.015,'#f3d288',.43),(.031,-.04,'#b67e3e',.35),(.032,-.105,'#673d23',.52),(.0,-.139,'#19392b',.54)])
 panel(q,name+'.png',w,h,rad)
 return q
intro=group('Hängeschild',hero)
plaque(intro,'brand',0,.405,.06,5.6,1.086,.16)
plaque(intro,'title',0,-.57,.026,4.25,1.0625,.13)
for x in [-1.69,1.69]:panel(intro,'messing.jpg',.045,5.5,.018,(x,2.4,-.01))
moves(intro,[(1,1.94,.92,-.31,1,-12,1.8,.89),(19,1.97,.83,-.31,0,1,-1.1,.94),(39,1.99,.86,-.32,0,-3,.4,.94),(50,2.01,.85,-.31,0,-4,0,.94)])
for start,stop in [(51,131),(1111,1200)]:
 ensembleSet=window(None,'Das Team',start,stop)
 sz=5.28 if start==51 else 5.85
 sign=plaque(ensembleSet,'brand',0,2.35,.04,sz,sz*128/660,.139)
 for x in [-sz*.36,sz*.36]:panel(sign,'messing.jpg',.04,3,.016,(x,1.74,-.08))
 rot(sign,[(start,0,-5,1.5),(start+17,0,.8,-.4),(start+33,0,0,0)])
 if start==51:
  for i,(X,_,_,Z) in enumerate(info['poses']['crew']):
   pl=plaque(ensembleSet,'rolle'+str(i),X*.755,-2.195,4.43,1.806,.558,.075)
   moveIn(pl,51+i*3,8,0,-.1,.04)
 else:
  plaque(ensembleSet,'url',0,-2.18,4.43,3.41,.577,.079)
# Die Kamera kommt an den Tisch. Emmi folgt der Bodenplatte bis zum Bildrand.
for fr,shft,dx in [(481,0,0),(490,0,0),(508,-.96,0),(522,-1.47,0)]:
 k(actors['emmi'],fr,(3.72+dx,floorY+shft,0))
# Thick low oak stand with rounded brass rim and two black rubber pads.
def oak(p,w,h,z,y,name='holz',rad=.055):
 q=group('Schlitten • '+name,p,(0,y,z))
 edge(q,w,h,rad,[(-.005,0,'#ffd38b',.5),(.018,-.015,'#d8954f',.7),(.026,-.037,'#a96631',.45),(.02,-.58,'#87512b',.5)])
 panel(q,name+'.jpg',w,h,rad)
 return q
tablet=group('iPad   /   Gemeinsamer Schlitten')
device(tablet,10,5.36,tab=True)
oak(tablet,10.02,.37,.135,-3.064,'holz',.111)
oak(tablet,9.34,.075,.171,-3.151,'messing',.028)
for X in (-3.81,3.81):panel(tablet,None,1.26,.123,.051,(X,-3.281,.07),'#173833','Gummiauflage')
for first,last in [(132,167),(304,347),(906,954)]:
 track=window(table,'Messinglauf',first,last)
 panel(track,'rahmen.jpg',5.89,.079,.031,(0,floorY+.026,1.416))
 panel(track,'messing.jpg',5.92,.026,.008,(0,floorY+.06,1.417))
def dock(f,x,h,yaw,z=1.58):
 if h<.5:z=1.34
 k(tablet,f,(x,floorY+3.352*h+.049,z),(0,yaw,0),h)
k(tablet,1,(60,0,0),size=.1)
k(tablet,131,(60,0,0),size=.1)
# The force comes from a flipper, trunk or marker and the carriage bears all weight.
for f,x,h,tg in [(132,-.75,.351,11),(138,-.79,.351,9.3),(157,.74,.351,-9.4),(164,.596,.351,-4),(167,.59,.351,-3),
 (168,1.92,.59,-10),(201,2.035,.619,-4),(251,2.025,.623,-1),(281,2.02,.622,-2),(303,2.025,.616,-3.4),
 (304,-.64,.343,11),(310,-.66,.343,5.6),(332,.64,.343,-8),(342,.55,.343,-3.5),(347,.54,.343,-4),
 (348,-1.78,.626,8),(380,-1.73,.668,3),(442,-1.76,.666,1.5),(480,-1.81,.649,4),
 (481,-1.80,.65,4),(490,-1.79,.65,3)]:dock(f,x,h,tg)
for f,x,y,z,rx,ry,rz,a in [
 (508,-.74,.029,1.68,-3,6,.86,.852),(522,0,0,1.68,-1,1,.08,.964),
 (523,0,0,1.68,-1,1,.08,.964),(541,0,0,1.66,0,-2.1,0,.975),
 (620,0,.021,1.73,0,1.1,0,.989),(679,0,0,1.72,0,0,0,.977),
 (690,.01,0,1.72,0,4,.35,.968),(691,.01,0,1.72,0,4,.35,.968),
 (703,0,0,1.71,0,-1.4,0,.979),(789,0,0,1.63,.8,-.4,-.28,.985),
 (810,0,0,1.74,0,3,0,.973),(811,0,0,1.74,0,3,0,.973),(826,0,.01,1.61,0,-1.1,0,.978),
 (893,0,.017,1.74,0,.33,0,.984),(905,0,0,1.6,-2,-2,.05,.956)]:
 k(tablet,f,(x,y,z),(rx,ry,rz),a)
for f,x,h,tg in [(906,-.7,.349,9),(914,-.69,.349,4),(940,.7,.349,-8.1),(950,.56,.349,-3),(954,.565,.349,-3),
 (955,-1.72,.627,9),(983,-1.73,.658,3.1),(1058,-1.78,.66,1.7),(1093,-1.78,.67,0),(1110,-1.75,.65,1.3)]:dock(f,x,h,tg)
k(tablet,1111,(60,0,0));k(tablet,1200,(60,0,0))
# Measured dolly moves. Quiet during reading and quicker over the carriage.
for f,x,y,z in [(1,-.28,.28,17.92),(29,-.13,.37,16.56),(44,-.06,.36,16.72),(50,.02,.28,17.68),(51,.01,-.072,19.58),(71,.0,-.076,18.96),(107,.0,-.076,18.77),(131,-.24,-.05,18.78),
 (132,-.44,.15,18.66),(144,-.26,.135,17.29),(163,.33,.15,18.25),(167,.34,.15,18.64),
 (168,-.16,.19,19.63),(190,.123,.27,18.67),(258,.186,.265,18.51),(288,.222,.247,18.42),(303,.06,.22,18.51),
 (304,-.39,.14,18.96),(317,-.19,.175,17.64),(338,.28,.14,17.62),(347,.36,.175,18.4),
 (348,.25,.25,18.84),(371,-.12,.28,18.3),(404,-.09,.29,18.05),(459,-.11,.26,17.99),(480,-.106,.227,18.18),(481,-.106,.227,18.18),(512,0,.02,18.22),(522,0,0,18.15),
 (523,0,0,18.15),(562,0,-.031,17.99),(652,.0,-.059,17.96),(690,0,0,18.19),
 (691,0,0,18.19),(741,.048,0,18),(788,.057,-.012,17.94),(810,0,0,18.17),(811,0,0,18.17),
 (853,0,-.016,17.98),(892,0,-.024,18.04),(905,0,.023,18.67),
 (906,-.35,.2,18.66),(925,-.117,.16,17.3),(947,.29,.2,18.12),(954,.19,.19,18.39),
 (955,.097,.241,18.59),(999,-.088,.31,18.27),(1067,-.143,.223,17.9),(1095,-.137,.21,17.98),(1110,0,.15,18.47),
 (1111,-.066,-.03,19.2),(1142,.0,-.05,18.99),(1199,0,-.072,18.74)]:k(cam,f,(x,y,z))

