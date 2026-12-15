#!/usr/bin/env python3
"""Regiebuch für GradeCrew. Ausführung im Atelier mit ./buch/regie.py.

Der Bildsatz liest die laufende Blender-Ausgabe nur. Fehlt ein Bild, erhält
die Probe eine eigene Bildunterschrift. Mit demselben Befehl nach dem
Rendern entsteht der vollständige Bildsatz. Kein Netz und kein Blenderstart.
"""
from pathlib import Path
import ast, io, json, os, re, sys, wave, array, math
try:
    from reportlab.pdfgen.canvas import Canvas
    from reportlab.pdfbase import pdfmetrics as fm
    from reportlab.pdfbase.ttfonts import TTFont
    from reportlab.lib.colors import HexColor
    from reportlab.lib.utils import ImageReader
    from PIL import Image
except ImportError:
    py=Path.home()/'.cache/codex-runtimes/codex-primary-runtime/dependencies/python/bin/python3'
    if not py.is_file() or py.resolve()==Path(sys.executable).resolve():raise
    os.execv(str(py),[str(py),*sys.argv])

HERE=Path(__file__).resolve().parent
BASE=HERE.parent
DEST=BASE/'output'/'GradeCrew-Regie-Schulgarten.pdf'
DEST.parent.mkdir(exist_ok=True)
FONT='/System/Library/Fonts/Avenir Next.ttc'
for font,i in [('B',0),('D',2),('I',4),('M',5),('R',7),('H',8)]:
    fm.registerFont(TTFont(font,FONT,subfontIndex=i))
W,H=1060,700
INK='#103D35';FOREST='#0D3A32';DARK='#082E29';PAPER='#FFFDF5';VAN='#FFF0CA'
SAGE='#C8DEC5';MINT='#E7F0E2';OLIVE='#42695E';SEA='#1A6754';FADE='#BED0C3'
GOLD='#FFCE59';PEACH='#FAB68B';RUST='#A14721';SKY='#CADDF8';BLUE='#244B96'
WHITE='#FFFFFF';ORANGE='#F9B47C';COFFEE='#6D3B20'
read=lambda f:(BASE/f).read_text(encoding='utf-8')
load=lambda f:json.loads(read(f))
PLAN=read('planung/Regie.md')
PROJECT=re.search(r'GC-DESIGN-\d+',PLAN).group()
REV=re.search(r'Fassung (\d+)',PLAN).group(1)
FILM=PLAN.splitlines()[0].split('·')[-1].strip()
plan_times=[a+' bis '+b for a,b in re.findall(r'^\| (\d+,\d+)–(\d+,\d+) \|',PLAN,re.M)]
def constant(k):
    return ast.literal_eval(re.search(r'^'+k+r'\s*=\s*(\[.*\])',read('src/regie.py'),re.M).group(1))
cuts=constant('chapters')
assert cuts[0]==1 and cuts[-1]==1201 and len(cuts)==14
names=['Coco','Remy','Emmi','Wilma']
models={n:load('layout/'+n.lower()+'.json') for n in names}
mouth=load('voices/mouth.json')
srt=[]
for block in read('voices/dialog.srt').strip().split('\n\n'):
    ix,t,quote=block.split('\n',2)
    a,b=t.split(' --> ')
    person,line=quote.split(' · ',1)
    srt.append((person,a[6:-1],b[6:-1],line.strip()))
assert len(srt)==9 and all(len(mouth[k.lower()])==1200 for k in names)
sounds=load('sound/akzente.json')
checks=load('sound/kontrolle.json')
events={}
for item in sounds:events.setdefault(item['label'],[]).append(item['at_s'])
def when(key):
    if isinstance(key,tuple):return events[key[0]][key[1]]
    if isinstance(key,str):return events[key][0]
    return key
def dec(x,d=2):return f'{x:.{d}f}'.replace('.',',')
def ts(x):return dec(x).zfill(5)
def span(i):return f'{cuts[i]:04d}–{cuts[i+1]-1:04d}'
def times(i):return ts((cuts[i]-1)/30)+' – '+ts((cuts[i+1]-1)/30)+' s'
def role(i):
    return ['AUFTAKT','ENTWURF','SECURE','AUSWERTUNG','SCHLUSS'][sum(i>=v for v in (2,6,10,12))]
def art(i):return [GOLD,PEACH,SAGE,GOLD,PEACH][sum(i>=v for v in (2,6,10,12))]

