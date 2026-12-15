"""Artwork for GradeCrew Studio. All measures are in virtual UI points."""
from PIL import Image,ImageFont,ImageDraw,ImageFilter
import numpy as np, math, functools
from pathlib import Path
from math import *
root=Path(__file__).resolve().parents[1]
output=root/'graphics'; output.mkdir(exist_ok=True)
S=4
ink='#10234A';navy='#062E62'; blue='#294CC8';purple='#6433DD';gray='#526488';paper='#F6F8FD';line='#d6dfef';green='#007960';white='#FFFFFF'
def c(hex):return np.array([int(hex[i:i+2],16) for i in [1,3,5]],dtype=np.float32)
def blank(w,h,color=white):
 global im,dr,W,H
 W,H=w,h;im=Image.new('RGB',(int(w*S),int(h*S)),color);dr=ImageDraw.Draw(im)
@functools.lru_cache(None)
def font(size,f):return ImageFont.truetype('/System/Library/Fonts/Avenir Next.ttc',int(size*S),index={'b':0,'d':2,'m':5,'r':7,'h':8}[f])
def txt(x,y,t,z=22,f='d',color=ink,anchor='lm',maxw=None,spacing=0):
 face=font(z,f);a=face.getlength(t)/S
 if maxw and a>maxw:face=font(z*maxw/a,f)
 if spacing:
  for ch in t:
   dr.text((x*S,y*S),ch,font=face,fill=color,anchor=anchor)
   x+=face.getlength(ch)/S+spacing
 else:dr.text((x*S,y*S),t,font=face,fill=color,anchor=anchor)
def box(x,y,w,h,r=10,fill=white,edge=None,lw=1):
 dr.rounded_rectangle(tuple(round(i*S) for i in [x,y,x+w,y+h]),r*S,fill,edge,max(1,round(lw*S)))
def ln(points,col,w=1):
 dr.line([(int(x*S),int(y*S)) for x,y in points],col,round(w*S),joint='curve')
def dot(x,y,r,col):
 dr.ellipse(((x-r)*S,(y-r)*S,(x+r)*S,(y+r)*S),col)
def picture(name,x,y,w,h):
 a=Image.open(root.parent/'assets'/(name+'.png')).convert('RGBA');a=a.crop(a.getbbox());a.thumbnail((int(w*S),int(h*S)),Image.Resampling.LANCZOS)
 im.paste(a,(round(x*S-a.width/2),round(y*S-a.height/2)),a)
def finish(name,ext='.png'):
 if ext=='.jpg':im.save(output/(name+ext),quality=97,subsampling=0)
 else:im.save(output/(name+ext),compress_level=2)
def ramp(x,y,w,h,a,b,reverse=False,rounding=0):
 wm,hm=int(w*S),int(h*S)
 ar=np.linspace(0,1,hm,dtype=np.float32)[:,None,None]*.7+np.linspace(0,1,wm,dtype=np.float32)[None,:,None]*.3
 if reverse:ar=1-ar
 m=Image.fromarray(np.uint8(c(a)+(c(b)-c(a))*ar))
 k=None
 if rounding:
  k=Image.new('L',m.size,0);ImageDraw.Draw(k).rounded_rectangle((0,0,wm-1,hm-1),rounding*S,255)
 im.paste(m,(int(x*S),int(y*S)),k)
def tick(x,y,t=1,col=white):
 ln([(x-7*t,y),(x-2*t,y+5*t),(x+8*t,y-6*t)],col,2.4*t)
def wordmark(x=55,y=42,k=1,secure=False):
 picture('mark',x,y,44*k,41*k);txt(x+31*k,y+1,'GradeCrew',25*k,'b',navy)
 if secure:txt(x+179*k,y+1,'Secure',25*k,'d',blue)
def header(title,sub,tab=None,secure=False):
 box(0,0,W,80,0);wordmark(55,40,1,secure)
 if title: txt(274 if not secure else 374,41,title,18,'d',gray)
 txt(W-36,41,sub,18,'d',gray,'rm')
 if tab:
  box(W-145,19,110,40,20,'#ebf2ff');txt(W-90,40,tab,17,'b',blue,'mm')
 ln([(0,80),(W,80)],line)
def tag(x,y,t,color=blue,z=15):txt(x,y,t,z,'b',color,spacing=1.65)
def field(x,y,w,v,desc=None,h=60):
 if desc:txt(x,y-20,desc,17,'d',gray)
 box(x,y,w,h,12,'#f8faff',line,1.3);txt(x+19,y+h/2+1,v,23,'d',ink,maxw=w-27)
