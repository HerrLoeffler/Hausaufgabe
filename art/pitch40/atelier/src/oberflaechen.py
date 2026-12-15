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
# Ausstellungsstücke. 1000 × 536 virtuelle Punkte auf dem Glas, 4x gerastert.
import json
ink='#102f2e';soft='#516c68';teal='#087160';deep='#083e39';mint='#d9f4e3';sun='#FFD578';cream='#fffdf6';line='#C7DAD3';o='#ba4300';b='#155dbc'
def t(x,y,z,sz=22,f='d',color=ink,m=None):txt(x,y,z,sz,f,color,'lm',m)
def mid(x,y,z,sz=22,f='d',color=ink,m=None):txt(x,y,z,sz,f,color,'mm',m)
def chip(x,y,w,h,z,bg,fg=ink,size=20):
 box(x-w/2,y-h/2,w,h,h*.49,bg)
 mid(x,y,z,size,'b',fg,w-15)
def leaf(x,y,r,theta,clr):
 P=[]
 for i in range(50):
  a=i*2*pi/50
  u=r*.5*(1+cos(a));v=r*.29*sin(a)*(.65+.35*sin(a)**2)
  P.append(((x+u*cos(theta)+v*sin(theta))*S,(y+v*cos(theta)-u*sin(theta))*S))
 dr.polygon(P,clr)
 ln([(x,y),(x+.77*r*cos(theta),y-.77*r*sin(theta))],'#075544',.04*r)
def bed(x,y,d=1,kind=0):
 # little timber raised bed and three crops
 def poly(ps,col):dr.polygon([((x+a*d)*S,(y+j*d)*S) for a,j in ps],col)
 poly([(-52,-5),(52,-5),(52,8),(37,25),(-52,25)],'#9b5335')
 poly([(-52,10),(37,10),(37,23),(-52,23)],'#d58550')
 poly([(-52,9),(37,9),(52,-8),(-37,-8)],'#ffc77f')
 poly([(-43,5),(33,5),(42,-5),(-34,-5)],'#5d391f')
 for i in [-1,0,1]:
  u=x+i*24*d;v=y-i*2*d
  leaf(u,v,d*20,2.38,'#439d59');leaf(u,v,d*25,1.4,'#0c775b');leaf(u,v,d*19,.64,'#94bf56')
  if (kind+i)%3==0:dot(u,v-d*6,d*5,'#ff7339');dot(u-d*2,v-d*7,d*1.6,'#ffd899')
 for i in [-47,32]:dot(x+i*d,y+17*d,1.45*d,'#fff2bf')
def flower(x,y,d=1):
 for i in range(9):dot(x+cos(i*.698)*d*18,y+sin(i*.698)*d*18,d*11,'#ffbc36')
 dot(x,y,d*13,'#c45b1a');dot(x,y,d*8,'#903e0b')
def gridicon(x,y):
 for i in range(5):
  ln([(x-57+i*28,y-47),(x-57+i*28,y+47)],'#729eca',1.8)
  ln([(x-57,y-47+i*23.5),(x+55,y-47+i*23.5)],'#729eca',1.8)
 for X,Y,col in [(x-29,y-23.5,b),(x+27,y+23.5,'#ed6924')]:
  dot(X,Y,12,white);dot(X,Y,9,col)
def mark(x,y,d):
 box(x-d*.55,y-d*.55,d*1.1,d*1.1,d*.22,white)
 picture('mark',x,y,d*.92,d*.92)
def base(name,role,n=0):
 blank(1000,536);ramp(0,0,1000,536,cream,'#f3f8f2')
 box(0,0,1000,77,0,deep)
 mark(50,38,47);t(87,39,'GradeCrew',27,'b',white)
 t(254,39,name,25,'d','#a7ecd0')
 if n:
  mid(792,39,'Schulgarten',22,'d',white)
  for i in range(3):
   box(878+32*i,32,25,11,5,sun if i<n else '#55837d')
  t(54,118,role,20,'b',teal)
 else:txt(947,39,role,22,'d',white,'rm')
def btn(name,z,w=213,h=59,col=teal,fg=white,ico=''):
 blank(w,h,col)
 mid(w/2-(10 if ico else 0),h*.51,z,24,'b',fg,w-(58 if ico else 30))
 if ico=='arrow':
  ln([(w-41,h/2),(w-21,h/2)],fg,3)
  ln([(w-30,h/2-9),(w-21,h/2),(w-30,h/2+9)],fg,3)
 elif ico=='tick':tick(w-28,h/2,1.15,fg)
 finish(name)