# Der Bildanker liegt jeweils nach der Aktion oder auf dem klarsten Kontakt.
shots=[
(30,'Coco begrüßt das Publikum',
'Die Biene zieht nah an der Kamera vorbei. Coco steht im Licht, hebt eine Flosse und sucht den Blick des Publikums.',
[(0,'Beide Füße zeigen. Die zweite Flosse bleibt als Gegengewicht am Körper.'),(.24,'Coco wendet sich direkt an den Saal. Der Schnabel setzt mit dem ersten Wort ein.'),('Vorbeiflug','Die Biene zieht hörbar von links nach rechts.'),(1.30,'Coco zwinkert mit dem linken Auge.'),('Auf die Crew','Die Kamera öffnet den Ausschnitt.')],
[1],'Bei der Öffnung müssen beide Füße auf derselben Fläche stehen. Der Kontaktschatten muss direkt an den Zehen beginnen.'),
(101,'Remy ist schon bei der Arbeit',
'Die Kamera gibt den Blick auf die Crew frei. Die kleine Pointe entsteht, weil Remy schon tippt, während Coco ihn vorstellt.',
[(1.94,'Coco blickt zu Remy. Erst die Augen bewegen, dann den Kopf folgen lassen.'),('Typenhebel','Beim ersten Anschlag zur blauen Schreibmaschine wechseln.'),(3.46,'Das Tempo der Pfoten leicht variieren. Die anderen Figuren hören zu.'),('Wagenrücklauf','Die Walze läuft zurück. Die kurze Pause gehört Remys Reaktion.')],
[2],'Namen und Rollen müssen von den Gesichtern getrennt bleiben. Remys letzter Tastenschlag führt zum Schlitten.'),
(150,'Die erste Übergabe',
'Coco schiebt das iPad mit der Flosse an. Die Holzschiene trägt das Gerät. Remy fängt die Bewegung mit dem Rüssel auf.',
[('Holzschiene · Fahrt 1','Die Flossenspitze gibt die Richtung vor. Das iPad bleibt auf der Führung.'),('Rolle 1','Mitfahren und die Tischkante im Bild halten.'),('Kontakt Dickhaut','Remys Rüsselspitze erreicht das Gerät. Der Ansatz bleibt nahe am Gesicht.'),('Anschlag 1','Den Schlitten abbremsen. Remy holt vor seiner Antwort kurz Luft.')],
[],'Cocos Frage klingt in die Bewegung hinein. Der Blick trifft Remy, bevor er „Na klar!“ sagt.'),
(285,'Ein Thema ergibt drei Aufgaben',
'Remy nimmt „Schulgarten“ und Klasse 5 als Ausgangspunkt. Die Kamera fährt heran, bis beide Angaben auf dem iPad lesbar sind.',
[(5.60,'Remy antwortet Coco und wendet sich zum Test.'),('Tastenanschlag','Das Thema eingeben. Die Klasse bleibt im gleichen Blickfeld.'),('Test erstellen','„Test erstellen“ auslösen. Erst die Berührung, dann die Reaktion.'),('Karte dreht auf','Die erste Vorschau öffnet sich. Zwei weitere folgen leicht versetzt.'),(9.43,'Die Stimme endet. Einen Moment zum Vergleichen lassen.')],
[3,4],'Deutsch, Koordinaten und Wasserbedarf müssen als Teile desselben Tests erkennbar sein.'),
(328,'Emmi übernimmt',
'Dem Gerät zu Emmi folgen. Ein Ohr stellt sich auf, der Oberkörper dreht nach und der Marker zeigt zur Frage.',
[('Holzschiene · Fahrt 2','Den Schlitten in derselben Bewegungsrichtung weiterführen.'),('Blatt im Fahrtwind','Eine Papierkante hebt sich kurz. Der Marker bleibt an Emmis Pfote.'),(10.75,'Emmi spricht noch während der Fahrt.'),('Anschlag 2','Der Schlitten ruht. Emmis Blick wechselt vom Gerät zur Aufgabe.')],
[5],'Die Pfote hält den Stift auch beim Gegenschuss. Die Spitze darf den Rechentext nicht verdecken.'),
(455,'Reichen zwanzig Liter?',
'Emmi macht aus „6 × 4“ eine Entscheidung mit Begründung. Dieselbe Frage kommt in der Klasse und bei Wilma wieder vor.',
[(12.15,'Emmi zeigt auf die ursprüngliche Rechnung.'),('Überarbeiten','Die Überarbeitung starten. Der Bezug zu den sechs Beeten bleibt sichtbar.'),('Beet 1','Das erste Beet erscheint. Jedes Beet braucht vier Liter Wasser.'),('Beet 6','Alle sechs Beete sind da. Die Klasse soll nun über 20 Liter entscheiden.'),('Speichern','Die neue Fassung sichern und den gespeicherten Zustand kurz zeigen.')],
[6],'Die neue Frage lautet „6 Beete brauchen je 4 Liter Wasser. Reichen 20 Liter? Begründe.“ Die Lösung bleibt offen.'),
(505,'Jetzt ist die Klasse dran',
'Die Kamera löst sich von Emmi und richtet sich frontal auf GradeCrew Secure aus. Das iPad verbindet beide Perspektiven.',
[('Holzschiene · Fahrt 3','Das Gerät verlässt die Ansicht der Lehrkraft.'),('Übergang zum Glas','Ein heller Klang lenkt die Aufmerksamkeit auf die Oberfläche.'),('Spiegelung','Den Reflex über den Rand führen. Die Lesefläche bleibt frei.'),('Anschlag 3','Die Kamera beruhigen. Zuerst muss die Aufgabe im Ganzen zu lesen sein.')],
[],'Die Biene verbindet das Gartenatelier mit dem ersten Satz. Der Wechsel zur Schülersicht muss auch ohne Ton verständlich sein.'),
(667,'Zwei Farben für zwei Wortarten',
'„Die kleine Biene fliegt und sammelt süßen Nektar.“ Erst die Farbe auswählen, dann die zugehörigen Wörter markieren.',
[('Orange wählen','Orange für die Verben auswählen.'),('fliegt','„fliegt“ markieren.'),('sammelt','„sammelt“ in derselben Farbe ergänzen.'),('Blau wählen','Blau für die Adjektive auswählen.'),('kleine','„kleine“ blau markieren.'),('süßen','„süßen“ ebenfalls blau markieren.'),('Weiter','Alle vier Markierungen bis zum Wechsel erhalten.')],
[],'Der Farbwechsel darf die beiden Verben nicht löschen. Vor dem Seitenwechsel sind vier Wörter gleichzeitig markiert.'),
(794,'Zwei Pflanzen finden ihren Platz',
'Der Pflanzplan übernimmt die Farben. A und B haben je ein Ziel. Die Pflanzen wachsen dort, wo die Punkte gesetzt werden.',
[('A wählen','A auswählen. Die Sonnenblume gehört zum blauen Punkt.'),('Sonnenblume','Zwei Schritte nach rechts, drei nach oben. A liegt bei (2 | 3).'),('B wählen','Zu B wechseln. Der blaue Punkt bleibt stehen.'),('Erdbeere','Fünf Schritte nach rechts, einen nach oben. B liegt bei (5 | 1).'),(('Weiter',1),'Beide Pflanzen gemeinsam zeigen. Dann die Seite wechseln.')],
[],'Die Achsen beginnen bei null. Vor der Abgabe zeigen die Pflanzen die Eingabe, ohne deren Richtigkeit zu bewerten.'),
(877,'Eine Antwort ohne Begründung',
'Emmis Frage kehrt zurück. Die Klasse kennt die Zahl der Beete, den Bedarf je Beet und die verfügbare Wassermenge.',
[(27.00,'Die Frage mit den 20 Litern vollständig zeigen.'),(28.00,'Die Eingabe beginnt. Der Text wächst mit den Tastengeräuschen.'),(28.41,'„Nein.“ stehen lassen. Die Rechnung fehlt absichtlich.'),(29.16,'Cocos Stimme verbindet die offene Antwort mit Wilmas Auftritt.'),('Abgabe','Antwort abgeben. Erst jetzt beginnt die Auswertung.')],
[7],'Die Antwort „Nein.“ stimmt. Für den zweiten Punkt muss die Klasse noch erklären, warum das Wasser nicht reicht.'),
(939,'Wilma schaut genau hin',
'Das iPad gleitet weiter. Die Klasse hat abgegeben. Wilmas gefiederter Flügel öffnet sich, ihr Blick fällt auf die kurze Antwort.',
[('Holzschiene · Fahrt 4','Das Gerät aus der Schülersicht zu Wilma führen.'),(31.08,'Cocos Frage endet. Wilma liest einen Moment still.'),('Deckfedern','Die Deckfedern folgen der Bewegung des Flügels.'),('Anschlag 4','Die Fahrt endet. Wilmas Brille folgt der Kopfdrehung.'),(31.60,'Wilma beginnt bereits vor dem Wechsel in die Auswertung.')],
[],'Den Flügelfächer in der Nahaufnahme behalten. Wilma muss dieselbe knappe Antwort sehen, die das Kind eben abgeschickt hat.'),
(1071,'Ein Punkt von zwei',
'Wilma prüft Entscheidung und Begründung getrennt. Die Lehrkraft sieht, woher der Vorschlag kommt, und bestätigt ihn.',
[('Kriterium 1','„Nein.“ stimmt. Dafür ist ein Punkt vorgesehen.'),('Kriterium 2','Die Begründung fehlt. Der zweite Punkt bleibt offen.'),('Punktvorschlag','Sechs mal vier ergibt 24 Liter. Bei 20 Litern fehlen vier. Vorschlag für diese Aufgabe zeigen.'),('Lehrkraft bestätigt','Die Lehrkraft bestätigt den Vorschlag. Erst jetzt den Status ändern.'),('Öffnung auf die Gruppe','Nach der Bestätigung die Kamera öffnen.')],
[8],'Den Vorschlag „1 von 2“ von der Gesamtpunktzahl trennen. Wilmas Geste darf den Klick der Lehrkraft nicht vorwegnehmen.'),
(1184,'Zurück zu Martin',
'Die Kamera fährt zurück. Alle vier Figuren stehen oder sitzen wieder zusammen im Gartenatelier. Coco spricht direkt ins Publikum.',
[(37.00,'Alle vier Figuren gemeinsam ins Bild holen.'),('Signet','Das Signet erscheint zu den drei hellen Tönen.'),(37.72,'Coco gibt an Martin ab. Die übrigen Figuren schauen zu ihm.'),('Flügelschlag zur Marke','Die Biene führt den Blick zur Wortmarke.'),(39.50,'Das letzte Wort klingt aus. Das Schlussbild noch eine halbe Sekunde halten.')],
[9],'Mit „Wer möchte den Schulgartentest jetzt selbst ausprobieren?“ kann Martin direkt nach dem letzten Ton übernehmen.')]
assert len(shots)==len(cuts)-1