def lock(x,y,r=1,col=green):
 dr.arc([(x-8*r)*S,(y-14*r)*S,(x+8*r)*S,(y+4*r)*S],180,360,col,round(3*S*r));box(x-12*r,y-6*r,24*r,18*r,4*r,col);dot(x,y+2*r,2*r,white)
# 100 typographic points of the layout correspond to one unit on the spatial stage.
def poly(pts,col):
 dr.polygon([(round(x*S),round(y*S)) for x,y in pts],fill=col)
def title(who,fn):
 blank(680,466)
 poly([(607,0),(640,0),(680,40),(680,73)],'#6334E7')
 picture('mark',48,40,38,38)
 txt(82,40,who,26,'b',navy)
 end=82+font(26,'b').getlength(who)/S
 ln([(end+20,29),(end+20,50)],'#b9c9e8',1.8)
 txt(end+41,40,fn,20,'d',gray)
 ln([(32,77),(648,77)],line,1.3)
def swatch(id,w,h,t,col=blue,size=23,tc=white,weight='b'):
 blank(w,h,col);txt(w/2,h/2+1,t,size,weight,tc,'mm',w-14);finish(id)
def cardinput():
 swatch('keep',211,56,'Speichern')
 swatch('kept',211,56,'Gespeichert',green)
def tablet(f):
 blank(1000,536);wordmark(47,39,1,True)
 box(763,18,202,41,20,'#e1f6ef');lock(787,40,.75)
 txt(810,40,'Prüfungsmodus',18,'b',green)
 for j in range(3):box(36+j*312,76,303,5,2,blue if j+1==f else '#d9e3f6')
 txt(39,112,'DEUTSCH    /    WORTARTEN' if f==1 else 'MATHEMATIK    /    KOORDINATEN',17,'b',blue,spacing=1.25)
def palette(j,sel):
 t,col,bg=['Verben','#AC430C','#FFE5C8'] if j==0 else ['Adjektive','#1256BD','#DDEEFF']
 blank(205,55)
 box(1,1,203,53,14,bg if sel else white,col if sel else '#c6d1e6',2.4)
 dot(27,27.5,11,col)
 if sel:tick(27,28,.76)
 txt(52,29,t,23,'b',col)
 finish('tool%d%d'%(j,sel))
def words():
 tablet(1)
 txt(38,169,'Markiere die Verben und Adjektive.',38,'b')
 box(37,278,926,169,22,'#f4f7fc')
 txt(38,489,'Zurück',21,'d',gray)
 for x,y,t in [(206,322,'Der'),(483,322,'Fuchs'),(164,403,'und'),(485,403,'im'),(842,403,'Gras.')]:
  txt(x,y,t,35,'d',ink,'mm')
 finish('text')
 for i in range(2):
  for j in range(2):palette(i,j)
 for j,(t,w,b) in enumerate([('springt',178,False),('landet',171,False),('flinke',144,True),('weichen',186,True)]):
  for k in range(2):
   blank(w,66,'#f4f7fc')
   if k:box(0,0,w,66,12,'#d4e6ff' if b else '#ffdebd')
   txt(w/2,33,t,35,'b' if k else 'd',('#124599' if b else '#8b3706') if k else ink,'mm')
   finish('word%d%d'%(j,k))
 swatch('next',194,49,'Weiter',blue,21)
def graph():
 tablet(2)
 txt(37,181,'Setze beide Punkte.',35,'b')
 txt(39,489,'Zurück',21,'d',gray)
 ox=526;oy=407;dx=58
 for i in range(7):
  x=ox+i*dx;ln([(x,oy),(x,oy-dx*5)],'#b6c7e4',1.2)
  txt(x,oy+20,str(i),18,'d',gray,'mm')
 for i in range(6):
  y=oy-i*dx;ln([(ox,y),(ox+6*dx,y)],'#b6c7e4',1.2)
  if i:txt(ox-22,y,str(i),18,'d',gray,'mm')
 ln([(ox,108),(ox,oy),(903,oy)],ink,2.7)
 poly([(ox,99),(ox-6,112),(ox+6,112)],ink);poly([(912,oy),(899,oy-6),(899,oy+6)],ink)
 txt(504,99,'y',18,'b',ink,'mm');txt(929,oy,'x',18,'b',ink,'mm')
 finish('graph')
 for j,(t,coord,col,bg) in enumerate([('A','(2 | 4)','#1954C0','#E4F0FF'),('B','(5 | 1)','#D45714','#FFF0E1')]):
  for sel in range(2):
   blank(377,71)
   box(1.5,1.5,374,68,14,bg if sel else white,col if sel else '#cad4e8',2.5)
   dot(34,35.5,13,col)
   if sel:tick(34,36,.86)
   txt(65,36,t+' setzen',25,'b',col)
   txt(346,36,coord,25,'d',ink,'rm')
   finish('point%d%d'%(j,sel))
  swatch('pointlabel'+str(j),30,30,t,col,21)
 swatch('send',194,49,'Abgeben',blue,21)
 swatch('sent',194,49,'Abgegeben',green,21)
