"""GC-DESIGN-05. Regiebuch der 40-Sekunden-Stabübergabe. Grafische Auflagemarken und Schriftbasis aus der Produktion 03.1."""
from pathlib import Path
from reportlab.lib.utils import simpleSplit
import math
here=Path(__file__).resolve().parent
assets=here.parents[1]/'assets'
out=here.parent/'output';out.mkdir(exist_ok=True)
tmp=here/'tmp'/'pdfs';tmp.mkdir(exist_ok=True,parents=True)
from PIL import Image
import numpy as np
from reportlab.lib.utils import ImageReader
from functools import lru_cache

# Intervalle in Originalpixeln. Leserichtung immer vom Publikum aus.
zones={
 'remy':[('Fuß links',307,536),('Gehäuse hinten',540,584),('Gehäuse vorn',681,769),('Gehäuse rechts',1045,1116),('Fuß rechts',1118,1205)],
 'emmi':[('Pfote links',364,553),('Pfote rechts',665,886)],
 'coco':[('Ferse links',406,607),('Sitzfläche',632,782),('Ferse rechts',808,983)],
 'wilma':[('Fuß links',274,502),('Fuß rechts',600,851)]}
weights={'remy':'Sitzend hinter der Maschine','coco':'Sitzend auf Becken und Fersen','emmi':'Beide Pfoten am Boden','wilma':'Beide Zehenfächer am Boden'}
@lru_cache(None)
def geometry(n):
    with Image.open(assets/(n+'.png')) as im:
        alpha=np.array(im.getchannel('A'))>127
    Y,X=np.nonzero(alpha);h,w=alpha.shape
    # Pixel edges, not centers. Reject transparent bleed texels outside silhouette.
    l,t,right,b=map(int,(X.min(),Y.min(),X.max()+1,Y.max()+1))
    edge=np.where(alpha.any(axis=0),h-np.argmax(alpha[::-1],axis=0),0)
    pts=[]
    for label,a,z in zones[n]:
        y=int(edge[a:z].max());xs=np.flatnonzero(edge[a:z]==y)
        x=int(a+xs[len(xs)//2])
        pts.append((label,a,z,x,y))
    assert max(pt[-1] for pt in pts)==b
    return (w,h,l,t,right,b,edge,pts)
@lru_cache(None)
def shadows(n):
    w,h,l,t,right,b,edge,pts=geometry(n)
    # Independent shadow layer. Broad diffuse return, penumbra, then outline at each pad.
    H=b-t;W=right-l
    left=int(l-H*.37);top=int(b-H*.30)
    width=int(W+H*.80);height=int(H*.51)
    xx=np.arange(width,dtype=np.float32)[None,:]+left
    yy=np.arange(height,dtype=np.float32)[:,None]+top
    def gauss(x0,y0,rx,ry):
        return np.exp(-.5*(((xx-x0)/rx)**2+((yy-y0)/ry)**2))
    alpha=.39*gauss((l+right)/2+.038*H,b-.004*H,W*.282,H*.047)
    def add(a):
        nonlocal alpha
        alpha=1-(1-alpha)*(1-a)
    for label,a,z,x,y in pts:
        add(.54*gauss(.5*(a+z)+H*.008,y-.004*H,.38*(z-a),H*.019))
        # Tactile inset follows the silhouette at the grounding plane, tapered up each side.
        grid=np.arange(a,z)
        outline=np.interp(xx,grid,edge[a:z]).astype('f')
        solid=np.maximum(0,(y-outline)/H)
        rel=np.abs(xx-((a+z)*.4+x*.2))/(.5*(z-a))
        add(.94*np.exp(-.5*((yy-outline+H*.001)/(.0068*H))**2-.5*(solid/.021)**2-.58*rel**6))
    if n=='remy':
        add(.6*gauss(876,1145-(xx-876)*.082,151,12))
    image=np.empty((height,width,4),dtype=np.uint8)
    image[:,:,:3]=(0,5,21)
    image[:,:,3]=np.clip(np.rint(alpha*255),0,255).astype(np.uint8)
    return ImageReader(Image.fromarray(image)),left,top,width,height
@lru_cache(None)
def floor_art():
    # A single cyclorama under the entire cast. No horizon line or separate plinths.
    xx=np.linspace(-1,1,1600,dtype=np.float32)[None,:]
    yy=np.linspace(0,1,400,dtype=np.float32)[:,None]
    rg=np.empty((400,1600,4),np.uint8)
    for i,(l,r) in enumerate([(57,84),(143,107),(173,169)]):rg[:,:,i]=l+(r-l)*(xx+1)*.5
    strength=(.26+.13*np.exp(-.5*((xx+.36)/.72)**2))*np.exp(-.5*((yy-.735)/.182)**2)
    rg[:,:,3]=np.rint(255*strength).astype('uint8')
    return ImageReader(Image.fromarray(rg))
def projected(n,cx,y,H):
    w,h,l,t,right,b,edge,pts=geometry(n)
    scale=H/(b-t);x0=cx-scale*(l+right)*.5;y0=y-scale*b
    box=[x0+scale*l,y-H,scale*(right-l),H]
    contacts=[[n.title(),label,round(x0+scale*(x+.5),2),round(y0+scale*ye,2),round((z-a)*scale,2)] for label,a,z,x,ye in pts]
    return (x0,y0,scale,box,contacts)
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor
from reportlab.pdfbase import pdfmetrics as pm
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.utils import ImageReader
from PIL import Image
import pypdfium2 as pdfium
from functools import lru_cache
import sys
FONT=Path('/System/Library/Fonts/Supplemental')
for name,file in [('A','Arial'),('B','Arial Bold'),('H','Arial Black'),('I','Georgia Italic'),('N','DIN Alternate Bold'),('M','Andale Mono')]:
 pm.registerFont(TTFont(name,str(FONT/(file+'.ttf'))))
INK='#102045';BLUE='#285AC9';OR='#B76319';GR='#13775F';WH='#FFFFFF';GL='#CCDCF8';V='#6333EB';PALE='#EAF0FC';G='#526487';LIGHT='#B5CBF0'
def co(c):return HexColor(c)
@lru_cache(None)
def im(n):
    p=assets/(n+'.png');a=Image.open(p)
    return ImageReader(str(p)),a.width/a.height
W,H=1120,792
FILE=out/'GradeCrew-Regiebuch-40s.pdf'
c=canvas.Canvas(str(FILE),pagesize=(W,H),pageCompression=1)
c.setTitle('Von Hand zu Hand | GradeCrew | 40 Sekunden');c.setAuthor('GradeCrew');c.setSubject('Pitchfilm mit Coco, Remy, Emmi und Wilma. Regie, Figurenanimation und Spielprobe.')
D='#0B1C3F';mid='#132F5A';line='#C7D6E8';ink='#10254B';mute='#455B7B';mint='#87E9D1';sky='#ABC9FA';orange='#FFBB62';teal='#076659';slate='#D5E4F9';paper='#FBFCFE';violet='#5130BB';blue='#254CBF';bg='#EBF1FB'
p=0;bad=[];cast=['coco','remy','emmi','wilma'];roles=['Moderation','Testentwurf','Überarbeitung','Vorkorrektur']
def R(x,y,w,h,col,r=0):
 c.setFillColor(co(col));c.roundRect(x,H-y-h,w,h,r,fill=1,stroke=0)
def dot(x,y,r,col):
 c.setFillColor(co(col));c.circle(x,H-y,r,fill=1,stroke=0)
def L(x,y,X,Y,col=line,w=.75):
 c.setLineWidth(w);c.setStrokeColor(co(col));c.line(x,H-y,X,H-Y)
def t(x,y,v,size=16,f='A',col=ink,align=0,width=None):
 v=str(v);a=pm.stringWidth(v,f,size)
 if width and a>width:
  if a>width*1.14:bad.append([p,v[:30],'overwidth',width,a])
  size*=width/a;a=width
 if x-align*a<-.02 or x+(1-align)*a>W+.02 or y>H:bad.append([p,v[:30],'outside'])
 c.setFillColor(co(col));c.setFont(f,size);c.drawString(x-align*a,H-y,v)
def mono(x,y,v,col=blue,size=12.5,a=0,w=None):t(x,y,v,size,'M',col,a,w)
def label(x,y,v,col=blue,s=12.5):t(x,y,v.upper(),s,'B',col)
def paragraph(x,y,width,end,v,z=17.5,lead=1.36,cl=ink,f='A',minsize=14):
 while True:
  ss=simpleSplit(v,f,z,width)
  if y+(len(ss)-1)*z*lead<end:break
  if z<minsize:bad.append([p,v[:28],'overflow',z]);break
  z-=.25
 for s in ss:t(x,y,s,z,f,cl,width=width);y+=z*lead
 return y
def gradient(x,y,w,h):
 c.saveState();a=c.beginPath();a.rect(x,H-y-h,w,h);c.clipPath(a,stroke=0)
 c.linearGradient(x,H-y,x+w,H-y-h,[co('#073D61'),co('#0B2149'),co('#1C1C4B')],[0,.54,1],extend=True)
 for j in range(6):
  c.setLineWidth(.9);c.setStrokeColor(co('#223962'));c.circle(x+w*.96,H-y+h*.47,h*(.75+j*.08),stroke=1,fill=0)
 c.drawImage(floor_art(),x,H-y-h,w,h*.55,mask='auto');c.restoreState()
def actor(n,x,base,h):
 x0,y0,k,_,_=projected(n,x,base,h)
 w,ht=geometry(n)[:2];mask,l,u,bw,bh=shadows(n)
 c.drawImage(mask,x0+l*k,H-y0-(u+bh)*k,bw*k,bh*k,mask='auto')
 c.drawImage(im(n)[0],x0,H-y0-ht*k,w*k,ht*k,mask='auto')
def mark(x,y,w):
 R(x,y,w,w,WH,w*.22);c.drawImage(im('mark')[0],x+w*.06,H-y-w*.94,w*.88,w*.88,mask='auto')
def go(key,x,y,w,h):
 c.linkRect('',key,(x,H-y-h,x+w,H-y),relative=0,thickness=0)
def new(name,key,group='',title='',tag='',dark=False,level=0):
 global p
 if p:c.showPage()
 p+=1;c.bookmarkPage(key);c.addOutlineEntry(name,key,level=level,closed=True)
 R(0,0,W,H,D if dark else paper)
 if p==1:return
 cl=WH if dark else ink;sub=sky if dark else mute;ru='#38507A' if dark else line
 t(44,34,'GradeCrew',16,'H',cl);mono(169,33,'/   VON HAND ZU HAND',sub,12)
 mono(1075,33,group,sub,12,1)
 L(44,51,1076,51,ru);L(44,744,1076,744,ru)
 mono(44,770,'INHALT    /    GC-DESIGN-05',sub,11.8);go('toc',38,748,222,39)
 mono(560,770,'3840 × 2160     /     30 fps     /     40 s',sub,11.8,.5)
 mono(1075,770,'%02d'%p,cl,13.2,1)
 t(43,111,title or name,39,'B',cl,width=819)
 if tag:mono(1075,106,tag,mint if dark else blue,13,1,206)
def block(x,y,w,h,name,v,z=17.5,dark=False):
 L(x,y,x+w,y,'#35537C' if dark else line);label(x,y+24,name,mint if dark else blue);paragraph(x,y+54,w,y+h-9,v,z,cl=WH if dark else ink)
def de(v):return ('%g'%v).replace('.',',')
def frames(a,b):return '%04d – %04d'%(round(a*30)+1,round(b*30))
def jump(a,b):return de(a)+'–'+de(b)+' s'
def app(x,y,w,h):
 R(x,y,w,h,'#7899CC',w*.053);R(x+1.6,y+1.6,w-3.2,h-3.2,'#0B1226',w*.05);R(x+8,y+8,w-16,h-16,WH,w*.035)
def bar(x,y,w,v):
 L(x,y,x+w,y,line,3);L(x,y,x+w*v,y,blue,3)
def fill_seats(x,y,u=1):
 for j in range(7):
  a=x+j*(u*68);b=y
  R(a,b,49*u,29*u,'#DBE8FD' if j<6 else '#FFE5BE',7*u)
  t(a+24.5*u,b+20*u,str(j+1),15*u,'B',ink,.5)
  for k in range(4):
   dot(a+(14+(k%2)*21)*u,b+(39 if k>=2 else -10)*u,6*u,line if j==6 and k>=2 else '#C36A18' if j==6 else blue)
def small_panel(i,x,y,w):
 h=w*9/16;gradient(x,y,w,h)
 if i in (0,7):
  mark(x+w*.256,y+22,w*.083);t(x+w*.37,y+47,'GradeCrew',25,'H',WH)
  for j,n in enumerate(cast):actor(n,x+w*(.149,.405,.644,.852)[j],y+h*.824,[79,76,83,84][j]*w/315)
  for j,n in enumerate(cast):t(x+w*(.149,.405,.644,.852)[j],y+h*.946,n.title(),12,'B',WH,.5)
 elif i in (1,2,6):
  n={1:'remy',2:'emmi',6:'wilma'}[i];actor(n,x+w*.796,y+h*.848,h*(.588 if i==1 else .716))
  app(x+14,y+32,w*.55,h-63)
  t(x+33,y+64,n.title(),12,'B',blue)
  t(x+33,y+94,{1:'Klasse 7',2:'26 : 4',6:'Sieben Tische.'}[i],20,'B',ink)
  t(x+33,y+120,{1:'Test erstellen',2:'Überarbeiten',6:'1 von 2 Punkten'}[i],14,'B',teal)
 elif i==3:
  app(x+20,y+18,w-40,h-36);t(x+40,y+54,'Klassenfest',18,'B',blue)
  t(x+40,y+85,'26 Kinder. 4 Plätze pro Tisch.',16,'A',ink)
  t(x+40,y+116,'Wie viele Tische braucht ihr?',16,'B',ink)
  t(x+40,y+138,'Begründe.',16,'B',ink)
 elif i==4:
  app(x+20,y+18,w-40,h-36);t(x+40,y+54,'Wortarten',18,'B',blue)
  for j,(s,col) in enumerate([('springt','#FFE2C9'),('landet','#FFE2C9'),('flinke','#D9EAFF'),('weichen','#D9EAFF')]):
   a=x+39+(j%2)*128;b=y+68+(j//2)*41;R(a,b,118,32,col,6);t(a+59,b+22,s,16,'B',ink,.5)
 elif i==5:
  app(x+20,y+18,w-40,h-36);t(x+40,y+68,'Punkte setzen',16,'B',blue)
  for j in range(6):L(x+176+j*20,y+52,x+176+j*20,y+136,line);L(x+176,y+36+j*20,x+276,y+36+j*20,line)
  L(x+176,y+36,x+176,y+136,mute);L(x+176,y+136,x+276,y+136,mute)
  for j,(v,cl,dy,dx) in enumerate([('A (2|4)',blue,4,2),('B (5|1)','#A34B0C',1,5)]):
   t(x+40,y+98+24*j,v,16,'B',cl);dot(x+176+dx*20,y+136-dy*20,6,cl)
refs=[149,291,441,534,690,821,1045,1182]
preview='--preview' in sys.argv
if preview:refs=[154,291,441,535,698,819,1045,1170]
allrefs=[145,189,297,339,488,534,690,821,898,939,1095,1182]
def plate(fram):
 if preview:return here.parent/'proof'/('B%04d.jpg'%fram)
 a=here.parent/'frames'/('GC-%04d.jpg'%fram);b=here.parent/'proof'/'qc'/('scene-%02d.jpg'%(allrefs.index(fram)+1)) if fram in allrefs else a
 for f in (a,b):
  if f.is_file() and '--frames' in sys.argv:return f
 if '--frames' in sys.argv:raise FileNotFoundError(a)
 return None
def panel(i,x,y,w):
 fram=refs[i];f=plate(fram)
 if f:
  c.drawImage(str(f),x,H-y-w*9/16,w,w*9/16)
  mono(x,y+w*9/16+19,'SPIELPROBE    /    BILD %04d'%fram,mute,11.5);return
 small_panel(i,x,y,w);mono(x,y+w*9/16+19,'KOMPOSITIONSSKIZZE',mute,11.5)
new('Von Hand zu Hand','start')
gradient(0,0,W,H)
mark(47,44,55);t(122,81,'GradeCrew',27,'H',WH);mono(1072,76,'GC-DESIGN-05    /    REGIEBUCH',sky,14,1)
mono(48,164,'PITCHFILM     /     SPIELPROBE',mint,15)
t(44,256,'Von Hand zu Hand',78,'B',WH)
t(49,310,'Ein iPad wandert durch die Crew. Am Ende entscheidet die Lehrkraft.',25,'A',slate)
for j,n in enumerate(cast):
 x=[169,440,708,944][j];actor(n,x,625,[239,230,252,254][j]);t(x,670,n.title(),20,'B',WH,.5);t(x,693,roles[j],15.5,'A',slate,.5)
L(49,726,1070,726,'#37557A');mono(49,759,'40 SEKUNDEN    /    1.200 BILDER',mint,13);mono(1071,759,'4K UHD    /    30 fps',sky,13,1);go('toc',0,0,W,H)
new('Inhalt','toc','LESEWEG','Ein Test, vier Übergaben','Kapitel anklicken')
paragraph(45,155,1000,212,'Coco stellt das Team vor. Remy entwirft den Test, Emmi macht aus einer Division eine Aufgabe fürs Klassenfest. Die Klasse beantwortet sie. Wilma schlägt Punkte vor. Wer unterrichtet, entscheidet.',20)
contents=[('dialog','03','Sprechprobe','Acht kurze Einsätze und eine lange Spielpause'),('bewertung','04','Die Aufgabe','Warum sieben Tische nur einen Punkt bringen'),('griff','05','Doppelgriff','Viermal 45 Bilder für ein glaubwürdiges Gewicht'),('kurven','06','Griffwechsel','Kontaktpunkte, Druck und Gegenbewegung'),('sec0','07–14','Sekundenregie','Für jede Sekunde eine Spiel- und Kameraanweisung'),('coco','15–18','Die vier Figuren','Mimik, Gelenke und Requisiten für das 360°-Modell'),('studio','19','Bühne und Ton','Bodenkontakt, Licht, Lesbarkeit und Mischung'),('qa','20','Abnahme','Prüfungen vor dem nächsten Dreh')]
for j,(key,page,title,desc) in enumerate(contents):
 y=230+48*j;L(45,y,1075,y);mono(45,y+30,page,blue,14);t(157,y+31,title,18,'B');t(446,y+31,desc,17,'A',mute);t(1066,y+30,'›',19,'B',blue,1);go(key,44,y+2,1031,46)
R(44,632,1032,92,bg,9);label(64,659,'Stand der Spielprobe')
paragraph(64,687,983,722,'Die Originalmotive bewegen sich als frontale 3D-Reliefs. iPad und Hände sind räumlich modelliert. Die Probe hat Musik, Geräusche und eingeblendete Sätze. Die Sekundenregie beschreibt das Ziel für den nächsten Dreh mit Rundum-Modellen und Stimmen.',16.5)
dialog=[(.25,2.05,'Coco','Hi, ich bin Coco.','Ein Atemzug, dann das Zwinkern.'),(2.25,5.45,'Coco','Das sind Remy, Emmi und Wilma.','Jeder Name bekommt einen Blick.'),(7.10,9.8,'Remy','Ich entwerfe den Test.','Ruhig, „Test“ leicht betonen.'),(12.05,15.65,'Emmi','Wie wär’s mit einer Aufgabe zum Klassenfest?','Fragend. „Klassenfest“ auskosten.'),(17.10,19.25,'Coco','Jetzt ist deine Klasse dran.','Schon bei der Übergabe einsetzen.'),(32.10,35.25,'Wilma','Sieben stimmt. Die Begründung fehlt.','Zwischen den Sätzen kurz absetzen.'),(35.45,37.35,'Coco','Du entscheidest.','Direkt zur Lehrkraft. „Du“ betonen.'),(37.65,39.85,'Coco','Zurück zu dir, Martin.','Bei „Martin“ zur Bühne schauen.')]
new('Sprechprobe','dialog','TEXT UND ATEM','Weniger sagen, mehr zeigen','Lesefassung')
paragraph(45,155,1010,202,'Jede Figur spricht später in ihrer natürlichen Stimmlage. Wer früher fertig ist, lässt die Pause stehen. Die Zeitfenster sind Sollwerte. Beim Schnitt werden die Grenzen auf ganze Bilder gerundet.',18.5)
for x,v in [(45,'Zeit in Sekunden'),(219,'Stimme'),(321,'Wortlaut'),(738,'Spielrichtung')]:label(x,231,v)
for j,(a,b,who,what,how) in enumerate(dialog):
 y=248+j*45;L(45,y,1075,y);mono(45,y+28,('%.2f – %.2f'%(a,b)).replace('.',','),mute,13.5)
 t(219,y+28,who,16.3,'B',blue);t(321,y+28,what,17.1,'B',ink,width=408);t(738,y+28,how,16.3,'A',mute,width=337)
L(45,610,1075,610)
words=sum(len(v.split()) for a,b,w,v,h in dialog);span=sum(b-a for a,b,*_ in dialog)
for j,(a,b) in enumerate([(str(words),'Wörter insgesamt'),(de(round(span,2))+' s','geplante Sprechzeit'),('12,85 s','ohne Sprechtext am Stück'),('19,25 – 32,10 s','Zeit für die Aufgaben')]):
 x=45+261*j;t(x,668,a,29,'B',ink);t(x,699,b,16,'A',mute)
new('Die Aufgabe','bewertung','DIDAKTIK','Warum sieben Tische nur einen Punkt bringen','Emmi und Wilma')
label(45,159,'Vorher');t(44,235,'26 : 4',62,'B',blue);t(45,269,'Eine Rechenaufgabe',17,'A',mute)
L(344,143,344,285);label(383,159,'Nachher');t(382,200,'26 Kinder. 4 Plätze pro Tisch.',25,'A')
t(382,237,'Wie viele Tische braucht ihr? Begründe.',26,'B')
t(383,270,'Die Klasse soll das Ergebnis im Alltag deuten.',17,'A',mute)
R(44,311,1031,181,bg,12);fill_seats(83,382,1.26)
L(694,333,694,469,'#BACBE6');t(721,368,'6 × 4 = 24',27,'B');t(721,400,'Für zwei Kinder fehlen Plätze.',17.5)
t(721,444,'Der siebte Tisch wird gebraucht.',18,'B',teal)
block(45,524,482,199,'Schülerantwort  /  „Sieben Tische.“','Ein Punkt für die richtige Anzahl. Für den zweiten Punkt müsste die Antwort zeigen, warum sechs Tische zu wenig sind. Der Hinweis mit den 24 Plätzen gehört zur Musterlösung und darf der Antwort nicht zugeschrieben werden.',17.4)
block(570,524,504,199,'Vorschlag  /  1 von 2 Punkten','Auch „Bei sechs Tischen bleiben zwei Kinder übrig“ reicht als Begründung. Der Wortlaut ist offen. Die Lehrkraft prüft den Punktvorschlag und bestätigt ihn in dieser Szene selbst. Der Zeiger macht den Rollenwechsel sichtbar.',17.4)
new('Doppelgriff','griff','CHOREOGRAFIE','Ein Handschlag am Rand des iPads','4 × 45 Bilder')
paragraph(45,156,985,201,'Der Blick führt, die Hand folgt. Einen Moment lang teilen sich beide das Gewicht. Erst dann lässt die erste Figur los. Bei allen vier Übergaben wandert das iPad von links nach rechts.',19.5)
for x,v in [(45,'Strecke'),(354,'Einstellung'),(528,'Beide greifen'),(721,'Erste Hand löst'),(912,'Bildbereich')]:label(x,239,v)
grips=[(5.5,'Coco an Remy'),(10.5,'Remy an Emmi'),(17,'Emmi an die Klasse'),(30.5,'Klasse an Wilma')]
for j,(a,name) in enumerate(grips):
 y=256+46*j;L(45,y,1075,y);t(45,y+28,name,18,'B');mono(354,y+28,jump(a,a+1.5),mute,14)
 mono(528,y+28,de(round(a+.58,2))+' s',teal,15);mono(721,y+28,de(round(a+.95,2))+' s',violet,15);mono(912,y+28,frames(a,a+1.5),mute,14)
L(45,440,1075,440)
if '--frames' in sys.argv or preview:
 for j,fram in enumerate([188,338,535,938] if preview else [189,339,534,939]):
  x=45+j*261;c.drawImage(str(plate(fram)),x,H-468-246*9/16,246,246*9/16);mono(x,629,'BILD %04d'%fram,mute,11.5)
 t(45,672,'Erst stützen, dann loslassen.',20,'B')
 paragraph(45,701,1027,730,'Die linke Hand stützt das iPad seitlich im unteren Drittel. Beim Doppelgriff gibt das Handgelenk leicht nach. Erst wenn die Hand rechts das Gewicht übernommen hat, lösen sich die Finger links von der Rückseite.',16.5)
else:
 for j,(title,desc) in enumerate([('Anbieten','Die linke Hand hält den seitlichen Rahmen. Die rechte kommt mit offenem Griff ins Bild.'),('Teilen','Beide Seiten tragen. Der Rahmen sinkt ein wenig, die Handballen geben nach.'),('Übernehmen','Rechts trägt allein. Links löst sich der Griff zuerst am Glas, dann unter dem Rand.')]):
  x=45+j*354;R(x,468,321,121,bg,9);app(x+86,483,150,90)
  for kk in range(2):
   pos=x+(85 if kk==0 else 237);s=1 if kk==0 else -1;col=blue if kk==0 else teal;off=(kk==0 and j==2) or (kk==1 and j==0)
   if off:pos-=s*33;col='#A4B8D9'
   L(pos-s*(20 if off else 50),536,pos,536,col,15);dot(pos,536,13,col);dot(pos,536,4,WH)
  mono(x+161,534,('L','L + R','R')[j],ink,14,.5)
  t(x,623,title,21,'B');paragraph(x,651,319,726,desc,16.3)
new('Griffwechsel','kurven','CHOREOGRAFIE','Wie sich die Last verlagert','Zielwerte für das Rig')
paragraph(45,156,1010,207,'Das iPad hat eine eigene Bahn. Beide Hände folgen festen Griffpunkten am Gehäuse. Die Kurven zeigen den geplanten Anteil am Gewicht. In der Probe sind beide Hände von Bild 18 bis 30 jeder Übergabe fest am Rahmen verankert.',18.5)
x0=114;gw=903;y0=265;gh=173
def gx(v):return x0+gw*v/1.5
R(gx(.58),y0,gx(.95)-gx(.58),gh,'#DDF6F0')
for a in [0,.5,1]:
 y=y0+gh*(1-a);L(x0,y,x0+gw,y,line,1);mono(x0-10,y+4,'%d %%'%round(a*100),mute,12,1)
for a in [0,.58,.95,1.5]:
 x=gx(a);L(x,y0,x,y0+gh,line,1);mono(x,y0+gh+25,'+'+de(a)+' s',mute,12,.5)
def share(a):
 u=max(0,min(1,(a-.58)/.37));return u*u*u*(10-15*u+6*u*u)
for k in range(150):
 a=k/100;b=(k+1)/100
 for j,col in enumerate((blue,teal)):L(gx(a),y0+abs(j-share(a))*gh,gx(b),y0+abs(j-share(b))*gh,col,3)
for xx,txt,cl in [(x0,'LINKE HAND',blue),(gx(.765),'DOPPELGRIFF',teal),(gx(1.5),'RECHTE HAND',teal)]:t(xx,246,txt,12,'B',cl,[0,.5,1][[x0,gx(.765),gx(1.5)].index(xx)])
block(45,503,317,220,'0 bis 0,58 s  /  Annäherung','Blick zur oberen Ecke. Nach zwei Bildern folgt der Kopf, dann die Schulter. Ellbogen offen halten. Die erste Figur führt das Gerät aus dem Unterarm nach vorn. Die zweite Hand sucht den freien Rand.',16.8)
block(398,503,317,220,'0,58 bis 0,95 s  /  Druck','Rund elf Bilder für die Gewichtsverlagerung. Bei halber Last höchstens 2° nachgeben. Die Griffpunkte bleiben am Rand. Die weiche Handfläche federt ein. Rückseite und Daumen getrennt prüfen.',16.8)
block(752,503,321,220,'0,95 bis 1,50 s  /  Lösen','Die entlastete Hand zieht sich in einem flachen Bogen zurück. Die zweite Figur dreht das Display frontal zur Kamera. Ohr, Feder oder Schwanz folgen zwei bis vier Bilder später.',16.8)
sequence=[
('Coco stellt die Crew vor','Die Namen im Bild','Coco führt mit einem kurzen Blick nach rechts von Figur zu Figur. Wer gerade nicht dran ist, bleibt ansprechbar. Das Publikum kann alle vier Namen in der richtigen Reihenfolge mitlesen.','Kleiner Witz','Nur ein Auge schließt sich. Remy schaut einen Moment zu früh zu Coco und merkt, dass er gleich dran ist.'),
('Remy entwirft den Test','Vom Griff zum Entwurf','Im gemeinsamen Griff liegt die Aufmerksamkeit auf dem Rand des Geräts. Dann wandert sie zur Klasse und zum Button. Die drei Aufgabenkarten öffnen sich nebeneinander.','Kameraziel','Die Karten müssen gleichzeitig lesbar sein. Nach dem Klick die Bewegung abbremsen. Der Rüssel verdeckt keine Überschrift.'),
('Emmi macht die Rechnung konkret','Ein klarer Unterschied','Die Zahlen 26 und 4 bleiben dieselben. Emmi ersetzt die nackte Division durch eine Frage, bei der man das Ergebnis verstehen muss. Die Antwort bleibt verborgen.','Spielrichtung','Beim Wort „Klassenfest“ richtet sich die Ohrspitze auf. Zuerst finden die Augen die Frage, dann weist die Pfote darauf.'),
('Die Klasse übernimmt','Übergabe in die Schülersicht','Die ganze Frage bleibt kurz stehen. Nach dem Speichern dreht Emmi das Gerät zur nächsten Hand. Mit der Übernahme wechselt die Sicht in GradeCrew Secure.','Für den Schnitt','Untertitel und Satz räumlich trennen. Die Auswahl der Wortart darf erst beim Stiftkontakt sichtbar werden.'),
('Vier Wörter, zwei Farben','Zuerst lesen, dann tippen','„Der flinke Fuchs springt und landet im weichen Gras.“ Die Verben bleiben orange, während die beiden Adjektive blau hinzukommen. Der Satz verschiebt sich dabei nicht.','Lesepause','Nach der vierten Markierung bleiben 1,3 Sekunden bis „Weiter“. Der Blick kann noch einmal über beide Farben wandern.'),
('Zwei Punkte und eine offene Antwort','Buchstabe und Farbe','A liegt bei (2|4), B bei (5|1). Ein falscher Tipp könnte ebenso gesetzt werden. Weder Klang noch Farbe verraten die Lösung. Die nächste Seite greift Emmis Klassenfest wieder auf.','Blickführung','Erst auf das Werkzeug, dann aufs Gitter. Die Stiftspitze verlässt nach jedem Kontakt die Zahl und gibt den Punkt frei.'),
('Wilma prüft die Antwort','Zwei klare Kriterien','Die Antwort bleibt genau so stehen, wie sie eingereicht wurde. Wilma findet die richtige Zahl und die fehlende Begründung. Ein Beispiel für eine Begründung steht nur in der Korrektur.','Zeit zum Nachdenken','Wilma lässt nach „stimmt“ Platz. Der zweite Hinweis bekommt dieselbe Aufmerksamkeit wie das richtige Ergebnis.'),
('Die Lehrkraft entscheidet','Der letzte Klick','Wilma zieht ihren Flügel zurück. Die Lehrkraft bestätigt selbst. Coco nimmt den Blick aus der Korrektur mit auf die Bühne. Zum Schluss stehen alle gemeinsam unter der Marke.','Anschluss an den Pitch','Martin tritt beim eigenen Namen ins Blickfeld. Die Musik endet eine Sekunde vor dem Bild. Die nächste Folie erst nach Bild 1.200 aufrufen.')]
seconds=[
('Die ganze Crew ist zu sehen. Coco nimmt Blickkontakt auf. Ab 0,25 s begrüßt er das Publikum.','Eine langsame Annäherung auf Augenhöhe. Das Gewicht bleibt auf Sitzfläche und Fersen.'),
('Bei 1,55 s zwinkert Coco. Die Wange hebt sich leicht. Das zweite Auge behält das Publikum im Blick.','Für das Zwinkern die Kamera kurz anhalten. Die Reflexe im offenen Auge bleiben stabil.'),
('Nach einer kurzen Pause beginnt Coco bei 2,25 s mit den Namen. Sein Blick wandert zu Remy.','Der Kopf folgt den Augen zwei Bilder später. Alle Rollen im Bild halten.'),
('Remy hebt kurz die Rüsselspitze. Auf ihren Namen stellt Emmi ein Ohr auf.','Nur die angesprochene Figur setzt einen Akzent. Die anderen folgen mit den Augen.'),
('Wilma nickt und wendet sich Coco zu. Coco bereitet die Übergabe vor.','Die linke Lichtkante des iPads wird zum Blickziel. Den Kontakt unter Wilmas Füßen erhalten.'),
('Der Satz endet bei 5,45 s. Ab 5,50 s bietet Coco Remy das iPad an.','Nähe über einen Schnitt auf die Hände herstellen. Die Flosse schiebt von unten, die Kante bleibt frei.'),
('Remy greift bei 6,08 s. Bis 6,45 s halten beide. Coco zieht die entlastete Flosse zurück.','Das iPad senkt sich leicht. Ein leiser Griff ist zu hören. Remy richtet es auf.'),
('Remy hat das Gerät. Ab 7,10 s benennt er seine Aufgabe. Klasse 7 und Lerncheck stehen bereit.','Die Schrift kommt auf die Schärfeebene. Die Ohrränder folgen dem letzten Kopfdrehen.'),
('Bei 8,35 s löst „Test erstellen“ den Entwurf aus. Die erste Karte zeigt die Wortarten.','Einen kurzen Tastenkontakt hören lassen. Die Karten öffnen sich in leicht versetzter Tiefe.'),
('Punkte setzen und 26 : 4 ergänzen die Auswahl. Remys Satz endet bei 9,80 s.','Das Trio jetzt ruhig zeigen. Emmis spätere Aufgabe erhält den letzten Blick.'),
('Ab 10,50 s dreht Remy die rechte Gerätekante zu Emmi. Ihr Blick findet den Griff.','Die zweite Übergabe wieder von links nach rechts zeigen. Am Rand Platz für Emmis Pfote lassen.'),
('Bei 11,08 s schließt sich Emmis Griff. Ab 11,45 s löst Remy. Sein Rüssel weicht zurück.','Emmi greift um die Kante, bevor sie das Gerät zu sich zieht. Das Fell bewegt sich noch kurz nach.'),
('Ab 12,05 s schlägt Emmi das Klassenfest vor. Auf der Fläche steht noch 26 : 4.','Mit dem Blick auf die Division schneiden. Die Pfote führt zur Bearbeitung. Den Text freihalten.'),
('Bei 13,15 s startet „Überarbeiten“. Die Zahlen erscheinen mit den Angaben zu Kindern und Plätzen.','Die Einheit direkt an die jeweilige Zahl setzen. Auf dem letzten Teil der Bewegung abbremsen.'),
('Die Frage ist lesbar. Emmi hebt das Ohr, der Marker deutet kurz auf „Begründe“.','Den Marker unter dem Text führen. Genug Abstand zwischen der Aufgabe und der Lesefassung lassen.'),
('Emmis Satz endet bei 15,65 s. Das Publikum kann die neue Aufgabe noch einmal überfliegen.','Die Kamera hält. Emmi senkt den Marker und schaut zu „Speichern“.'),
('Bei 16,65 s wird gespeichert. Emmi hebt die Pfote und bereitet die Übergabe vor.','Die Rückmeldung kurz stehen lassen. Die Frage bleibt bis zum Wechsel unverdeckt.'),
('Emmi reicht das iPad weiter. Coco setzt bei 17,10 s ein. Beide Seiten halten von 17,58 bis 17,95 s.','Erst die Hand, dann den Rahmen zur Kamera drehen. Emmis Pfote öffnet sich zuletzt.'),
('Ab 18,50 s öffnet sich die Schülersicht in Secure. Die erste Aufgabe zeigt den ganzen Satz.','Kamera frontal auf das Glas. Der Stift kommt von unten und lässt beide Farbfelder frei.'),
('Bei 19,10 s Orange für Verben wählen. Cocos Satz endet bei 19,25 s. Bei 19,70 s „springt“ markieren.','Die Farbe erscheint beim Kontakt. Vor dem Weiterziehen die Spitze kurz anheben.'),
('Bei 20,30 s wird auch „landet“ orange. Die Spitze wechselt zum zweiten Werkzeug.','Beide Markierungen bleiben sichtbar. Die Spitze auf einem kurzen Bogen vom Satz wegführen.'),
('Bei 21,00 s Blau für Adjektive wählen. Bei 21,60 s „flinke“ markieren.','Die Wortart bleibt beschriftet. Der Stift kreuzt den Satz nur beim Wechsel.'),
('Bei 22,30 s „weichen“ markieren. Jetzt sind zwei Verben und zwei Adjektive hervorgehoben.','Die Spitze hebt ab. Das Publikum sieht den Satz vollständig und ohne weitere Bewegungen.'),
('Bis 23,60 s die Farben stehen lassen. Dann „Weiter“ antippen.','Die Perspektive und die Außenkante des Geräts beibehalten. Nur die Aufgabenfläche wechselt.'),
('Ab 24,00 s ist das Raster zu sehen. Bei 24,45 s Punkt A in Blau wählen.','Die Stiftspitze zeigt vom Buchstaben zur x-Achse. Nullpunkt und Zahlen bleiben frei.'),
('Bei 25,15 s A bei (2|4) setzen. Den Buchstaben gleichzeitig mit dem Punkt zeigen.','Die Spitze einen Moment zurücknehmen. Das leise Glasgeräusch quittiert die Eingabe.'),
('Bei 26,00 s B in Orange wählen. Bei 26,75 s B bei (5|1) setzen.','Die Spitze läuft diagonal nach rechts unten. A bleibt im Bild. Beide Kontakte klingen gleich.'),
('Beide Punkte sichtbar halten. Bei 27,70 s „Weiter“ antippen.','Das Gitter bis zum Seitenwechsel unbewegt lassen. Die Kamera behält den Rahmen als Bezug.'),
('Emmis Frage kehrt zurück. Ab 28,35 s entsteht die Antwort „Sieben Tische.“','Das Eingabefeld unter der Aufgabe zeigen. Der Text wächst von links, ohne den Satz umzubrechen.'),
('Die Antwort ist fertig. Sie nennt nur die Zahl der Tische. Die Begründung fehlt.','Keine Musterlösung einblenden. Der Blick wandert von der Antwort zur Abgabe.'),
('Bei 30,15 s abgeben. Bei 30,50 s wandert das iPad von der Klasse zu Wilma.','Neuer Griff im vertrauten Ausschnitt. Die Lehrkraft sieht die Arbeit erst nach der Abgabe.'),
('Wilma greift bei 31,08 s. Ab 31,45 s löst die Klasse. Die Eule zieht das Gerät zu sich.','Den Stift aus der Griffzone nehmen. Der Schatten unter dem Flügel folgt dem Kontakt.'),
('Ab 32,10 s liest Wilma die Antwort. Die eingereichten Worte stehen über den Kriterien.','Die Pupillen gehen zuerst zur Zahl. Die Brillenfassung bleibt fest am Kopf.'),
('Bei 33,10 s erscheint das richtige Ergebnis als erstes erfülltes Kriterium. Wilma nickt.','Den Flügel nur kurz anheben. Nach „stimmt“ Luft lassen. Noch keine Gesamtbewertung bestätigen.'),
('Bei 34,20 s folgt die fehlende Begründung. Sechs Tische hätten nur 24 Plätze.','Den Musterhinweis von der Schülerantwort absetzen. Wilma gibt die Fläche für den Punktwert frei.'),
('Der Vorschlag steht bei 1 von 2 Punkten. Wilma endet bei 35,25 s. Ab 35,45 s spricht Coco.','Wilma schaut von der Antwort zur Lehrkraft. Den Stift aus dem Bereich der Bestätigung ziehen.'),
('Die Lehrkraft bestätigt bei 36,85 s mit dem Zeiger. Erst jetzt ist die Entscheidung getroffen.','Den Klick im Bild und im Ton zusammenführen. Der Punktwert bleibt sichtbar.'),
('Cocos Satz endet bei 37,35 s. Ab 37,50 s sind alle vier im Bild. Bei 37,65 s gibt Coco zurück.','Zum ursprünglichen Gruppenbild zurückkehren. Logo und gradecrew.de stehen über der Crew.'),
('Coco schaut zu Martin. Die anderen folgen in kleinen Abständen. Emmi entspannt beide Ohren.','Die letzte Kamerafahrt beenden. Im Logo kehrt das kurze Klaviermotiv zurück.'),
('Die letzte Sekunde der Musikspur bleibt still. Bis 39,85 s steht Cocos Satz. Ende bei 40,00 s.','Keine neue Geste mehr. Marke und Bodenkontakt bis Bild 1.200 halten. Martin übernimmt live.')]
assert len(seconds)==40
for i,(title,cap,copy,note,txt) in enumerate(sequence):
 new(title,'sec'+str(i),'SEKUNDENREGIE     /     %02d VON 08'%(i+1),tag=jump(i*5,i*5+5),level=0 if i==0 else 1)
 panel(i,45,144,335)
 label(45,395,cap);paragraph(45,426,333,563,copy,16.7)
 block(45,579,333,144,note,txt,16.2)
 for j in range(5):
  start=i*5+j;act,cam=seconds[start];y=145+j*117;L(416,y,1075,y)
  mono(417,y+22,'%02d–%02d s'%(start,start+1),blue,14);mono(1075,y+22,'BILD '+frames(start,start+1),mute,12.3,1)
  paragraph(417,y+46,655,y+73,act,16.9,1.21,ink,'B')
  paragraph(417,y+88,655,y+107,cam,15.2,1.2,mute)
 for j in range(8):
  x=45+j*42.5;R(x,728,34,4,blue if j==i else line,1.5);go('sec'+str(j),x,717,39,23)
rigs=[
('Coco','Eine Einladung mit einem Auge','Sitzfläche und beide Fersen am Boden. Nach dem Zwinkern wandert der Blick zu Remy. Für die Schlussgeste öffnet sich die Flosse zur Bühne.',[
 ('Auge und Wange',(464,348),'Beide Augäpfel mit gemeinsamem Blickziel und einzeln lösbaren Lidern. Beim Zwinkern um 1,55 s das Oberlid in fünf Bildern senken, drei halten und in sechs öffnen. Die Wange hebt sich höchstens ein Zehntel der Augenhöhe.'),
 ('Schnabel',(741,548),'Oberschale und Unterkiefer trennen. Die Mundwinkel seitlich an den Wangen verankern. Bei „Coco“ zweimal rund öffnen, die zweite Silbe kleiner anlegen. Schließung und seitliche Neigung unabhängig voneinander steuern.'),
 ('Flosse',(901,769),'Schulter, Ellenbogen und drei flexible Flossenabschnitte. Die Unterseite stützt den Rand. Eine kurze Gegenbewegung aus dem Brustkorb nimmt das Gewicht auf. Den Flossenansatz weich lassen, beim Lösen die Spitze zuletzt bewegen.'),
 ('Sitz und Füße',(516,998),'Becken und Brustkorb entkoppeln. Für die Verbeugung kippt der Brustkorb 4° nach vorn, während das Becken am Sitzpunkt bleibt. Je Fuß drei Zehen für den Druckwechsel einzeln ansteuern. Beide Fersenschatten behalten ihren Ursprung.')]),
('Remy','Ein Rüssel mit eigener Bewegung','Der Elefant sitzt hinter seiner Maschine. Seine Ohren reagieren leicht verzögert. Die Spitze darf neugierig sein, auch wenn beide Hände tragen.',[
 ('Ohren und Stirn',(259,417),'Jedes Ohr erhält Wurzel, Mitte und Rand. Beim Nicken bleibt der Rand drei Bilder zurück und schwingt einmal aus. Die Stirn hebt sich, bevor der Blick zu Emmi wechselt. Ein Lid kann früher öffnen als sein Gegenüber.'),
 ('Rüssel',(1028,567),'Den Rüssel über acht kurze Gelenke mit einer biegsamen Mittellinie führen. Basis, Mitte, Spitze und Drehung getrennt lösen. Die Spitze folgt dem Testentwurf, biegt beim Weiterreichen nach oben und lässt den Griff frei.'),
 ('Vorderhände',(667,802),'Schulter, Ellbogen, Handwurzel und drei Fingergruppen pro Seite. Eine Hand nimmt das iPad an. Vor der Weitergabe wechselt die Last über einen zweiten kurzen Stützgriff. Helle Nägel bewegen sich mit den Endgliedern.'),
 ('Maschine und Stand',(830,1017),'Die Schreibmaschine hat einen eigenen starren Körper. Tasten, Walze, Papier und Hebel getrennt führen. Vor dem Griff die tippende Hand ablösen. Wenn Remy sich vorlehnt, bleiben Maschine, Sitz und breite Hinterfüße am Boden.')]),
('Emmi','Eine Idee wird sichtbar','Beim Wort „Klassenfest“ steht ein Ohr auf. Die Pfote führt zum neuen Satz. Am Ende haben die Lernenden das Gerät in der Hand.',[
 ('Ohrspitzen und Blick',(470,267),'Ohransatz und Spitze je Seite einzeln drehen. Beim Einfall eine Spitze rund 8° aufrichten. Die zweite bleibt leicht geneigt. Augen, Brauen und Lider folgen erst der Rechnung und dann der neuen Frage.'),
 ('Maul und Schnauze',(497,598),'Unterkiefer, Mundwinkel, Wangen und Nasenrücken getrennt aufbauen. Beim „m“ von „mit“ beide Lippen sanft schließen. Die weiße Fellkante muss auch bei der seitlichen Kopfneigung durchgehend sichtbar bleiben.'),
 ('Pfote und Marker',(427,747),'Handgelenk und einzelne Ballen auf drei Griffarten vorbereiten. Der Marker hat eine eigene Halterung. Vor der Nahaufnahme Stift und Blatt ablegen. Die Ballen schließen sich nacheinander um den Rand.'),
 ('Schwanz und Beine',(344,900),'Schwanz mit sechs Abschnitten, verzögertem Spitzenbogen und Sperre gegen Bodendurchdringung. Bei der Übergabe knickt das vordere Sprunggelenk leicht ein. Die zweite Pfote übernimmt das Gegengewicht. Beide Sohlen bleiben belastet.')]),
('Wilma','Erst lesen, dann Platz machen','Die Eule nimmt das Gerät nach der Abgabe an. Ihr Flügel zeigt die beiden Kriterien. Den letzten Klick überlässt sie der Lehrkraft.',[
 ('Brille und Augen',(325,330),'Die Brille sitzt an Nasensteg und Schläfen. Die Gläser bleiben starr. Augäpfel und Lider bewegen sich dahinter frei, die Wimpern folgen dem Lidrand. Beim Blick nach unten zuerst die Pupillen senken, zwei Bilder später den Kopf.'),
 ('Schnabel und Gesicht',(536,665),'Unterkiefer separat aufklappen. Für „stimmt“ die Öffnung verkleinern, den Schnabel in der Satzpause schließen. Die hellen Gesichtsfedern leicht anheben, sobald Wilma das richtige Ergebnis erkennt.'),
 ('Flügel und Stift',(360,852),'Schulter, Ellenbogen, Handwurzel und drei überlappende Federfächer pro Seite. Erst auf die erste Zeile zeigen, dann auf die zweite. Das Handgelenk zieht zuerst zurück. Die Spitze bleibt vom Feld „Bestätigen“ entfernt.'),
 ('Blatt und Zehen',(830,965),'Blatt, Stift und iPad besitzen unabhängige Griffpunkte. Das Blatt kann vom Flügel gelöst werden. Zwei Stützen pro Fuß halten die Last über den Zehen. Beim Nicken schwingt der Federsaum zwei Bilder nach und kommt vor dem Klick zur Ruhe.')])]
for j,(n,claim,desc,parts) in enumerate(rigs):
 name=n.lower()
 new(n,name,'FIGUREN     /     AUSBAUZIEL 360°',title=n+'   /   '+roles[j],tag='Geplantes Vollmodell',level=0 if j==0 else 1)
 gradient(45,146,405,397);hh=[320,286,320,323][j];actor(name,248,492,hh)
 x0,y0,k,_,_=projected(name,248,492,hh)
 for i,(piece,(xx,yy),detail) in enumerate(parts):
  x=x0+k*xx;y=y0+k*yy;dot(x,y,13,WH);dot(x,y,11.3,D);t(x,y+4.5,i+1,13.2,'B',WH,.5)
  yp=146+145*i;L(488,yp,1075,yp);dot(501,yp+25,12,blue);t(501,yp+29.5,i+1,13,'B',WH,.5);t(526,yp+31,piece,19,'B')
  paragraph(488,yp+60,586,yp+135,detail,16.75,1.32)
 label(45,579,'Spielidee');t(45,615,claim,21,'B',ink,width=408);paragraph(45,647,402,727,desc,16.4)
 for ix,nn in enumerate(cast):
  xx=45+ix*103;R(xx,730,95,4,blue if j==ix else line,1.7);go(nn,xx,720,95,22)
new('Bühne und Ton','studio','GESTALTUNG','Licht, Stand und Klang','Für die Endfassung')
paragraph(45,157,1010,202,'Die Körper tragen das Gewicht. Unter den Füßen bleibt der Kontakt dunkel, weiter hinten läuft er weich aus. Die Aufgaben sind die hellsten Flächen im Bild.',19)
for j,(n,code) in enumerate([('Fond',D),('Tiefe',mid),('Punkt A',blue),('Punkt B','#AE4D0A'),('Verben','#FFE2C9'),('Adjektive','#D9EAFF'),('Bestätigung',teal)]):
 x=45+j*149;R(x,224,132,52,code,6);t(x,301,n,15.2,'B');mono(x,323,code,mute,12)
for j,(title,copy) in enumerate([
('Licht im Figurenraum','Breites Hauptlicht von links, etwa 35° seitlich und 30° über der Augenlinie. Weiche Aufhellung rechts mit halber Intensität. Ein kühler Saum trennt dunkle Federn vom Hintergrund. Den Glanz auf der Brille oberhalb der Pupillen halten.'),
('Stand und Kontakt','Unter jeder Ferse, Pfote und Sitzfläche einen eigenen Kontaktschatten vorsehen. Der Kern setzt direkt an der Silhouette an. Bei einer Gewichtsverlagerung nimmt seine Dichte auf der belasteten Seite zu. Die breite Raumverschattung bleibt weicher.'),
('Kamera und Schrift','Für die Gruppe 54 mm Brennweite bei 36 mm Sensorbreite wählen. Beim Griff darf sich die Kante drehen. Während eine Aufgabe gelesen wird, die Fläche nahezu frontal halten. Wichtige Schrift mindestens 192 Pixel vom Seitenrand und 108 Pixel vom Bildrand oben und unten platzieren.'),
('Musik und Geräusche','Das Klaviermotiv Fis, A, E kehrt beim Logo zurück. Beim Griff treten die Töne zurück. Erst die Hülle, dann ein leiser Kontakt am Glas. Beide Punkte klingen gleich. In der Probe liegen 46 Geräusche auf der Musik. Ab 39,00 s bleibt die Tonspur still.')]):
 block(45+j%2*532,354+j//2*189,499,184,title,copy,16.75)
new('Abnahme','qa','PRÜFPLAN','Woran wir den nächsten Dreh messen','Vor dem Master',dark=True)
paragraph(45,157,1015,216,'Zuerst die Wirkung in normalem Tempo prüfen. Danach jede Übergabe Bild für Bild ansehen. Die folgenden Tests gelten der nächsten Produktionsfassung.',19,cl=slate)
for j,(name,txt) in enumerate([
 ('01   /   Wiedererkennung','Front, beide Profile, beide Dreiviertelansichten und Rücken jedes Tiers vergleichen. Bei 4K auch die feinen Fellkanten, Wimpern, Nasenlöcher und Federn prüfen. Die Kontur der Vorderansicht muss zum Original passen.'),
 ('02   /   Freie Bewegung','Pro Figur Kopf drehen, beide Augen separat schließen, lächeln, greifen, lösen und zur Grundpose zurückkehren. Die Brille bleibt fest. Stift, Blatt und Maschine begleiten nur die Körperteile, die sie tatsächlich halten.'),
 ('03   /   Vier Übergaben','Über alle 45 Bilder jeder Übergabe mindestens einen tragenden Griff sichern. Die zweite Hand liegt vor dem Lösen an. Fünf Bilder vor und nach jedem Kontakt in Vorder-, Seiten- und Draufsicht auf Überschneidungen prüfen.'),
 ('04   /   Produkt und Bewertung','Orange und Blau nach der Wahl prüfen, A und B an den richtigen Schnittpunkten sehen. Die abgegebene Antwort lautet unverändert „Sieben Tische.“ Erst die Lehrkraft bestätigt den Vorschlag. Vor dem Pitch die Gestaltung am aktuellen Produkt abgleichen.'),
 ('05   /   Sprache und Raum','Alle acht Einsätze mit natürlicher Stimme aufnehmen. Die Sätze im Raum einmal mit geschlossenen Augen anhören. Bei Zeitdruck zuerst kürzen. Danach die Mundformen setzen, die Mischung anpassen und die letzte Geste mit Martin proben.'),
 ('06   /   Export und Projektion','1.200 fortlaufende Bilder, 30 fps und 3.840 × 2.160 Pixel prüfen. Bei 48 kHz sind es 1.920.000 Samples je Kanal. Die kleine Schrift vom letzten Sitzplatz lesen. Das Schlussbild bis zur Übernahme auf der Bühne stehen lassen.')]):
 block(45+j%2*531,227+j//2*167,499,166,name,txt,16.7,True)
assert p==20
if bad: raise ValueError(bad)
c.save()
print(FILE,p,'Seiten',FILE.stat().st_size,'Bytes')