# Alle Koordinaten ab links oben, die Grundlinie einer Schrift ist ihr y-Wert.
buf=io.BytesIO()
c=Canvas(buf,pagesize=(W,H),pageCompression=1,lang='de-DE')
c.setTitle('GradeCrew | '+FILM+' | Regiebuch')
c.setAuthor('GradeCrew')
c.setSubject('Pitchfilm 05. Einstellungen, Figuren, Ton und Vorführprobe.')
c.setViewerPreference('DisplayDocTitle','true')
c.showOutline()
def col(v):return HexColor(v)
def box(x,y,w,h,t,r=0):
    c.setFillColor(col(t))
    if r:c.roundRect(x,H-y-h,w,h,r,fill=1,stroke=0)
    else:c.rect(x,H-y-h,w,h,fill=1,stroke=0)
def dot(x,y,r,t):
    c.setFillColor(col(t));c.circle(x,H-y,r,fill=1,stroke=0)
def rule(x1,y1,x2,y2,t=FADE,sw=.8):
    c.setStrokeColor(col(t));c.setLineWidth(sw);c.line(x1,H-y1,x2,H-y2)
def length(s,size,font):return fm.stringWidth(s,font,size)
def txt(x,y,s,size=14,font='M',color=INK,align='l',limit=None):
    if limit and length(s,size,font)>limit:size*=limit/length(s,size,font)
    width=length(s,size,font)
    x-=0 if align=='l' else width if align=='r' else width/2
    assert x>1 and x+width<W-1,(x,y,width,s)
    c.setFillColor(col(color));c.setFont(font,size);c.drawString(x,H-y,s)
def tag(x,y,s,color=OLIVE,align='l',sz=10):
    t=s.upper();space=1.25
    width=length(t,sz,'B')+(len(t)-1)*space
    if align=='r':x-=width
    a=c.beginText(x,H-y);a.setFont('B',sz);a.setFillColor(col(color))
    a.setCharSpace(space);a.textOut(t);a.setCharSpace(0);c.drawText(a)
def wrap(s,width,size,font):
    lines=[]
    for part in s.split('\n'):
        current=''
        for word in part.split():
            test=(current+' '+word).strip()
            if current and length(test,size,font)>width:lines.append(current);current=word
            else:current=test
        lines.append(current)
    return lines
def para(x,y,s,w,size=14,lead=19,font='M',color=INK,limit=20):
    while True:
        lines=wrap(s,w,size,font)
        if len(lines)<=limit:break
        size-=.2
        if size<10.5:raise ValueError((s,w,limit))
    for j,line in enumerate(lines):txt(x,y+j*lead,line,size,font,color)
    return y+lead*(len(lines)-1)
def go(page,x,y,w,h):
    c.linkRect('',f'page-{page}',(x,H-y-h,x+w,H-y),relative=0,thickness=0)
def crop(x,y,w,h,r):
    c.saveState();clip=c.beginPath();clip.roundRect(x,H-y-h,w,h,r)
    c.clipPath(clip,stroke=0,fill=0)
cache={}
def pic(path,x,y,w,h=None,r=0,px=1350,area=None):
    key=(str(path),px,area)
    if key not in cache:
        with Image.open(path) as a:
            if area:a=a.crop(area)
            elif a.format=='JPEG' and a.width>2*px:a.draft('RGB',(px,int(px*a.height/a.width)))
            a.thumbnail((px,px),Image.Resampling.LANCZOS)
            f=io.BytesIO()
            if 'A' in a.mode:a.save(f,'PNG')
            else:a.convert('RGB').save(f,'JPEG',quality=93,subsampling=0)
            f.seek(0)
            cache[key]=(ImageReader(f),a.height/a.width)
    reader,ar=cache[key]
    if h is None:h=ar*w
    if r:crop(x,y,w,h,r)
    c.drawImage(reader,x,H-y-h,w,h,mask='auto')
    if r:c.restoreState()
def logo(x,y,d):
    box(x,y,d,d,WHITE,d*.225)
    pic(BASE/'graphics/mark.png',x+d*.07,y+d*.07,d*.86,d*.86,d*.12,px=150)
def sprig(x,y,k=1,angle=0,t=SAGE,stroke=SEA):
    c.saveState();c.translate(x,H-y);c.scale(k,k);c.rotate(angle)
    c.setLineCap(1);c.setStrokeColor(col(stroke));c.setLineWidth(1.6)
    p=c.beginPath();p.moveTo(0,0);p.curveTo(-9,33,3,77,32,115);c.drawPath(p)
    for x0,y0,rotation,scale in [(0,13,28,.76),(1,29,-63,.85),(6,48,38,.96),(13,69,-57,1),(24,94,15,.78)]:
        c.saveState();c.translate(x0,y0);c.rotate(rotation);c.scale(scale,scale)
        p=c.beginPath();p.moveTo(0,0);p.curveTo(-12,10,-16,33,0,49);p.curveTo(15,35,14,9,0,0);p.close()
        c.setFillColor(col(t));c.drawPath(p,fill=1,stroke=0)
        c.setStrokeColor(col(stroke));c.setLineWidth(1.25);c.line(0,0,0,33)
        c.restoreState()
    c.restoreState()
def flower(x,y,k=1):
    c.saveState();c.translate(x,H-y);c.scale(k,k)
    for i in range(13):
        c.rotate(360/13);c.setFillColor(col(GOLD if i%2 else '#F8B84D'))
        c.ellipse(-4.3,5,4.3,23,stroke=0,fill=1)
    c.setFillColor(col('#9C542A'));c.circle(0,0,10,fill=1,stroke=0)
    c.setFillColor(col(COFFEE));c.circle(0,0,6.6,fill=1,stroke=0)
    c.restoreState()
def start(page,title,section='',dark=False):
    c.bookmarkPage(f'page-{page}');c.addOutlineEntry(f'{page:02d}   {title}',f'page-{page}',0)
    box(0,0,W,H,FOREST if dark else PAPER)
    if page==1:return
    fg=WHITE if dark else INK
    faint=SAGE if dark else OLIVE
    logo(52,24,24)
    txt(85,42,'GradeCrew',16,'B',fg)
    tag(206,41,'Regie  /  Im Schulgarten',faint)
    tag(1008,41,section,faint,'r')
    rule(52,62,1008,62,SEA if dark else FADE)
    rule(52,647,1008,647,SEA if dark else FADE)
    txt(52,674,'Szenenübersicht',11,'D',fg);go(2,47,654,112,32)
    txt(182,674,'GC-DESIGN-05   /   Fassung '+REV,11,'M',faint)
    if 5<=page<=17:
        if page>5:txt(734,674,'Zurück',11,'D',fg);go(page-1,723,654,62,33)
        if page<17:txt(810,674,'Weiter',11,'D',fg);go(page+1,797,654,62,33)
    txt(1008,675,f'{page:02d}   /   26',12,'D',fg,'r')