def role(n,job):
 blank(1000,536);picture('mark',64,57,62,62)
 txt(111,58,n,38,'b',navy);end=111+font(38,'b').getlength(n)/S
 ln([(end+29,39),(end+29,77)],'#bbc8dc',2)
 txt(end+57,60,job,30,'d',gray)
 ln([(40,112),(960,112)],line,2)
def logo():
 blank(1000,536);ramp(0,0,1000,536,'#f8fcff','#e1e9ff')
 picture('mark',311,260,116,116);txt(395,264,'GradeCrew',68,'b',navy)
 finish('welcome')
 blank(1000,536);ramp(0,0,1000,536,'#f6fcff','#e7f8f6')
 dot(500,194,61,'#008779');tick(499,194,4.2)
 txt(500,324,'Test abgegeben',47,'b',navy,'mm')
 finish('done')
def remy():
 role('Remy','Test erstellen')
 txt(53,187,'Lerncheck',55,'b')
 box(767,154,176,62,27,'#ebf2ff');txt(855,185,'Klasse 7',30,'b',blue,'mm')
 box(49,253,900,109,18,paper,line,2)
 txt(80,309,'Wortarten, Koordinaten und Division',39,'d',ink,'lm',833)
 finish('create')
 swatch('go',305,75,'Test erstellen',blue,33)
 role('Remy','Lerncheck')
 txt(944,58,'3 Aufgaben',30,'d',blue,'rm')
 finish('ready')
 for j,(bg,name,col) in enumerate([('#ffedda','Wortarten','#ac4d17'),('#e8f2ff','Punkte setzen','#1b47b8'),('#e2f8f0','Division','#037664')]):
  blank(278,326,bg);txt(24,41,'0'+str(j+1),25,'b',col)
  if j==0:
   txt(67,111,'Der',32,'d',ink,'mm');box(107,91,113,41,7,'#c7e0ff');txt(164,111,'flinke',32,'b',blue,'mm')
   txt(138,173,'Fuchs springt.',32,'d',ink,'mm')
   ln([(129,198),(245,198)],'#ed8028',6)
  elif j==1:
   for i in range(6):
    ln([(56+i*32,57),(56+i*32,217)],'#abc1eb',1.8)
    ln([(56,57+i*32),(216,57+i*32)],'#abc1eb',1.8)
   ln([(56,52),(56,217),(227,217)],ink,3)
   dot(120,89,13,blue);dot(216,185,13,'#ec792a')
  else:
   txt(137,137,'26 : 4',60,'b',col,'mm')
  txt(139,274,name,30,'b',ink,'mm',258)
  finish('card'+str(j))
 blank(1000,536);ramp(0,0,1000,536,'#f9fcff','#e3edff')
 txt(500,106,'Lerncheck',46,'b',ink,'mm')
 for i in range(3):
  small=Image.open(output/('card'+str(i)+'.png'))
  im.paste(small,((55+i*306)*S,154*S))
 finish('deck')
def table(x,y,q):
 def rect(x0,y0,w,h,r,c):box(x+x0*q,y+y0*q,w*q,h*q,r*q,c)
 for j in [-1,1]:
  for m in [-1,1]:
   rect(j*43-20,m*75-15,40,30,7,'#ad5934')
   rect(j*43-20,m*75-19,40,28,7,'#fc9144')
   rect(j*43-16,m*75-14,32,4,2,'#ffb370')
 rect(-87,-49,174,108,14,'#287d87')
 rect(-87,-55,174,108,14,'#51d4c8')
 rect(-81,-50,162,94,10,'#76e4d8')
 dot(x,y,20*q,'#fbfff7');dot(x,y,13*q,'#ffce5e')
def emmi():
 role('Emmi','Aufgabe überarbeiten')
 txt(47,176,'Berechne.',43,'b')
 box(46,234,908,130,20,'#eef5ff')
 txt(502,303,'26 : 4',69,'b',blue,'mm')
 txt(52,462,'Als Textaufgabe',32,'d',purple)
 finish('raw')
 role('Emmi','Aufgabe überarbeiten')
 txt(48,170,'Beim Klassenfest',44,'b')
 box(48,225,230,252,20,'#e5f6f7');table(164,348,1.05)
 txt(319,245,'26 Kinder. 4 Plätze pro Tisch.',37,'d',ink,'lm',638)
 txt(319,306,'Wie viele Tische braucht ihr?',40,'b',ink,'lm',643)
 txt(319,358,'Begründe.',40,'b')
 finish('party')
 for key,name,co in [('change','Überarbeiten',blue),('save','Speichern',blue),('saved','Gespeichert',green),('accept','Bestätigen',blue),('accepted','Bestätigt',green)]:
  swatch(key,305,75,name,co,33)
