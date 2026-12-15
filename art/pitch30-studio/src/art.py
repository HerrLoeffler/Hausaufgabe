"""Artwork for GradeCrew Studio. All measures are in virtual UI points."""
from PIL import Image,ImageFont,ImageDraw,ImageFilter
import numpy as np, math, functools
from pathlib import Path
from math import *
root=Path(__file__).resolve().parents[1]
output=root/'textures'; output.mkdir(exist_ok=True)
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
 a=Image.open(root/'assets'/(name+'.png')).convert('RGBA');a=a.crop(a.getbbox());a.thumbnail((int(w*S),int(h*S)),Image.Resampling.LANCZOS)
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
def crewleft(a,title,sub,top,bottom):
 ramp(0,81,352,445,top,bottom)
 for off in [0,20,40]:
  dr.arc(((-72-off)*S,(94-off)*S,(424+off)*S,(610+off)*S),203,335,'#ffffff',3)
 picture(a,175,252,268,255)
 txt(176,416,title,36,'b',ink,'mm');txt(176,458,sub,19,'d',gray,'mm')
def ellipse(x,y,rx,ry,col):
 dr.ellipse(((x-rx)*S,(y-ry)*S,(x+rx)*S,(y+ry)*S),col)
def stagebg():
 # Photographic strip lighting on a cobalt cyclorama.
 global im
 rng=np.random.default_rng(42)
 ww,hh=4480,2520
 im=Image.new('RGB',(ww,hh))
 for top in range(0,hh,120):
  y=(np.arange(top,min(top+120,hh))[:,None]/hh).astype('f')
  x=np.linspace(0,1,ww,dtype='f')[None,:]
  v=np.zeros((len(y),ww,3),'f')+c('#070D2B')
  def light(x0,y0,rw,rh,color,amt=1):
   nonlocal v
   v+=amt*np.exp(-((x-x0)/rw)**2-((y-y0)/rh)**2)[:,:,None]*c(color)
  light(.16,.42,.29,.45,'#194bac')
  light(.84,.72,.24,.31,'#6322be')
  light(.6,.10,.53,.27,'#301F87',.6)
  light(.5,.53,.25,.31,'#122469')
  light(.35,.91,.24,.13,'#254de9',.48)
  for f,cc,an in [(y+.27*x-.02*np.sin(10*x)-.995,'#657ffd',.67),(.21-x-.5*y+.04*np.sin(y*9),'#5fbcff',.6),(x-.24*y-.823+.095*np.sin(4*y),'#b394ff',.5)]:
   v+=(np.exp(-abs(f)*29)*(f>0)*an+np.exp(-abs(f)*320)*.25)[:,:,None]*c(cc)
  v+=rng.standard_normal((len(y),ww,1))*.9
  im.paste(Image.fromarray(np.uint8(np.clip(v,0,255))),(0,top))
 finish('studio','.jpg')