def done():c.showPage()
def head(t,s):
    txt(52,117,t,37,'B',INK,limit=937)
    txt(52,148,s,15.2,'M',OLIVE,limit=948)

# Bis zum finalen Rendern kommen dieselben Layoutdateien wie auf dem iPad zum Einsatz.
def study(i,x,y,w):
    h=w*9/16;crop(x,y,w,h,12)
    box(x,y,w,h,MINT)
    left=x+w*.046;top=y+h*.066;scale=w*.908/1000
    def add(n,x0=0,y0=0,ww=1000,r=0):
        pp=BASE/'graphics'/(n+'.png')
        pic(pp,left+x0*scale,top+y0*scale,ww*scale,r=r*scale,px=max(200,int(ww*1.35)))
    bases={2:'start',3:'entwurf',5:'neu',6:'satz',7:'satz',8:'plan',9:'schreiben',10:'fertig',11:'wertung'}
    add(bases[i],r=14)
    if i==3:
        for j in range(3):add(f'karte{j}',49+j*311,200,280,14)
    if i==5:
        for j in range(6):add('beet'+str(j),65+147*j,308,135,5)
        add('save',734,442,208,19)
    if i in (6,7):
        add('tinte00',53,227,202,32);add('tinte1'+str(int(i==7)),275,227,243,32)
        for j,(cx,cy,ww) in load('layout/woerter.json').items():
            add('wort'+j+str(int(i==7)),cx-ww/2,cy-28.5,ww,6)
        add('forward',760,461,180,18)
    if i==8:
        add('tinte20',53,256,234,32);add('tinte31',53,378,234,32)
        for j,(xx,yy) in enumerate([(2,3),(5,1)]):add(f'punkt{j}',501+59*xx-18.5,394-59*yy-18.5,37,18)
        add('forward',760,461,180,18)
    if i==9:add('nein5',76,379,210);add('submit',745,461,198,18)
    if i==11:
        add('pruef0',508,220,435,14);add('pruef1',508,295,435,14)
        add('vorschlag',508,368,435,14);add('confirm',725,455,218,16)
    c.restoreState()
def final_image(n):
    p=BASE/'frames'/f'GC-{n:04d}.jpg'
    if p.is_file() and p.stat().st_size>10000:
        try:
            with Image.open(p) as im:im.verify()
            return p
        except (OSError,ValueError):pass
    return None
def still(i,x,y,w,anchor=None):
    n=anchor or shots[i][0];p=final_image(n)
    if p:
        pic(p,x,y,w,w*9/16,12,px=1580)
        return 'Filmbild '+f'{n:04d}   /   '+ts((n-1)/30)+' s'
    probe={0:32,1:91,2:158,4:324,5:418,10:926,12:1160}.get(i)
    if probe:
        file=BASE/'proof'/f'TB{probe:04d}.jpg'
        if file.is_file():
            pic(file,x,y,w,w*9/16,12)
            return 'Stellprobe   /   Bild '+f'{probe:04d}'
    try:
        if i not in (0,1,4,12):
            study(i,x,y,w)
            return 'Layoutprobe   /   iPad'
    except (OSError,ValueError,KeyError):
        c.restoreState()
    p=BASE/'proof'/('TA'+{0:'0032',4:'0076'}.get(i,'0001')+'.jpg')
    if not p.is_file():p=BASE/'proof/TA0001.jpg'
    pic(p,x,y,w,w*9/16,12)
    return 'Figurenprobe   /   vor dem Dreh'

# Titel und klickbares Register
start(1,FILM,dark=True)
logo(57,48,43);txt(113,81,'GradeCrew',29,'B',WHITE)
tag(1002,75,PROJECT+'   /   Fassung '+REV,SAGE,'r',11)
rule(58,119,1002,119,'#45705F')
dot(870,323,179,'#2A614F')
sprig(945,223,.85,-12,'#72A381','#3C775C')
tag(58,207,'Regiebuch zum Pitchfilm',GOLD,sz=11)
txt(54,292,'Im',74,'B',PAPER)
txt(54,360,'Schulgarten',60,'B',PAPER,limit=364)
para(58,420,'Wie aus sechs Beeten eine Frage wird, die mehr als eine Zahl verlangt.',336,19,27,'M',SAGE)
label=still(1,438,216,564,anchor=101)
txt(1001,558,label,11,'M',SAGE,'r')
sprig(458,585,.62,44,'#72A381','#3C775C');flower(440,514,1.08)
rule(58,601,1002,601,'#45705F')
txt(58,649,'40 Sekunden',17,'D',WHITE)
txt(224,649,'1.200 Bilder',17,'D',WHITE)
txt(383,649,'30 Bilder/s',17,'D',WHITE)
txt(536,649,'3.840 × 2.160 px',17,'D',WHITE)
txt(1001,649,'Zur Szenenübersicht',15,'D',GOLD,'r');go(2,818,621,190,43)
done()

start(2,'Szenenübersicht','Schnittfolge')
head('Szenenübersicht','Die Zeilen führen direkt zur jeweiligen Szene. Die Bildnummern beginnen bei 1 und schließen das letzte Bild ein.')
tag(52,192,'Szene');tag(398,192,'Sekunden');tag(542,192,'Bilder');tag(679,192,'Seite',align='r')
rule(52,204,680,204)
for i,shot in enumerate(shots):
    y=226+31.25*i
    dot(62,y-5,8,art(i));txt(62,y-1.6,f'{i+1:02d}',8.5,'B',INK,'c')
    txt(83,y,shot[1],14,'D',limit=297)
    txt(398,y,times(i),12.8,'M',OLIVE)
    txt(542,y,span(i),12.8,'M',OLIVE);txt(678,y,f'{i+5:02d}',13.2,'B',SEA,'r')
    rule(52,y+9,680,y+9,FADE,.55)
    go(i+5,50,y-19,634,29)
box(721,174,287,446,FOREST,14)
tag(745,207,'Zum Nachschlagen',GOLD)
for j,(page,t) in enumerate([(3,'Raum und Licht'),(4,'Die vier Figuren'),(18,'Stimmen und Kiefer'),(19,'Musik und Geräusche'),(20,'Die drei Aufgaben'),(21,'Sekunden 00 bis 19'),(22,'Sekunden 20 bis 39'),(23,'Kamera und Schlitten'),(24,'Gelenke und Aussprache'),(25,'Vorführung und Notizen'),(26,'Film und Posen steuern')]):
    y=235+j*27
    txt(745,y,t,14,'D',WHITE);txt(983,y,f'{page:02d}',13,'D',SAGE,'r')
    go(page,738,y-17,252,27);rule(745,y+9,983,y+12,'#477669',.6)
para(745,543,'B steht für die Bildnummer. Der Ton kann den Bildwechsel etwas vorwegnehmen.',237,13.2,18,'M',SAGE)
txt(745,604,'Bild 1 beginnt bei 00,00 s.',12,'D',GOLD)
done()