def student():
 tablet(3)
 box(30,95,475,42,2,white)
 tag(38,113,'MATHEMATIK    /    KLASSENFEST',blue,17)
 txt(41,181,'26 Kinder. 4 Plätze pro Tisch.',32,'d')
 txt(41,237,'Wie viele Tische braucht ihr? Begründe.',36,'b',ink,'lm',774)
 table(895,181,.68)
 box(39,296,923,123,17,paper,line,2);txt(39,489,'Zurück',21,'d',gray)
 finish('open')
 swatch('student',278,61,'Sieben Tische.',paper,34,ink,'d')
def wilma():
 role('Wilma','Vorkorrektur')
 txt(51,170,'Wie viele Tische braucht ihr? Begründe.',40,'b',ink,'lm',901)
 box(49,217,900,75,16,paper)
 txt(75,255,'Sieben Tische.',36,'d')
 finish('wilma')
 blank(403,60)
 dot(20,30,18,green);tick(20,30,1.28)
 txt(52,31,'Ergebnis richtig',28,'b',green);finish('right')
 blank(487,91)
 dot(19,22,17,'#bc5c10');ln([(11,22),(27,22)],white,3)
 txt(51,23,'Begründung fehlt',28,'b','#974616')
 txt(51,69,'6 Tische haben nur 24 Plätze.',26,'m',gray,'lm',431);finish('reason')
 swatch('pts',545,75,'KI-Vorschlag     −    1 / 2 P.    +','#edeaff',31,purple)
def dialogue():
 import json
 dark='#0a1937'
 cues=[(.25,2.05,'Coco','Hi, ich bin Coco.'),(2.25,5.45,'Coco','Das sind Remy, Emmi und Wilma.'),(7.10,9.8,'Remy','Ich entwerfe den Test.'),(12.05,15.65,'Emmi','Wie wär’s mit einer Aufgabe zum Klassenfest?'),(17.1,19.25,'Coco','Jetzt ist deine Klasse dran.'),(32.10,35.25,'Wilma','Sieben stimmt. Die Begründung fehlt.'),(35.45,37.35,'Coco','Du entscheidest.'),(37.65,39.85,'Coco','Zurück zu dir, Martin.')]
 cmap={'Coco':'#87dfff','Remy':'#b0c9ff','Emmi':'#ffb373','Wilma':'#ffce86'}
 times=[]
 for j,(a,b,who,t) in enumerate(cues):
  ln1=font(23,'b').getlength(who)/S
  w=math.ceil(ln1+font(25,'d').getlength(t)/S+84)
  blank(w,56,dark)
  txt(25,28,who,23,'b',cmap[who])
  x=43+ln1;ln([(x,16),(x,40)],'#456081',1.5)
  txt(x+17,28,t,25,'d',white)
  finish('sub'+str(j))
  times.append([round(30*a)+1,round(30*b),w,who,t])
 (root/'layout'/'zeilen.json').write_text(json.dumps(times,ensure_ascii=False))
 for j,(who,role) in enumerate(zip(['Coco','Remy','Emmi','Wilma'],['Moderation','Testentwurf','Überarbeitung','Vorkorrektur'])):
  blank(232,75,dark);txt(116,22,who,29,'b',white,'mm');txt(116,54,role,20,'d',cmap[who],'mm');finish('cast'+str(j))
logo();remy();emmi();student();wilma();words();graph();dialogue()
blank(1500,470);ramp(0,0,1500,470,'#365592','#091732')
for j,(hh,co) in enumerate([(6,'#a4c7fc'),(4,'#5989d9'),(3,'#334d8d')]):
 box(0,[0,6,10][j],1500,hh,0,co)
finish('desk')
blank(1240,170)
X,Y=np.mgrid[-6.2:6.2:4960j,0:1.70:680j]
L=np.exp(-((X/3.15)**2+(Y/.34)**2))
A=np.array([21,44,87])+np.array([10,25,43])*(1-Y[:,:,None]/2)+np.array([20,34,41])*(np.exp(-(X/4)**2))[:,:,None]
A*=1-.62*L[:,:,None]
A[0:,:3]+=[8,18,24]
im=Image.fromarray(np.uint8(A.transpose(1,0,2)));finish('theke')
