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
 title('Remy','Testerstellung')
 txt(35,128,'Neuen Test erstellen',37,'b')
 txt(36,183,'Jahrgangsstufe',19,'d',gray)
 box(34,201,612,54,10,'#f5f8ff','#d0daf2',1.3)
 ln([(604,225),(612,233),(620,225)],'#384e7c',2.4)
 txt(36,285,'Thema',19,'d',gray)
 box(34,303,612,54,10,'#f5f8ff','#d0daf2',1.3)
 finish('remy')
 swatch('seven',135,41,'Klasse 7','#f5f8ff',24,ink)
 blank(520,41,'#f5f8ff');txt(0,21,'Abwechslungsreicher Lerncheck',24,'d');finish('topic')
 swatch('go',239,56,'Test erstellen')
 swatch('ready',239,56,'Test erstellt',green)
def terrace():
 title('Emmi','Überarbeiten')
 txt(35,128,'Fläche berechnen',36,'b')
 txt(306,210,'Ein Rechteck ist 8 m lang',24,'m')
 txt(306,246,'und 5 m breit.',24,'m')
 txt(306,294,'Wie groß ist die Fläche?',24,'b')
 box(33,380,384,57,12,'#f1f3fc')
 txt(51,409,'Mach eine Alltagsaufgabe daraus.',19,'d',purple)
 finish('rechteck')
 title('Emmi','Überarbeiten')
 txt(35,128,'Terrasse planen',36,'b')
 txt(306,197,'Eine Packung Holzdielen',24,'m')
 txt(306,232,'reicht für 4 m².',24,'m')
 txt(306,283,'Wie viele Packungen',25,'b')
 txt(306,318,'brauchst du?',25,'b')
 txt(34,410,'Überarbeitete Aufgabe',20,'d',green)
 finish('terrasse')
 blank(257,201)
 box(5,11,220,137.5,2,'#e6effc',blue,2.4)
 for x in [5,225]:ln([(x,159),(x,169)],gray,1.4)
 ln([(5,164),(225,164)],gray,1.4);box(88,154,54,23,2,white)
 txt(115,165,'8 m',19,'d',ink,'mm')
 txt(243,80,'5 m',17,'d',ink,'mm',30)
 finish('area')
 for j in range(4):
  rng=np.random.default_rng(j+713);blank(28,138)
  ramp(0,0,28,138,['#fff0c7','#e8b47d','#ffd6a4','#f4be87'][j],['#d69559','#c07946','#d78b55','#ce8951'][j])
  for i in range(23):
   x=rng.random()*26+1;y=rng.random()*168-35
   ln([(x+math.sin(k*.48+i)*rng.uniform(.13,.5),y+k*2) for k in range(int(rng.uniform(8,28)))],['#e9b178','#f7c68f','#d89a68','#e6ac74'][j],.38)
  for y in [6,131]:
   dot(6,y,.92,'#a16b3f');dot(22,y,.92,'#a16b3f')
  finish('bohle'+str(j))
 swatch('change',211,56,'Überarbeiten')
 swatch('keep',211,56,'Speichern')
 swatch('kept',211,56,'Gespeichert',green)
def tablet(f):
 blank(1000,536);wordmark(47,39,1,True)
 box(763,18,202,41,20,'#e1f6ef');lock(787,40,.75)
 txt(810,40,'Prüfungsmodus',18,'b',green)
 for j in range(5):box(36+j*187,76,178,5,2,blue if j==f else '#d9e3f6')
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
def wilma():
 title('Wilma','Vorkorrektur')
 txt(35,110,'NATUR UND TECHNIK',16,'b',blue,spacing=1.3)
 txt(34,153,'Nenne zwei Gründe, warum Bäume',30,'b',ink,maxw=612)
 txt(34,191,'den Schulhof kühlen.',30,'b')
 finish('wilma')
 blank(612,66,'#eff3fd')
 txt(21,34,'Sie spenden Schatten.',29,'d')
 print('Schatten',21+font(29,'d').getlength('Sie spenden ')/S)
 finish('response')
 blank(610,40)
 dot(14,20,11,green);tick(14,20,.78)
 txt(38,21,'Schatten erkannt',21,'d',green)
 finish('why')
 blank(610,40)
 dot(14,20,11,'#f9dfbe');ln([(9,20),(19,20)],'#9e4c18',2.3)
 txt(38,21,'Zweiter Grund fehlt, z. B. Verdunstung.',21,'d','#914214')
 finish('missing')
 blank(387,54);txt(0,28,'KI-Vorschlag',22,'d',purple)
 box(154,0,206,54,13,'#eee8ff')
 txt(254,28,'−     1 / 2 P.     +',23,'b',purple,'mm')
 finish('pts')
 swatch('ok',212,55,'Bestätigen')
 swatch('yes',212,55,'Bestätigt',green)
if __name__=='__main__':
 cardinput();terrace();words();graph();wilma();blank(340,340);picture('mark',170,170,290,275);finish('mark')