start(3,'Raum und Licht','Die Bühne')
head('Ein Tisch verbindet die Perspektiven','Die Biene führt in den Schulgarten. Auf dem iPad verfolgen wir eine Aufgabe vom ersten Entwurf bis zur Bewertung.')
lab=still(2,52,182,529,anchor=158)
txt(52,501,lab,11.5,'D',OLIVE)
for j,(name,body) in enumerate([
    ('Fensterlicht','Das Hauptlicht fällt von links oben ein. Ein kühler Reflex zeichnet die Konturen von Flossen, Ohren und Federn nach. Die Augen behalten ihren Glanz.'),
    ('Räumliche Tiefe','Blätter am Bildrand ziehen schneller vorbei als die Fenster und der Garten. Vor jedem längeren Text die Kamerafahrt abbremsen.'),
    ('Gewicht und Kontakt','Das iPad liegt auf dem Holzschlitten. Beim Anschieben bleiben Tischkante, Auflage und Schatten im selben Raum. Die Figur gibt nur die Richtung vor.')]):
    y=188+j*112
    txt(617,y+13,name,19,'B')
    para(617,y+39,body,383,14,18.3,'M',OLIVE,4)
box(52,530,956,91,MINT,13)
for j,(sec,title,material) in enumerate([('04,35','Coco zu Remy','Holzrollen'),('10,10','Remy zu Emmi','Papier und Marker'),('16,00','Emmi zur Klasse','Glaskante'),('30,15','Klasse zu Wilma','Federkleid')]):
    x=74+233*j
    if j:rule(x-15,548,x-15,605,FADE)
    tag(x,553,sec+' s',SEA,sz=9)
    txt(x,579,title,16,'B');txt(x,601,material,13,'M',OLIVE)
done()

start(4,'Die vier Figuren','Körper und Mimik')
head('Vier Figuren, vier Bewegungen','Beim Blickwechsel führen die Augen. Der Kopf folgt, dann setzt sich das Werkzeug der jeweiligen Figur in Bewegung.')
portrait_source=final_image(91)
portrait_caption='Porträts aus Bild 0091.' if portrait_source else 'Porträts aus der Figurenprobe.'
if portrait_source is None:portrait_source=BASE/'proof/TB0091.jpg'
if portrait_source.is_file():
    with Image.open(portrait_source) as p:ratio=p.width/960
    portraits=[tuple(round(t*ratio) for t in area) for area in [(54,137,233,316),(255,161,475,381),(502,140,685,323),(706,142,898,334)]]
else:
    portrait_source=BASE/'proof/TA0001.jpg'
    portraits=[(51,131,238,318),(245,138,482,375),(489,128,672,311),(680,119,886,325)]
for i,(nm,job,direction,focus) in enumerate([
 ('Coco','Moderation','Die Schulter zuerst anheben. Die Flossenspitze führt das iPad weiter. Beim Zwinkern bleiben die Zehen beider Füße auf dem Boden.','Arm.R, Kiefer und Lid.R'),
 ('Remy','Test erstellen','Das Tippen kurz unterbrechen. Rüssel, Bogen und Spitze nacheinander drehen. Die Ohren folgen der Kopfbewegung mit etwas Abstand.','Rüssel bis Rüsselspitze'),
 ('Emmi','Überarbeiten','Ein Ohr anheben. Die Pfote führt den Marker zur alten Frage und zieht ihn vor dem Lesen wieder aus der Schrift heraus.','Ohr.L, Hand.L und Stift'),
 ('Wilma','Bewerten','Über den Brillenrand lesen. Den Flügel leicht auffächern. Die Federn erst nach dem Blick auf die beiden Kriterien wieder schließen.','Schwinge.L und Brille')]):
    x=52+i*244
    pic(portrait_source,x,181,125,125,62.5,px=300,area=portraits[i])
    txt(x,340,nm,23,'B');txt(x,361,job,13.3,'D',SEA)
    rule(x,380,x+215,380)
    para(x,405,direction,209,14,19,'M',INK,7)
    tag(x,546,'Bewegung prüfen',OLIVE,sz=9)
    txt(x,570,focus,13.4,'D',SEA,limit=216)
    data=models[nm]
    txt(x,600,f"{len(data['part'])} Teile   /   {len(data['p'])} Gelenke",12.5,'M',OLIVE)
txt(52,632,portrait_caption+' Die Zahl der Gelenke umfasst auch die Steuerung für die ganze Figur.',10.7,'M',OLIVE)
done()

# Lokale Gelenkwinkel ohne Ausführung eines Blender-Skripts auslesen.
def pose_notes():
    if not (BASE/'src/spiel.py').is_file():return {}
    marks={}
    try: tree=ast.parse(read('src/spiel.py'))
    except SyntaxError:return marks
    for node in ast.walk(tree):
        if not (isinstance(node,ast.Call) and isinstance(node.func,ast.Name) and node.func.id=='chain'):continue
        try:
            actor=node.args[0].id;joint=ast.literal_eval(node.args[1])
            for f,x,y,z in ast.literal_eval(node.args[2]):marks[actor,joint,f]=(x,y,z)
        except (ValueError,TypeError,AttributeError):continue
    return marks
poses=pose_notes()
local=[('C','Arm.L',14),('R','Kopf',79),('C','Arm.R',145),('R','Kopf',252),('E','Arm.L',333),('E','Hand.L',378),('E','Brust',503),None,None,None,('W','Arm.L',930),('W','Kopf',1016),('C','Arm.L',1170)]
def technical(i):
    if i==7:return 'Satzmitte bei y = 380 von 536 Punkten.'
    if i==8:return 'Rasterabstand 59 Punkte. Ursprung (501 | 394).'
    if i==9:return 'Antwortfeld 889 × 74 Punkte bei (54 | 369).'
    spec=local[i]
    if spec not in poses:return ''
    p,joint,f=spec
    name=names['CREW'.index(p)]
    values='   /   '.join(str(v).replace('.',',')+'°' for v in poses[spec])
    return f'B {f:04d}    {name} · {joint}    XYZ    {values}'