stagebg()
# First shot and title lockup
blank(1000,525)
ramp(0,0,483,525,'#fbfeff','#d9e3ff')
for i in range(4):dr.arc(((-201-i*45)*S,(55-i*42)*S,(415+i*45)*S,(680+i*42)*S),206,312,'#ffffff',4)
picture('mark',242,192,185,173)
txt(242,336,'GradeCrew',63,'b',navy,'mm')
txt(242,396,'Digitale Leistungsnachweise',22,'d',gray,'mm')
tag(545,71,'LEHRKRAFT')
txt(545,127,'Anmelden',44,'b')
field(545,206,392,'demo@schule.example','E-Mail')
field(545,326,392,'••••••••••••','Passwort')
finish('login')
blank(1000,525);header('Neuer Test','Entwurf')
crewleft('remy','Remy','Testerstellung','#F1F8FF','#D9E7FF')
txt(403,143,'Was soll ich prüfen?',37,'b')
field(403,221,210,'Mathematik','Fach');field(633,221,134,'7','Klasse');field(788,221,160,'3','Aufgaben')
field(403,338,545,'','Thema',67)
finish('remy')
blank(518,51,'#f8faff');txt(5,26,'Prozentrechnung im Alltag',26,'d');finish('topic')
# Three editorial subject cards
for j in range(3):
 blank(340,461);small=['DIAGRAMM','SACHAUFGABE','ZUORDNUNG'][j];co=[blue,purple,green][j]
 tag(24,36,small,co,13);txt(313,36,['01','02','03'][j],16,'b',gray,'rm')
 ramp(17,68,306,211,['#eff6ff','#f4f3ff','#e5fbff'][j],['#cee6ff','#dad5ff','#bdebe2'][j],rounding=19)
 if j==0:
  for k in range(4):
   a=-90+90*k;dr.arc((86*S,94*S,254*S,262*S),a+1,a+89,[blue,'#fff','#fff','#fff'][k],32*S)
  txt(170,178,'?',40,'b',blue,'mm')
 if j==1:
  for i in range(2):dr.ellipse(((89-17*i)*S,(230-i*3)*S,(251+17*i)*S,(246+2*i)*S),'#CDC8F7' if not i else '#D6D1FA')
  box(228,83,81,33,16,purple);txt(268,100,'−20 %',16,'b',white,'mm')
 if j==2:
  for k,(left,right) in enumerate([('¼','50 %'),('½','75 %'),('¾','25 %')]):
   y=89+60*k
   box(42,y,95,49,12);box(203,y,95,49,12)
   dot(137,y+24,5,green);dot(203,y+24,5,green)
   txt(90,y+25,left,25,'b',ink,'mm');txt(250,y+25,right,20,'d',ink,'mm')
 txt(24,317,['Anteile ablesen','Rabatt berechnen','Paare finden'][j],25,'b',maxw=290)
 txt(24,359,['Wie viel Prozent sind blau?','Wie viel sind 20 % von 80 €?','Was gehört zusammen?'][j],19,'m',gray,maxw=292)
 ln([(24,397),(316,397)],line)
 txt(24,426,['Einfachauswahl','Offene Antwort','Verbinden'][j],15,'d',co)
 txt(313,426,['1 Punkt','2 Punkte','3 Punkte'][j],15,'d',gray,'rm')
 finish('card'+str(j))
# Emmi
blank(1000,525);header('Prozentrechnung','Aufgabe 2 von 3')
crewleft('emmi','Emmi','Überarbeitung','#fff8ef','#ffe2d0')
txt(400,142,'Aufgabe überarbeiten',35,'b')
tag(402,212,'BISHER',gray)
txt(402,257,'Wie viel sind 20 % von 80 €?',26,'d')
box(401,306,553,93,15,'#f4f6fd');txt(422,334,'Dein Wunsch',16,'b',blue)
txt(422,370,'„Mach daraus eine Einkaufsaufgabe.“',23,'d',ink)
finish('emmi')
blank(570,224);ramp(0,0,570,224,'#fff8ef','#fff0e4',rounding=20)
tag(21,32,'EMMIS VORSCHLAG','#a04615',14)
for i,t in enumerate(['Kopfhörer kosten 80 €.','Du bekommst 20 % Rabatt.','Wie viel sparst du? Zeige deinen Rechenweg.']):txt(21,80+i*47,t,25 if i<2 else 23,'b' if i==2 else 'd',ink,maxw=527)
finish('revision')
# Secure device
blank(800,520);header('','Prüfungsmodus',secure=True);lock(611,41,.81)
ramp(0,81,326,439,'#edf6ff','#dbe7ff')
def shield(x,y,w,co):
 pts=[]
 for xx,yy in [(0,-.52),(.46,-.34),(.44,.06),(.39,.21),(.28,.35),(0,.55),(-.28,.35),(-.39,.21),(-.44,.06),(-.46,-.34)]:pts.append(((x+w*xx)*S,(y+w*yy)*S))
 dr.polygon(pts,co)
shield(163,249,163,'#becff8');shield(163,243,156,blue);shield(163,244,130,'#345ee0');tick(162,244,4.4)
txt(163,387,'Schüleransicht',24,'b',navy,'mm')
txt(370,151,'Am Test teilnehmen',32,'b')
field(370,238,383,'DEMO7MAT','Testcode');field(370,350,383,'Alex','Name oder Kürzel')
finish('secure')
blank(800,520);header('','',secure=True)
box(530,20,156,40,20,'#e1f6ee');lock(552,40,.64);txt(570,41,'Prüfungsmodus',14,'b',green);
for i in range(3):box(35+i*245,97,239,5,2,blue if i==1 else '#99b5ef')
tag(35,137,'AUFGABE 2 VON 3',blue,14);txt(761,138,'2 Punkte',17,'d',gray,'rm')
ramp(32,173,237,226,'#f4f3ff','#d9d4ff',rounding=17)