for nm,tx,ww,ico in [('create','Test erstellen',260,'arrow'),('edit','Überarbeiten',247,'arrow'),('save','Speichern',208,'tick'),('forward','Weiter',180,'arrow'),('submit','Abgeben',198,'arrow'),('confirm','Bestätigen',218,'tick')]:
 btn(nm,tx,ww,60,teal,white,ico);btn(nm+'Ok',{'save':'Gespeichert','submit':'Abgegeben','confirm':'Bestätigt'}.get(nm,'Fertig'),ww,60,mint,teal,'tick')
blank(660,128,deep);mark(79,64,86);t(156,66,'GradeCrew',78,'b',white);finish('brand')
for i,(nm,tx) in enumerate([('Coco','Moderation'),('Remy','Test erstellen'),('Emmi','Überarbeiten'),('Wilma','Bewerten')]):
 blank(275,85,deep);dot(25,27,6,[sun,'#93cdff','#ffa369','#febfbd'][i])
 t(42,27,nm,32,'b',white);t(42,62,tx,21,'d','#c3ebdb')
 finish('rolle'+str(i))
blank(600,150,deep);mid(300,75,'Im Schulgarten',61,'b',sun);finish('title')
blank(540,93,deep);mid(270,47,'gradecrew.de',48,'b','#f4e3a9');finish('url')
base('','Testentwurf')
mid(500,194,'Im Schulgarten',62,'b')
mid(500,263,'Was weiß deine Klasse?',32,'m',soft)
for i in [-1,0,1]:bed(500+i*174,396,1.36,i)
finish('start')
base('Remy','Neuer Test')
t(57,146,'Was möchtest du prüfen?',41,'b')
for x,w,tx in [(57,590,'Thema'),(675,266,'Klasse')]:
 t(x,224,tx,24,'d',soft);box(x,256,w,88,16,white,line,2)
box(57,256,590,88,16,white,teal,2.8)
ln([(883,296),(893,306),(903,296)],teal,3)
finish('thema')
for i,z in enumerate(['Sch','Schul','Schulga','Schulgarten','5']):
 blank(346 if i<4 else 142,71)
 t(6,35,z,35,'b')
 if i<3:box(11+font(35,'b').getlength(z)/S,15,2,40,1,teal)
 finish('eingabe'+str(i))
base('Remy','Klasse 5')
t(49,144,'Im Schulgarten',46,'b');chip(844,143,214,44,'3 Aufgaben',mint,teal,23)
finish('entwurf')
for i,(name,task,bg) in enumerate([('Wortarten','Markieren','#fff0cd'),('Pflanzplan','Punkte setzen','#dbeefb'),('Wasserbedarf','Rechnen','#dfefe3')]):
 blank(280,284,white);box(0,0,280,151,1,bg)
 if i==0:
  for j,(ww,xx,z,col,fg) in enumerate([(145,98,'kleine','#bedcfe',b),(144,184,'fliegt','#ffce97',o)]):
   chip(xx,47+j*58,ww,49,z,col,fg,26)
 elif i==1:gridicon(140,75)
 else:
  box(49,39,182,74,16,white)
  mid(141,77,'6 × 4',45,'b',teal)
 mid(140,199,name,30,'b');mid(140,242,task,23,'m',soft);finish('karte'+str(i))
base('Emmi','Aufgabe 3 von 3')
t(55,142,'Wasserbedarf',42,'b');chip(840,139,203,45,'Zahl eingeben','#f5e8d4','#8d5728',20)
box(55,205,888,155,20,white,line,2);mid(500,283,'6 × 4 =  ?',62,'b')
finish('rechnen')
def wasser(edit=False):
 if edit:
  base('Emmi','Aufgabe 3 von 3');chip(836,133,225,44,'Offene Antwort',mint,teal,20)
  t(53,135,'Wasserbedarf',34,'b')
 else:base('Secure','03     /     Wasserbedarf',3)
 t(55,207 if edit else 175,'6 Beete brauchen je 4 Liter Wasser.',37,'d')
 t(55,258 if edit else 225,'Reichen 20 Liter? Begründe.',37,'b')
 if not edit:
  box(54,369,889,74,14,white,line,2)
  for i in range(6):bed(132+147*i,306,1.14,i)
 finish('neu' if edit else 'schreiben')
wasser(True);wasser()
for i in range(6):
 blank(135,91,'#f7faf1');bed(67,44,1.16,i);finish('beet'+str(i))
for i in range(6):
 blank(210,58)
 t(4,29,'Nein.'[:i]+('|' if i<5 else ''),30,'d')
 finish('nein'+str(i))