actual=0
for i,(frame,title,desc,cues,dialog,test) in enumerate(shots):
    n=i+5
    start(n,title,role(i)+'    /    Szene '+f'{i+1:02d}')
    txt(52,117,title,34,'B',limit=716)
    txt(1008,98,times(i),17,'D',SEA,'r')
    txt(1008,119,'Bilder '+span(i),12.8,'M',OLIVE,'r')
    left,right=52,1008
    for j in range(len(shots)):
        x=left+(right-left)*(cuts[j]-1)/1200
        w=(right-left)*(cuts[j+1]-cuts[j])/1200
        box(x,139,w-1.6,6,RUST if j==i else FADE)
        go(5+j,x,130,w,22)
    caption=still(i,52,170,543)
    actual+=int(caption.startswith('Filmbild'))
    txt(52,496,caption,11.3,'D',OLIVE)
    tag(632,181,'Zeit in Sekunden und Bildnummer',SEA,sz=10)
    y=212
    gap=min(71,273/(len(cues)-.4))
    rule(688,y-7,688,y-7+(len(cues)-1)*gap,FADE,1.3)
    for j,(event,line) in enumerate(cues):
        yy=y+j*gap
        t=when(event)
        txt(632,yy,ts(t),13.1,'D',SEA)
        txt(632,yy+13,'B '+f'{math.floor(t*30+.00001)+1:04d}',9.2,'M',OLIVE)
        dot(688,yy-5,4.7,SEA)
        para(705,yy,line,300,13.7 if len(cues)<=5 else 13.3,17.4,'M',INK,2 if len(cues)>5 else 3)
    para(52,525,desc,540,15.2,20.5,'M',INK,3)
    tag(632,512,'Anschluss',RUST,sz=9)
    para(632,537,test,374,13.8,18,'M',INK,4)
    if technical(i):txt(632,621,technical(i),11.5,'D',SEA,limit=367)
    if dialog:
        for j,k in enumerate(dialog):
            speaker,a,b,line=srt[k-1]
            y=605+22*j if len(dialog)>1 else 614
            txt(52,y,speaker,13.5,'B',SEA)
            txt(112,y,'„'+line+'“',15.7,'D',INK,limit=477)
    else:
        quiet={2:'Cocos Frage klingt aus. Remy antwortet nach dem Halt.',6:'Glas und Schiene begleiten den Wechsel.',7:'Antippen und Farbstrich klingen unterschiedlich.',8:'Erst der Punkt, dann Stiel und Blüte.',10:'Die Federn rascheln vor Wilmas erstem Wort.'}
        txt(52,614,'Ton',13.5,'B',SEA)
        txt(93,614,quiet[i],14.1,'D',INK,limit=495)
    done()

start(18,'Stimmen und Kiefer','Dialog')
head('Neun Einsätze, vier Stimmen','Die Zeitfenster stammen aus den Untertiteln. Bei 14,92 s endet Emmis Satz. Bis 29,16 s bleibt Raum für die Aufgaben.')
for x,l in [(52,'Stimme'),(181,'Eintritt'),(266,'Ende'),(360,'Wortlaut')]:tag(x,185,l)
rule(52,196,1008,196)
for i,(speaker,a,b,line) in enumerate(srt):
    y=218+i*26.7
    txt(52,y,speaker,13.7,'B',SEA)
    txt(181,y,a+' s',13,'M',OLIVE);txt(266,y,b+' s',13,'M',OLIVE)
    txt(360,y,'„'+line+'“',14.3,'M');rule(52,y+7,1008,y+7,FADE,.55)
def track(x,y,w,data,height,t):
    p=c.beginPath();p.moveTo(x,H-y)
    for j,v in enumerate(data):
        p.lineTo(x+w*j/(len(data)-1),H-y+v*height)
    p.lineTo(x+w,H-y);p.close()
    c.setFillColor(col(t));c.drawPath(p,fill=1,stroke=0)
box(52,463,956,163,MINT,13)
tag(73,487,'Kieferöffnung je Bild',SEA,sz=9)
for k in range(9):
    x=237+93*k;txt(x,488,str(k*5)+' s',10,'D',OLIVE,'c');rule(x,496,x,591,FADE,.55)
for i,nm in enumerate(names):
    yy=518+24*i
    txt(73,yy,nm,12.5,'D')
    rule(237,yy,981,yy,'#B3CAB7',.5)
    track(237,yy,744,mouth[nm.lower()],20,[SEA,BLUE,RUST,COFFEE][i])
txt(73,613,'Die Kiefer folgen der Sprachaufnahme. Bei B und M schließt sich der Mund zusätzlich an ausgewählten Bildern.',12,'M',OLIVE)
done()

start(19,'Musik und Geräusche','Tonregie')
head('Sonnenlauf','15 Takte in D-Dur bei 90 Schlägen pro Minute. Zwei Gitarren und ein Bass tragen den Film durch die Sprechpausen.')
box(52,176,956,178,FOREST,12)
tag(73,202,'Tonspuren',SAGE,sz=9)
for i in range(9):
    x=231+94*i
    txt(x,203,str(5*i)+' s',10,'D',SAGE,'c');rule(x,213,x,331,'#40665C',.6)
for i,(title,trackfile,color) in enumerate([('Sprache','voices/dialog.wav',GOLD),('Musik','sound/musik.wav',SAGE),('Geräusche','sound/geraeusche.wav',PEACH)]):
    yy=231+41*i
    txt(73,yy+4,title,13,'D',WHITE)
    with wave.open(str(BASE/trackfile),'rb') as wav:
        size=wav.getnframes()//376
        assert wav.getsampwidth()==2
        peaks=[max(array.array('h',wav.readframes(size))) for _ in range(376)]
        mx=max(peaks)
        for j,v in enumerate(peaks):
            a=max(.4,16*abs(v)/mx)
            rule(231+2*j,yy-a,231+2*j,yy+a,color,1.35)
txt(53,374,'Die Spuren sind einzeln auf ihren Spitzenwert skaliert. Das Diagramm zeigt, wann sie einsetzen.',11.5,'M',OLIVE)
for j,(time,title,body) in enumerate([
    ('00,00 – 10,10 s','Der erste Anschlag','Die akustische Gitarre spielt vor, der Bass antwortet. Remys Schreibmaschine hält kurz inne. Nach dem Klick öffnen sich drei Karten nacheinander.'),
    ('10,10 – 30,15 s','Platz zum Lesen','Ein Blatt streift die Schiene. Kurz darauf klingt Glas. Beim Markieren wechseln Tipp und Strich. Nach der kleinen Pause setzt die Musik mit der Blüte wieder ein.'),
    ('30,15 – 40,00 s','Das letzte Wort','Federn rascheln. Die Schriftgeräusche gliedern die Prüfung. Erst der Klick der Lehrkraft bestätigt den Vorschlag. Drei helle Töne begleiten das Logo.')]):
    x=52+326*j
    tag(x,414,time,SEA,sz=9.6);txt(x,444,title,19,'B');para(x,470,body,292,13.8,18,'M',INK,6)
pcm=checks['pcm']
rule(52,584,1008,584)
for j,(val,lbl) in enumerate([('48 kHz','Stereo, PCM 16 Bit'),(str(checks['layers']),'Geräuschschichten'),(dec(pcm['lufs'])+' LUFS','Integrierte Lautheit'),(dec(pcm['true_peak_dbtp'])+' dBTP','Spitzenpegel des Mixes')]):
    x=52+242*j
    txt(x,609,val,16.3,'B',SEA);txt(x,629,lbl,11.8,'M',OLIVE)
done()

start(20,'Die drei Aufgaben','Vorführprobe')
head('Die drei Aufgaben','In der Mitmachrunde lassen sich Eingaben ändern. Erst nach der Abgabe erscheint die Auswertung.')
for i,(name,no,s) in enumerate([
 ('Wortarten',7,'Zuerst Orange wählen und „fliegt“ sowie „sammelt“ antippen. Dann mit Blau „kleine“ und „süßen“ markieren. Ein zweiter Tipp in derselben Farbe entfernt die Markierung.'),
 ('Pflanzplan',8,'Die Sonnenblume A bei (2 | 3) setzen, die Erdbeere B bei (5 | 1). Die erste Zahl bestimmt die waagrechte Position, die zweite die Höhe. Beide Punkte lassen sich versetzen.'),
 ('Wasserbedarf',9,'„Nein“ auswählen. Die kurze Antwort aus dem Film genügt für einen Punkt. Danach eine vollständige Begründung ausprobieren. Die Lehrkraft kann die Wertung anpassen.')]):
    x=52+i*327
    txt(x,197,str(i+1).zfill(2),13,'B',SEA)
    txt(x+32,198,name,18,'B')
    study(no,x,214,296)
    para(x,407,s,290,13.5,17.4,'M',INK,7)
    go(5+no,x,178,297,208)