for i,t in enumerate(['Kopfhörer kosten 80 €.','Du bekommst 20 % Rabatt.','Wie viel sparst du?','Zeige deinen Rechenweg.']):txt(302,196+37*i,t,24 if i!=2 else 26,'b' if i==2 else 'm')
box(300,342,461,64,12,'#f8faff',blue,2)
txt(38,462,'Zurück',19,'d',gray)
finish('question')
for v in ('48','47','46','45','44'):
 blank(81,40);txt(79,20,'12:'+v,21,'d',ink,'rm');finish('time'+v)
for v,a in [('one','1'),('answer','16 €')]:
 blank(123,44,'#f8faff');txt(1,23,a,28,'b',blue);finish(v)
# Wilma
blank(1000,525);header('Prozentrechnung','Klasse 7')
crewleft('wilma','Wilma','Vorkorrektur','#f8f4ff','#e6dbff')
txt(402,140,'Antwort prüfen',36,'b')
tag(403,210,'AUFGABE 2    /    ALEX',gray)
txt(402,257,'Wie viel sparst du?',23,'d')
txt(402,294,'Zeige deinen Rechenweg.',23,'d')
box(402,340,540,119,15,paper)
txt(422,371,'Schülerantwort',17,'d',gray);txt(422,420,'16 €',36,'b',ink)
finish('wilma')
blank(1000,525);header('Prozentrechnung','Aufgabe 2 von 3')
txt(46,145,'Wilmas Vorschlag',36,'b',ink)
picture('wilma',427,141,74,91);txt(952,146,'Alex',21,'d',gray,'rm')
box(45,213,396,187,17,paper)
txt(68,247,'Schülerantwort',19,'d',gray);txt(68,302,'16 €',40,'b',ink)
txt(68,365,'Lösung',16,'d',gray);txt(153,365,'80 € · 0,20 = 16 €',20,'d',ink)
box(460,213,494,187,17,'#f1edff')
txt(486,265,'1 von 2 Punkten',31,'b',purple)
dot(498,322,11,green);tick(498,322,.81)
txt(524,322,'Betrag stimmt',21,'d',ink)
dot(498,364,11,'#bc5513');ln([(493,364),(503,364)],white,2)
txt(524,365,'Rechenweg fehlt',21,'d',ink)
txt(46,461,'Du entscheidest.',26,'b',ink)
box(457,432,60,55,12,'#f4f6fc');txt(487,461,'−',28,'d',blue,'mm')
txt(572,461,'1 P.',21,'b',ink,'mm')
box(625,432,60,55,12,'#f4f6fc');txt(655,461,'+',28,'d',blue,'mm')
finish('points')
for name,t,w in [('enter','Anmelden',392),('create','Test erstellen',257),('adapt','Überarbeiten',245),('save','Übernehmen',245),('start','Test starten',383),('submit','Test abgeben',222),('confirm','Bestätigen',248),('done','Bestätigt',248),('sent','Abgegeben',222),('saved','Übernommen',245)]:
 blank(w,58);ok=name in ('done','sent','saved')
 ramp(0,0,w,58,'#098868' if ok else '#2656D4','#02745f' if ok else '#3425BA')
 if ok:tick(35,29,1.1)
 txt(w/2+(9 if ok else 0),30,t,22,'b',white,'mm')
 finish(name)
blank(985,395)
ramp(0,0,985,395,'#ffffff','#eef3ff')
picture('mark',208,184,197,195);txt(341,165,'GradeCrew',92,'b',navy)
txt(347,260,'Dein Test. Deine Entscheidung.',31,'d',ink)
txt(348,314,'gradecrew.de',22,'b',purple)
finish('end')
blank(315,209)
wordmark(42,36,.75)
ln([(20,68),(293,68)],line)
dot(40,100,11,green);tick(40,100,.8)
txt(61,101,'Test freigegeben',21,'b',green)
txt(30,139,'Testcode',16,'d',gray)
txt(29,174,'DEMO7MAT',28,'b',blue,spacing=1.6)
finish('code')
blank(440,440);picture('mark',220,220,338,333);finish('logo')