tokens='Die kleine Biene fliegt und sammelt süßen Nektar.'.split()
size=32
total=sum(font(size,'d').getlength(a)/S for a in tokens)+len(tokens)*10+7*1
X=(1000-total)/2
coords={}
for i,z in enumerate(tokens):
 w=ceil(font(size,'d').getlength(z)/S)+10
 if i in (1,3,5,6):
  coords[str(i)]=(round(X+w/2,1),380,w)
  for j in range(2):
   blank(w,57,[white,'#ffce98' if i in (3,5) else '#bcdfff'][j])
   mid(w*.5,28,z,size,'d',ink)
   if j:ln([(5,53),(w-5,53)],o if i in (3,5) else b,3)
   finish('wort%d%d'%(i,j))

 X+=w+1
# redraw unmarked words on full sheet, exact spacing like separate meshes
base('Secure','01     /     Wortarten',1)
t(53,175,'Markiere die Verben und Adjektive.',37,'b')
box(49,316,899,128,21,white,line,1.7)
X=(1000-total)/2
for i,z in enumerate(tokens):
 w=ceil(font(size,'d').getlength(z)/S)+10
 if i not in (1,3,5,6):mid(X+w*.5,380,z,size,'d')
 X+=w+1
finish('satz')
(root/'layout'/'woerter.json').write_text(json.dumps(coords))
for i,(text,fg,bg,w) in enumerate([('Verben',o,'#ffdbb0',202),('Adjektive',b,'#c8e5ff',243),('A   (2 | 3)',b,'#c8e5ff',234),('B   (5 | 1)',o,'#ffdbb0',234)]):
 for j in (0,1):
  blank(w,63)
  box(1,1,w-2,61,30,bg if j else white,fg if j else line,3 if j else 1.8)
  dot(37,31,17,'#e26016' if fg==o else '#1671cc')
  if j:tick(37,31,1,white)
  t(69,32,text,26,'b',fg if j else ink)
  finish('tinte%d%d'%(i,j))
base('Secure','02     /     Pflanzplan',2)
t(53,179,'Setze beide Punkte.',34,'b')
for i,z in enumerate(['Sonnenblume','Erdbeere']):
 t(56,240+i*124,z,20,'d',soft)
box(428,96,514,346,15,white,line,1.5)
gx,gy,step=501,394,59
for i in range(7):
 x=gx+i*step
 ln([(x,gy),(x,gy-4.4*step)],'#ccdbd6',1.7)
 mid(x,gy+22,str(i),19,'d',soft)
for i in range(1,5):
 y=gy-i*step
 ln([(gx,y),(gx+6.43*step,y)],'#ccdbd6',1.7)
 mid(gx-22,y,str(i),19,'d',soft)
ln([(gx,129),(gx,gy),(885,gy)],ink,2.5)
ln([(gx-6,139),(gx,128),(gx+6,139)],ink,2.5)
ln([(876,388),(887,gy),(876,400)],ink,2.5)
mid(gx-24,126,'y',22,'d');mid(911,392,'x',22,'d');finish('plan')
for i,fg in enumerate(['#166ac2','#e96314']):
 blank(37,37,white);dot(18.5,18.5,16.3,fg);mid(18.5,18.5,'AB'[i],21,'b',white);finish('punkt'+str(i))
base('Secure','Schulgarten')
dot(500,205,62,mint);tick(500,205,4.0,teal);mid(500,330,'Test abgegeben',51,'b');mid(500,401,'Alle drei Antworten sind da.',28,'d',soft);finish('fertig')
base('Wilma','Vorkorrektur')
t(50,131,'Reichen 20 Liter?',34,'b')
box(52,175,406,112,18,'#fff0ce')
t(76,207,'Schülerantwort',21,'d','#805219');t(76,253,'„Nein.“',40,'b')
box(52,303,406,136,18,'#edf1ee')
t(76,332,'Musterlösung',21,'b',soft)
t(76,374,'6 × 4 Liter = 24 Liter',26,'d')
t(76,412,'Es fehlen 4 Liter.',26,'b',teal)
t(508,194,'Punktevorschlag',25,'b',soft)
t(53,487,'Du entscheidest.',29,'b',teal)
finish('wertung')
for i,(txt1,clr,fg) in enumerate([('Antwort richtig',mint,teal),('Begründung fehlt','#ffe6d4','#9d3e09')]):
 blank(435,62,clr);dot(31,31,17,fg)
 if i:mid(31,31,'!',24,'b',white)
 else:tick(31,31,1.15)
 t(63,32,txt1,27,'b',fg);finish('pruef'+str(i))
blank(435,69,deep);mid(217.5,35,'1 von 2 Punkten',29,'b',white)
for x0,tag0 in [(38,'−'),(397,'+')]:
 dot(x0,34,22,'#31675e');mid(x0,33,tag0,27,'d',white)
finish('vorschlag')
blank(435,69,teal);mid(217.5,35,'1 von 2 Punkten',29,'b',white);tick(38,34,1.3,white);finish('entschieden')