box(52,540,956,86,MINT,12)
tag(72,566,'Beispiel für zwei Punkte',SEA,sz=9.8)
txt(72,595,'„Nein. Sechs Beete brauchen zusammen 6 × 4 = 24 Liter. Mit 20 Litern fehlen uns vier Liter.“',16.5,'D',limit=878)
txt(52,640,'Die lokale Demo nutzt feste Regeln. Die Lehrkraft prüft besonders die freie Begründung und entscheidet über die Punkte.',11,'M',OLIVE)
done()

# Ein Zeitmuster pro Sekunde. Alle Angaben verwenden erste Bildnummer 1.
beats=[
 (18,'Coco begrüßt'),(40,'Die Flosse sinkt'),(75,'Remy tippt'),(103,'Die Namen bleiben'),(143,'Erster Schub'),
 (165,'Remy übernimmt'),(204,'Thema eingeben'),(234,'Klasse wählen'),(257,'Test erstellen'),(289,'Drei Vorschauen'),
 (324,'Emmi greift ein'),(356,'6 × 4'),(381,'Überarbeiten'),(406,'Die Beete wachsen'),(441,'Die neue Frage'),
 (473,'Gespeichert'),(505,'Richtung Klasse'),(540,'Orange wählen'),(566,'„fliegt“'),(589,'„sammelt“'),
 (624,'„kleine“'),(651,'„süßen“'),(669,'Vier Markierungen'),(712,'Pflanze A wählen'),(740,'Punkt A setzen'),
 (779,'Punkt B setzen'),(797,'Beide Pflanzen'),(827,'Die Wasserfrage'),(863,'„Nein.“'),(898,'Abgegeben'),
 (923,'Fahrt zu Wilma'),(946,'Der Flügel öffnet'),(987,'Antwort stimmt'),(1016,'Begründung fehlt'),(1048,'Ein Punkt'),
 (1072,'Vorschlag prüfen'),(1100,'Bestätigt'),(1131,'Die Crew ist zurück'),(1158,'Coco übergibt'),(1196,'Schlussbild')]
for half in range(2):
    ix=21+half
    title=['Vom Gruß zum ersten Farbwechsel','Vom zweiten Farbton zum Schluss'][half]
    start(ix,title,'Sekundenfolge    /    '+str(half+1)+' von 2')
    txt(52,111,title,31,'B')
    allfinal=all(final_image(f) for f,a in beats[half*20:half*20+20])
    small='Pro Sekunde ein Filmbild. Die Bildnummer führt zur Szene.' if allfinal else 'Die farbigen Felder bezeichnen geplante Bildmomente. Die Bildnummer führt zur Szene.'
    txt(52,137,small,13.2,'M',OLIVE)
    for k,(f,label) in enumerate(beats[half*20:half*20+20]):
        x=52+(k%5)*194;y=159+(k//5)*122
        sec=k+20*half
        assert sec*30<f<=sec*30+30
        scene=next(i for i in range(len(shots)) if cuts[i]<=f<cuts[i+1])
        p=final_image(f)
        if p:
            pic(p,x,y,168,94.5,5,px=420)
        else:
            box(x,y,168,94.5,[VAN,'#FBE6D7',MINT,'#F6E7C7'][min(3,sum(scene>=v for v in [2,6,10]))],6)
            tag(x+12,y+22,role(scene),OLIVE,sz=8.1)
            txt(x+11,y+68,str(sec).zfill(2)+' s',32,'D',SEA)
        txt(x,y+111,f'{f:04d}',11.2,'B',SEA)
        txt(x+37,y+111,label,11.4,'D',INK,limit=135)
        go(5+scene,x,y,168,117)
    done()

def find_loop(pattern):
    out=[]
    for node in ast.walk(ast.parse(read('src/kulisse.py'))):
        if not isinstance(node,ast.For) or not isinstance(node.target,ast.Tuple):continue
        if [x.id for x in node.target.elts if isinstance(x,ast.Name)]!=pattern.split():continue
        try:out+=ast.literal_eval(node.iter)
        except (ValueError,SyntaxError):pass
    return {f:g for f,*g in out}
cams=find_loop('f x y z')
docks=find_loop('f x h tg')
tablets=find_loop('f x y z rx ry rz a')
for f,(x,y,z,rx,ry,rz,a) in tablets.items():docks[f]=(x,a,ry)
start(23,'Kamera und Schlitten','Animation    /    Kamera')
head('Kamera und Schlitten','Die Szenenblätter nennen lokale Gelenkwinkel in der Reihenfolge X, Y, Z. Die Tabelle zeigt Kamera und iPad im Bühnenraum.')
tag(52,188,'Einstellung')
tag(327,188,'Bilder')
tag(552,188,'Kamera Z',align='r')
tag(757,188,'iPad X',align='r')
tag(997,188,'iPad um Y',align='r')
rule(52,201,1008,201)
def trajectory(seq,key,axis,suffix=''):
    q=[(f,a) for f,a in sorted(seq.items()) if cuts[key]<=f<cuts[key+1]]
    if not q:return 'außer Bild'
    return '  /  '.join(dec(a[axis])+suffix for f,a in [q[0],q[-1]])
for i,row in enumerate(shots):
    y=224+i*26
    if i in (2,4,6,10):box(52,y-16,956,23,MINT)
    txt(60,y,row[1],13.3,'D',limit=255)
    txt(327,y,span(i),12.8,'M',OLIVE)
    txt(552,y,trajectory(cams,i,2),13.1,'D',SEA,'r')
    txt(757,y,trajectory(docks,i,0),13.1,'M',INK,'r')
    txt(997,y,trajectory(docks,i,2,'°'),13.1,'M',INK,'r')
    go(i+5,52,y-17,956,23)
rule(52,554,1008,554)
para(52,579,'Jeweils erster und letzter gesetzter Wert. Z beschreibt den Abstand der Kamera zur Nullebene. X verschiebt das Gerät seitlich. Grün markiert die Übergaben. Die iPad-Oberfläche hat 1.000 × 536 Punkte. Ihr Ursprung liegt links oben.',931,13.4,18,'M',OLIVE,3)
done()

start(24,'Gelenke und Aussprache','Animation    /    Figuren')
head('Gelenke und Aussprache','Im Figurenatelier die Grundpose herstellen, die automatische Bewegung ausschalten und den gewünschten Filmsatz auswählen.')
for i,(nm,control,focus) in enumerate([
    ('Coco','Winken','Linke Flosse und Kopf zusammen anheben. Die rechte Flosse bleibt als Gegengewicht nah am Körper.'),
    ('Remy','Rüssel heben','Den Bogen und die Spitze getrennt betrachten. In der Rundumansicht prüfen, wie sich beide Ohren mitbewegen.'),
    ('Emmi','Stift heben','Die vordere Pfote dreht sich mit dem Marker. Beim Absetzen darf die Spitze nicht hinter dem Blatt verschwinden.'),
    ('Wilma','Prüfen','Den Kopf neigen und nach unten sehen. Die Deckfedern bleiben auch beim Öffnen der Schwinge sichtbar.')]):
    x=52+(i%2)*484;y=177+(i//2)*119
    pic(portrait_source,x,y,87,87,43.5,px=215,area=portraits[i])
    txt(x+107,y+21,nm+'   /   '+control,16,'B')
    para(x+107,y+43,focus,333,13,16.5,'M',OLIVE,4)
box(52,426,956,197,MINT,12)
tag(73,454,'Gezielter Mundschluss bei B und M',SEA,sz=9.6)
closure_node=next(t for t in ast.parse(read('voices/jaw.py')).body if isinstance(t,ast.Assign) and isinstance(t.targets[0],ast.Name) and t.targets[0].id=='closure')
closures=ast.literal_eval(closure_node.value)
grouped={n:[] for n in names}
for j,items in closures.items():
    for a,b,w in items:grouped[srt[j-1][0]].append((int(a)+1,int(b)+1,w))
for i,nm in enumerate(names):
    x=73+i*232
    txt(x,481,nm,14.4,'B')
    for j,(a,b,word) in enumerate(grouped[nm]):
        yy=504+j*18
        txt(x,yy,f'{a:04d}–{b:04d}',12,'D',SEA)
        txt(x+84,yy,'„'+word+'“',12.1,'M')
txt(73,602,'Die Sprechkurven folgen dem Klang. An diesen Bildern schließen Kiefer oder Schnabel gezielt. Der Rest des Gesichts bleibt beweglich.',12,'M',OLIVE,limit=913)
done()

start(25,'Vorführung und Notizen','Probenprotokoll',dark=True)
txt(52,119,'Vor der Präsentation',38,'B',WHITE)
txt(52,151,'Zuerst stumm ansehen, anschließend mit Ton und zum Schluss vom letzten Platz im Raum.',15.2,'M',SAGE)
for j,(a,b) in enumerate([
    ('Bild und Kontakt','Sind Cocos Zehen am Boden? Bleibt Wilmas Flügel auch beim Griff zum Gerät gefiedert? Liegt das iPad durchgehend auf der Führung?'),
    ('Verständlichkeit','Sind vier markierte Wörter und zwei unterschiedliche Punkte zu erkennen? Lässt sich erklären, warum „Nein.“ nur einen Punkt erhält?'),
    ('Ton und Übergabe','Die Anfangssilben von Emmi und Wilma prüfen. Nach Cocos letztem Satz eine halbe Sekunde warten. Dann übernimmt Martin.')]):
    y=208+j*120
    txt(53,y,f'0{j+1}',14,'B',GOLD)
    txt(98,y,a,19,'D',WHITE);para(98,y+29,b,369,14.4,19.5,'M',SAGE,4)
box(505,185,503,420,VAN,16)
tag(531,220,'Änderung im Studio festhalten',RUST,sz=10)
for j,a in enumerate([
    '„Notizen“ wählen. Im Bild auf die Stelle klicken, die sich ändern soll. Der Film pausiert dort.',
    'Den Wunsch konkret beschreiben und mit „Notiz sichern“ speichern.',
    '„Für ChatGPT kopieren“ wählen und den Text in den Chat einfügen. Die Notiz bleibt bis dahin im Browser.']):
    y=260+j*73
    dot(543,y-5,10,INK);txt(543,y-1.6,str(j+1),10,'B',WHITE,'c')
    para(567,y,a,402,14.4,19,'M',INK,3)
rule(532,473,981,473,'#CFBE90')
tag(532,503,'Beispiel für Bild 0667',RUST,sz=9)
para(532,532,'„Bitte die vier markierten Wörter vor dem Seitenwechsel etwas länger stehen lassen. Vom hinteren Platz aus konnte ich das zweite Adjektiv noch nicht lesen.“',412,15,20,'I',INK,4)
txt(52,587,'Zurück ins Regiebuch',15,'D',GOLD);go(2,50,562,195,34)
txt(782,674,'Film und Posen steuern',11,'D',GOLD,'r');go(26,604,654,187,33)
done()

start(26,'Film und Posen steuern','Werkzeuge')
head('Aus Zuschauen wird Mitmachen','Die MP4 ist der 40-Sekunden-Film für die Folie. Die beiden HTML-Dateien öffnen sich separat im Browser.')
box(52,179,463,387,MINT,17)
box(534,179,474,387,VAN,17)
tag(76,213,'Mitmachstudio',SEA,sz=11)
tag(558,213,'Figurenatelier',RUST,sz=11)
txt(76,250,'Das Publikum übernimmt',23,'B',INK)
txt(558,250,'Eine Geste inszenieren',23,'B',INK)
for xx,colour,notes in [(76,SEA,[
'„Mitmachfilm starten“ spielt die Einführung. Beim ersten Halt eine Farbe wählen und die passenden Wörter antippen. Dann „Im Film weiter“ wählen.',
'Als Nächstes A und B auf den Plan setzen. Im dritten Halt über die 20 Liter entscheiden, die Begründung eintragen und abgeben.',
'Beim vierten Halt Wilmas Vorschlag in halben Punkten anpassen und bestätigen. Der Film erzählt danach wieder die Beispielgeschichte.']),
 (558,RUST,[
'Eine Figur wählen und die Ansicht mit „Drehen“ ausrichten. Einen Satz abspielen und mit „Moment als Pose übernehmen“ anhalten.',
'Unter „Gelenke“ den Flügel bewegen. Für eine einzelne Feder „Einzelteile“ wählen. Eine Änderung gelingt leichter in der Seitenansicht.',
'„Pose teilen“ und „JSON sichern“ wählen. Für die nächste Schnittfassung die Datei mit dem gewünschten Filmbild in den Chat geben.'])]:
    for j,item in enumerate(notes):
        yy=294+j*87
        dot(xx+10,yy-5,10,colour);txt(xx+10,yy-1.6,str(j+1),10,'B',WHITE,'c')
        para(xx+33,yy,item,368,14.4,19,'M',INK,4)
box(52,581,956,48,FOREST,12)
txt(72,610,'Tipp für die Folien',14,'D',GOLD)
txt(230,610,'„PNG · 4K“ exportiert die gewählte Figur mit transparentem Hintergrund. Die Filmdatei bleibt unverändert.',13.2,'M',WHITE,limit=754)
txt(838,674,'Notizen',11,'D',SEA,'r');go(25,774,654,78,33)
done()

c.save()
pdf=buf.getvalue()
assert pdf.startswith(b'%PDF') and len(pdf)>100000
if '--check' in sys.argv:
    import pypdfium2 as pdfium
    doc=pdfium.PdfDocument(pdf)
    assert len(doc)==26
    for page in doc:
        assert 'GradeCrew' in page.get_textpage().get_text_range()
        assert page.render(scale=.25).width==265
    doc.close()
    print('26 Seiten in PDFium geöffnet und gerendert.')
tmp=HERE/'.GradeCrew-Regie.tmp' 
tmp.write_bytes(pdf);os.replace(tmp,DEST)
nframes=sum(1 for n,_ in beats if final_image(n))
print(f'{DEST.name}   /   26 Seiten   /   {actual} von 13 Szenen mit Filmbild   /   {nframes} von 40 Sekundenbildern   /   {len(pdf)} Bytes')
