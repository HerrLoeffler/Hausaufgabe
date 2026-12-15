from spielplan import *
from reportlab.lib.utils import simpleSplit
W=1120;H=792
ROOTFILE=out/'GradeCrew-Regiebuch.pdf'
c=canvas.Canvas(str(ROOTFILE),pagesize=(W,H),pageCompression=1)
c.setTitle('Ich übernehme.  /  GradeCrew  /  Regiebuch V3.1');c.setAuthor('GradeCrew');c.setSubject('Pitchfilm 40 Sekunden · Regie, Bildgestaltung, Animation und Ton')
db=json.loads((work/'Regie.json').read_text());secs=db['seconds'];fs=db['frames'];ton=db['dialogue'];fx=db['fx']
warm='#FFB64E';mint='#8EE1CD';peri='#B4C3FF';amber='#FFDEA1';paper='#FAFBFF';purple='#4834C2';deep='#111E3A';steel='#425476';rule='#D6DFED';PAGE=0;toc=[];err=[]
def R(x,y,w,h,cl,r=0):
    c.setFillColor(co(cl));c.roundRect(x,H-y-h,w,h,r,fill=1,stroke=0)
def L(x,y,x1,y1,col=rule,w=.8):
    c.setStrokeColor(co(col));c.setLineWidth(w);c.line(x,H-y,x1,H-y1)
def T(x,y,t,z=16,ft='A',col=INK,mw=None,a=0):
    t=str(t);wi=pm.stringWidth(t,ft,z)
    if mw and wi>mw:
        z*=mw/wi;wi=mw
        if z<9:err.append((PAGE,'font',t,z))
    if x-a*wi<-.1 or x+(1-a)*wi>W+.1 or y>H:err.append((PAGE,'outside',t))
    c.setFillColor(co(col));c.setFont(ft,z);c.drawString(x-a*wi,H-y,t)
def P(x,y,w,v,z=16.5,lead=1.33,col=INK,ft='A',maxy=742):
    lines=simpleSplit(v,ft,z,w)
    if lines and y+(len(lines)-1)*z*lead>maxy:
        if z>12.2:return P(x,y,w,v,z-.3,lead,col,ft,maxy)
        err.append((PAGE,'overflow',maxy,y+(len(lines)-1)*z*lead,v[:24]))
    for t in lines:T(x,y,t,z,ft,col);y+=z*lead
    return y
def mono(x,y,v,col=purple,z=13,mw=None,a=0):T(x,y,v,z,'M',col,mw,a)
def label(x,y,t,col=purple):T(x,y,t.upper(),12,'B',col)
def board(sec,x,y,w):
    c.drawImage(str(work/('%02d.jpg'%sec)),x,H-y-w*9/16,w,w*9/16)
def mascot(n,x,y,w):
    im0,ratio=im(n)
    if n=='mark':c.drawImage(im0,x,H-y-w/ratio,w,w/ratio,mask='auto');return
    width,height,left,top,right,b,_,_=geometry(n)
    visible_h=(b-top)*w/width
    base=y+w/ratio*.5+visible_h*.5
    x0,y0,k,_,_=projected(n,x+w/2,base,visible_h)
    mask,l,t,sw,sh=shadows(n)
    c.drawImage(mask,x0+l*k,H-y0-(t+sh)*k,sw*k,sh*k,mask='auto')
    c.drawImage(im0,x0,H-y0-height*k,width*k,height*k,mask='auto')
def goto(target,x,y,w,h):
    c.linkRect('',target,(x,H-y-h,x+w,H-y),relative=0,thickness=0)
def new(name,key,group='BILDREGIE',dark=False,lvl=0,mark=True):
    global PAGE
    if PAGE:c.showPage()
    PAGE+=1
    toc.append((PAGE,key,name));c.bookmarkPage(key)
    if mark:c.addOutlineEntry(name,key,level=lvl,closed=True)
    R(0,0,W,H,deep if dark else paper)
    if key=='front':return
    cl=WH if dark else INK;sub=peri if dark else steel
    T(45,34,'GradeCrew',16,'H',cl);mono(169,33,'/    REGIEBUCH     V3.1',sub,11.5)
    mono(1075,33,group,sub,12,a=1)
    L(45,51,1075,51,'#33466B' if dark else rule)
    L(45,747,1075,747,'#33466B' if dark else rule)
    mono(45,772,'INHALT    /    GC-DESIGN-05',sub,11.5);goto('inhalt',42,751,220,36)
    mono(565,772,'3840 × 2160     /     30 fps     /     40 s',sub,11,a=.5)
    mono(1075,772,'%03d'%PAGE,cl,13,a=1)
def head(name,tag=''):
    T(45,108,name,42,'B',INK,805)
    if tag:mono(1075,103,tag,purple,13,215,1)
def note(x,y,w,h,title,text,body=16.5):
    L(x,y,x+w,y);label(x,y+24,title);P(x,y+51,w,text,body,maxy=y+h-7)
def notegrid(items,h=190,y0=154):
    for j,(t,v) in enumerate(items):note(45+(j%2)*532,y0+j//2*h,498,h,t,v)
def chap(name,key,group='GRUNDLAGEN'):
    new(name,key,group);head(name)
def fmt(x,n=1):return ('%.*f'%(n,x)).replace('.',',')
def framecol(f):return 'F%04d'%f
def rango(a,b):return F(a)+'–'+F(b)
def bb(col,var):return '   '.join(fmt(v,col) for v in var)
def bottom(sec):
    mono(1075,772,'',steel)
def can(x,y,w,t,title):
    T(x,y,title,13,'B',purple);P(x,y+22,w,t,15)
# Opening
new('Ich übernehme.','front',dark=True)
R(0,0,W,H,deep)
for j in range(7):
    c.setStrokeColor(co('#223962'));c.setLineWidth(1.2);c.circle(921,296,252+31*j,stroke=1,fill=0)
R(49,44,59,59,WH,12);mascot('mark',53,48,51)
T(125,84,'GradeCrew',27,'H',WH)
mono(1063,76,'GC-DESIGN-05    /    REGIE V3.1',peri,14,a=1)
mono(51,216,'PITCHFILM     /     REGIEBUCH',mint,17)
T(47,329,'Ich',102,'B',WH)
T(44,431,'übernehme.',101,'B',WH,624)
P(53,514,556,'Vom ersten Blick ins Publikum bis zur letzten Geste auf der Bühne.',25,1.31,peri,'A')
mascot('coco',640,183,438)
L(51,662,1065,662,'#455982')
for j,(v,t) in enumerate([('40 s','Laufzeit'),('8','Szenen'),('1.200','Einzelbilder'),('4K UHD','Bildformat')]):
    x=54+j*260;T(x,715,v,30,'B',WH);T(x,744,t,15,'A',peri)
goto('inhalt',0,0,W,H)
new('Weg durch das Buch','inhalt','LESEWEG')
head('Weg durch das Buch','Klickbare Kapitel')
P(45,152,980,'Die acht Szenen folgen dem Auftritt auf der Bühne. Für jedes Zeitfenster gibt es eine Bildtafel, eine Spielanweisung und dreißig einzelne Kamera- und Lichtwerte.',19)
for j,s in enumerate(scenes):
    x=45+j%4*263;y=211+(j//4)*184;sec=[1,6,10,17,25,29,35,38][j]
    board(sec,x,y,239);T(x,y+156,'%02d   '%(j+1)+s['title'],14.2,'B',INK,239);goto('s%d'%(j+1),x,y,242,171)
for i,(name,key) in enumerate([('Dramaturgie und Live-Auftritt','intro'),('Bühne, Materialien und Licht','raum'),('Vier Figuren und ihr Spiel','ch0'),('Dialog und Aussprache','stim'),('Geräusche und Pausen','ger'),('Bildlisten F0001 bis F1200','apx'),('Produktabgleich und Abnahme','qa'),('Klickwege und Produktionsdaten','daten'),('Bodenkontakt, Gelenke und Abnahme','boden'),('Musik und Sprachfenster','musik')]):
    x=45+(i%2)*528;y=593+(i//2)*32
    L(x,y-20,x+493,y-20);T(x,y,name,15.2,'B',purple);mono(x+483,y,'>',purple,15,a=1);goto(key,x,y-22,492,31)
chap('Die Übergabe ist der erste Schnitt.','intro')
P(45,163,1006,'„Wie das geht, zeigt euch jemand aus meinem Team.“',30,1.25,INK,'I')
P(46,207,996,'Martin steht vom Publikum aus links. Auf „Team“ gibt er den Blick zur Leinwand frei und startet den Clip. Das Bild ist von Anfang an sichtbar. Die ersten neun Bilder gehören der Blickantwort.',18)
notegrid([
('01   /   Die Geschichte','Eine leere Testkarte wandert durch die Crew. Coco eröffnet, Remy entfaltet die Beispiele, Emmi überarbeitet den Entwurf und Wilma begründet ihren Vorschlag. Die Lehrkraft bestätigt die Punkte.'),
('02   /   Was im Gedächtnis bleiben soll','Farbe wählen, ein Wort markieren, zwei Punkte setzen. Für die Korrektur bleibt der Blick auf einer einzigen echten Begründung. Das Publikum soll nach dem Film drei Bedienhandlungen nacherzählen können.'),
('03   /   Der Rhythmus','Tempo entsteht bei den Übergaben. Während Frage, Aufgabenstellung oder Ergebnis gelesen werden, wartet die Kamera. Zwei sehr kurze Scherze bekommen keine eigene Einstellung. Schulglocke, Login und Comic-Lehrer entfallen.'),
('04   /   Vom Film zurück in den Raum','Bei „Martin“ steht der Vortragende wieder im Blickfeld. Die letzten 29 Bilder bleiben still. Anschlusssatz als Vorschlag „Genau an dieser Stelle bleibt die Entscheidung bei uns Lehrkräften.“ Bei einer Bühne rechts nur die Blickregie spiegeln.'),
('05   /   Was die Tafeln festlegen','Die Standzeichnungen kombinieren die vorhandenen Figurenmotive mit geplanten Oberflächen. Sie fixieren Komposition und Inhalt. Die Mimik, beweglichen Requisiten und dreidimensionalen Posen stehen in den Spielanweisungen.'),
('06   /   Status','Diese Ausgabe beschreibt den nächsten Dreh. Die Stimmen sind noch nicht aufgenommen. Farben, Bedienfolge und Leistungsbewertung werden vor dem finalen Film am konkreten Produktstand geprüft. Die letzte 40-Sekunden-Fassung bleibt erhalten.')],153,277)
chap('Raum und Projektion','raum')
notegrid([
('Einheit und Achsen','In Blender gilt 1 Einheit = 1 m. X führt nach rechts, Y in die Tiefe, Z nach oben. Ein Podest trägt die Figuren über Z = 0. Das Ziel der optischen Achse T liegt in (0, 0, 1,22) m. Die Kamera blickt entlang ihrer lokalen −Z-Achse, lokal +Y ist oben.'),
('Projizierte Koordinaten','UHD ohne Beschnitt. Oben links ist (0, 0). X wächst nach rechts und Y nach unten. Anker beziehen sich auf die obere linke Ecke einer Box vor Verdeckung. Zu ihr gehören Breite und Höhe. Negative Werte sind bei Ein- und Austritten beabsichtigt.'),
('Optik und Entfernung','36-mm-Sensor horizontal, 16 zu 9 mit quadratischen Pixeln. Brennweite und Blende stehen im Einzelbildteil. Kamera auf T ausrichten. Positive Rollwerte drehen den Bildinhalt im Uhrzeigersinn. Der nominelle Fokus ist der Abstand zum Ziel T.'),
('Vom Pixel in den Raum','Für Bildpunkt (u,v), Brennweite l in mm und Tiefe d in m im lokalen Kameraraum zuerst k = 36 d / (3840 l) bilden. Dann P = ((u − 1920) k, (1080 − v) k, −d). P mit der Kameramatrix in Weltkoordinaten bringen. Keine zweite Rollkorrektur.'),
('Aufstellung in der Tiefe','Bezogen auf die Fokusdistanz liegt die Schrift auf d, der Papierkörper 2 mm dahinter, die Augen 6 cm vor d. Fond 1,8 m dahinter. Alle belasteten Körperflächen bleiben am Podest verankert. Für Kontakte Pose und Tiefe aus mehreren Ansichten lösen.'),
('Kontrollpunkte und Toleranz','Bildmitte (1920, 1080), Textzone X 192–3648, Y 108–2052. Bei Bedienung sind 2 px Abweichung für Spitze und Ziel erlaubt. Bei den Figuren gilt die Silhouette als Zielbereich, rund 2 % Flexibilität für Atmung und natürliche Armwege.')],193,143)
chap('Licht, Oberflächen und Farbe','licht')
L(45,141,1075,141)
for j,(name,code) in enumerate([('Tinte',INK),('Glas',BLUE),('Falz',V),('Verben','#FFE2C9'),('Adjektive','#D9EAFF'),('Punkt B',OR),('Bestätigt',GR)]):
    x=46+j*149;R(x,162,132,52,code,6);T(x,236,name,14,'B');mono(x,255,code,steel,11.5)
notegrid([
('Hauptlicht   /   K','Rechteck 2,4 × 1,7 m bei (−2,35, −2,15, 3,45) m, Ziel T. Warmweiß mit 4.700 K. Der Schatten fällt im Bild nach rechts unten. Bei der Crew 3,2 m Breite vorsehen. Irisreflex oben links, kein weißer Punkt mitten in der Pupille.'),
('Aufhellung   /   F','Weiche Fläche 2,8 × 2,0 m bei (2,1, −1,65, 2,45) m. 5.800 K. Etwas über die dunkle Wange zielen. Die Lichtwerte der Tabellen sind Startwerte in Watt für diese Flächen. Am ersten Felltest nach Belichtung kalibrieren.'),
('Kantenlicht   /   R','Schmale Fläche 0,4 × 2,3 m bei (1,9, 1,1, 2,85) m. Kühler Saum mit leichter Lavendelfärbung. Hauptkontakt an Fell und Papierkante. Zwei schwarze Fahnen hinter der Kamera verhindern Reflexe im Brillenglas und in Textfeldern.'),
('Materialien','Papier 1,4 mm dick mit 0,35-mm-Fase, Rauheit 0,68. Tablet mit 1,2-mm-Glas und feiner Metallfase, IOR 1,50. Stift satiniert mit Rauheit 0,35. Das Display hält Schriftkanten separat. Der Glanz läuft höchstens über den Rand.'),
('Farbführung','Lineares Licht, für die Szene zunächst AgX ohne Zusatzkontrast. Das farbverbindliche UI und die Marke nach der Tonwertabbildung farbverwaltet einsetzen. Im SDR-Vorschauexport gegen die Referenz prüfen. Schattenfarben nie als Textfarbe verwenden.'),
('Stil','Der Hintergrund zeigt zwei bis drei breite Tonstufen in Petrol und Nachtblau. Sehr dünne Bögen bleiben hinter den Motiven. Markensignets und Text bleiben vorn. Keine Lichtblitze, Partikelschwärme oder irisierenden Farbwechsel.')],150,287)
chap('Zeit, Bewegung und Schärfe','zeit')
notegrid([
('Von Bild zu Sekunde','Alle Grenzen sind inklusive. F0001 steht für 0,000 s, F0031 für 1,000 s und F1200 für 39,9667 s. Die letzte Darstellung dauert bis 40,000 s. Für eine beliebige Bildnummer f gilt t = (f − 1) / 30. Zeitcode mit 30 Vollbildern, kein Drop-Frame.'),
('Fahrkurven','Zwischen zwei aufeinanderfolgenden Schlüsselbildern wird u auf 0 bis 1 normiert. Der Weg ist 6u⁵ − 15u⁴ + 10u³. Geschwindigkeit und Beschleunigung enden weich. Bei allen tabellierten Frames die Werte direkt verwenden. Die digitale Bildliste enthält genauere Werte als die gedruckten Tafeln.'),
('Körper und Gegenbewegung','Ein Zielwechsel beginnt in der Pupille. Kopf und Brust folgen im Abstand von zwei bis fünf Bildern. Ohren, Wimpernsaum und Fell folgen der Bewegung gedämpft. Gelenke in der Kontaktphase festhalten. Arme nie strecken, um zwei weit entfernte Bildpunkte zu verbinden.'),
('Kontakt und Projektion','Die Pfote führt einen kurzen realen Stift am Kartenrand. Entfernte Markierungen erscheinen als synchroner Farbpunkt auf der großen Präsentationsfläche. In der Nahansicht ist der Punkt die Entsprechung der Spitze. Die Stiftspitze in Secure berührt dagegen das Glas selbst.'),
('Belichtungszeit','Bei schnellem Papierwechsel 144° Verschluss als Ausgangspunkt, bei Gesten 90°. Die Schrift bleibt scharf. Bei den Tablet-Kontakten die Spitze nach Möglichkeit unter 2 px Bewegungsunschärfe halten. Tiefenunschärfe nur jenseits der Leseebene zulassen.'),
('Seiten- und Draufsicht','In der Draufsicht verlaufen Karten vor der Körperlinie und hinter der Stiftspitze. Von der Seite sind Vorderkante, Vorderpfote und wegschwingender Ellenbogen getrennt sichtbar. Diese Ansichten prüfen die Kollisionen. Als Schnittbild dient stets die festgelegte Hauptkamera.')],194,143)
portraits=[
('Coco','Die Gastgeberin','Die Ruhe einer guten Moderatorin. Sie weiß, wo die anderen stehen, und muss für eine Pointe keine Grimasse machen.',[
('Form und Material','Dunkelblauer Federflaum von 2 bis 4 mm, cremefarbene, weiche Bauchfläche, orange Füße und Schnabel. Die Flügel bleiben rund. Keine Finger und keine zusätzlich gezeichneten Augenbrauen.'),
('Augen und Lidsaum','Den ersten Blick links auf einen Punkt nahe Martins Augenhöhe richten. Beim Blinzeln F0031–0036 sinkt der obere Rand weiter als der untere. Feiner dunkler Saum an der äußeren Hälfte. Keine aufgesetzten langen Wimpern.'),
('Flügel, Körper, Boden','Coco sitzt tief auf Becken und Fersen. Schulter führt, Flügelspitze folgt nach zwei Bildern. Beim Fassen unter die nahe Papierkante schieben. Beim Loslassen F0103 bleibt der Flügel kurz im Schwung. In der Schlussgeste öffnet sich die andere Seite.'),
('Schnabel und Tonfall','Oberteil ruhig halten. Unterteil bei offenen Vokalen bis etwa 11° lösen. M und B schließen vor dem Laut. Das Lächeln liegt in den Wangen. Der Satz zu Martin am Ende ist eine freundliche Rückgabe, keine Ansage.')]),
('Remy','Der gelassene Erfinder','Remy wird durch sein Timing komisch. Er bleibt ernst, auch wenn die Rüsselspitze knapp neben ihrer Taste anhält.',[
('Form und Material','Hellblaues, kurzes Fell, rosa Ohrmuscheln, sanft gerundete Zehen. Blauer Lack auf der Schreibmaschine. Dunkle Walze. Papierauslass frei halten. Das Typenrad darf nicht durch das Blatt stoßen.'),
('Augen und Ohren','Die Lider schließen F0160–0165. Der Blick geht zur linken Karte und findet die Taste. Beim knappen Verfehlen nur die Pupillen versetzen. Die äußere Ohrkante reagiert zwei Bilder nach dem Ansatz. Der Schopf darf einen weiteren Impuls aufnehmen.'),
('Rüssel und Taste','Verformung über fünf flexible Segmente verteilen. Kein Knick am Ansatz. F0217–0225 kurz neben der Taste verharren, bei F0232 nur die richtige Taste um 3 mm senken. Kein Geräusch davor. Die Vorderfüße stabilisieren das Gehäuse.'),
('Sprechen und Atmen','Der Mund sitzt unter der Rüsselwurzel. Den Rüssel beim Sprechen leicht aus der Blickachse nehmen. Mundwinkel hörbar entspannt. Die Frage endet offen. Kein hörbares Trompeten und kein nachträglicher Kommentar zum kleinen Fehlweg.')]),
('Emmi','Die präzise Redakteurin','Emmi entdeckt am Rechteck eine bessere Frage. Beim späteren Satz über den Fuchs erkennt sie sich selbst wieder.',[
('Form und Material','Fuchsrotes Fell mit weißen Wangen, dunklen Pfoten und einer hellen Schwanzspitze. Fellrichtung vom Nasenrücken zu den Ohren, am Schwanz zur Spitze. Orange Stiftkappe und orange Markiergruppe nicht verwechseln.'),
('Augen, Wimpern, Ohr','Beim Blick über die Maße dreht das innere Ohr zuerst. Oberlid F0468–0473 schließen. Zwei sehr kurze Fellbüschel am äußeren Lid dürfen im Gegenlicht zu sehen sein. Sie folgen der Lidkante und lösen sich niemals davon.'),
('Greifen und zeigen','Stift zwischen Ballen und zwei vorderen Zehen führen. Die andere Pfote unterstützt die Karte. Nur die erste Berührung am Falz ist wörtlich. Für das weit entfernte Rechteck den projizierten Punkt führen. Hinterläufe und Schwanz gleichen das Gewicht aus.'),
('Die kleine Pointe','F0694–0735 ist die Stimme im Off. „Flink?“ kommt trocken und leise. Die Pause umfasst den blauen Kontakt. „Passt.“ folgt mit einem Hauch Selbstzufriedenheit. Kein zusätzlicher Fuchskopf über dem Tablet und kein Augenzwinkern auf Kosten der Lesbarkeit.')]),
('Wilma','Die aufmerksame Prüferin','Wilma zeigt, was in der Antwort steht. Die freie Schwinge zieht sich zurück, damit die Lehrkraft entscheiden kann.',[
('Form und Material','Warme braune Deckfedern und ein cremefarbener Gesichtsschleier. Runde Brille mit schmalem Rand und roter Bleistift. Sichtbarer Kontakt der Krallen mit dem Boden. Federn bündeln statt einzelne Konturen flimmern lassen.'),
('Blick hinter der Brille','Die Drehung geschieht überwiegend über den Kopf. Die Augen bewegen sich höchstens zwei Grad relativ dazu. F0962–0967 und F1096–1101 sind Lidschlüsse. Der Federsaum gleitet hinter dem Brillenrand. Kein Reflex über der Pupille.'),
('Flügel und Bleistift','Den Stift mit den inneren Federgruppen klemmen. Die Geste steuert eine Linie unter dem zitierten Wort. Die andere Schwinge öffnet sich zum zweiten Kriterium. Ab F1068 bleibt die Schaltfläche frei. Der Cursor gehört der Lehrkraft.'),
('Bewertung und Haltung','Der Schnabel öffnet sich klein und schließt ruhig. „Schatten stimmt“ trägt die Anerkennung. Beim fehlenden Grund weder Stirnrunzeln noch Tadel. Erst fünf Bilder nach dem bestätigenden Klick darf Wilma nicken.')])]
for j,(name,role,lead,paras) in enumerate(portraits):
    new(name+'  /  '+role,'ch'+str(j),'FIGUREN    /    %02d   VON   04'%(j+1))
    head(name,role)
    R(45,144,386,390,deep,11)
    w=min(344,342*im(name.lower())[1])
    mascot(name.lower(),238-w/2,339-w/im(name.lower())[1]/2,w)
    label(45,566,'Spielabsicht')
    P(45,605,382,lead,22,1.37,INK,'I',724)
    for k,(ti,te) in enumerate(paras):note(472,146+k*146,600,145,ti,te,16.3)
from detail import grounding_layout,music_layout
grounding_layout(globals())
# Second-by-second production cards with three independently cross-referenced frame lists
for s in scenes:
    id=s['id'];group='SZENE   %02d   /   08'%id
    cutsecs=[q for q in secs if q['scene']==id]
    new('%02d   %s'%(id,s['title']),'s%d'%id,group,True)
    mono(45,97,rango(s['start'],s['end'])+'      /      %02d s'%len(cutsecs),mint,14)
    T(45,153,s['title'],46,'B',WH,1026)
    for j,d in enumerate([cutsecs[0],cutsecs[len(cutsecs)//2],cutsecs[-1]]):
        x=45+j*349;board(d['sec'],x,189,331);mono(x,399,'0:%02d     /     '%d['sec']+F(d['ref']),peri,12);goto('t%d'%d['sec'],x,181,333,220)
    for j,(k,v) in enumerate([('Absicht',s['goal']),('Licht',s['light']),('Wechsel',s['cut'])]):
        x=45+j*349;label(x,453,k,mint);P(x,483,322,v,16.1,1.35,WH,maxy=640)
    L(45,655,1075,655,'#344368')
    mono(45,682,'SEKUNDEN AUFRUFEN',peri,11.8)
    for j,d in enumerate(cutsecs):
        x=45+j*135;T(x,721,'00:%02d'%d['sec'],20,'B',WH);goto('t%d'%d['sec'],x,692,127,41)
    from achsen import ortho
    ortho(globals(),s)
    for d in cutsecs:
        sec=d['sec'];a=sec*30+1;b=a+29;f=d['ref'];g=fs[f-1]
        new('00:%02d   '%sec+d['title'],'t%d'%sec,group+'     /     '+rango(a,b),lvl=1)
        mono(45,104,'00:%02d'%sec,purple,31);T(195,106,d['title'],36,'B',INK,870)
        board(sec,45,138,593)
        mono(46,492,'STANDZEICHNUNG    /    '+F(f),steel,11.3);mono(635,492,'BILDLISTE   >',purple,12,a=1)
        goto('z%d'%sec,422,477,220,25)
        note(45,511,593,116,'Bildhandlung',d['action'],17)
        note(45,631,593,110,'Kamera und Raum',d['optic'],16.3)
        note(678,138,397,154,'Bewegung    /    '+d['actor'],d['body'],16.2)
        note(678,302,397,143,'Blick und Mimik' if id not in [3,5,6] else ('Fläche und Tiefe' if id==3 else 'Spitze und Schatten'),d['face'],15.9)
        dd=[v for v in ton if v['start']<=b and v['end']>=a]
        fxs=[F(v['start'])+' '+v['name'] for v in fx if v['start']<=b and v['end']>=a]
        L(678,461,1075,461);label(678,485,'Ton   /   Sprechfenster')
        tx='  '.join(v['who']+(' im Off' if v['off'] else '')+' „'+v['text']+'“' for v in dd)
        y=P(678,513,397,tx if tx else 'Kein Dialog.',16.2,1.26,INK,'I',562)
        P(678,y+4,397,' · '.join(fxs) if fxs else 'Kein neuer Geräuschakzent.',13.6,1.23,steel,maxy=600)
        T(678,620,'Musik    /    '+(g['music'] or 'Stille ab F1172'),13.4,'B',purple,397);goto('musik',676,602,396,24)
        note(678,632,397,108,'Abnahme',d['check'],15.8)
        goto('s%d'%id,808,12,270,39)
# Spoken text and sound
music_layout(globals())
new('Stimmen und Mischung','stim','SPRACHE    /    01')
head('Das Ohr führt die Kamera.')
notegrid([(v['title'],v['text']) for v in db['direction']],194,148)
new('Sprecherfassung','text','SPRACHE    /    02')
head('Der Wortlaut im Saal')
T(45,151,'Martin vor dem Start',16,'B',purple)
T(294,151,'„Wie das geht, zeigt euch jemand aus meinem Team.“',19,'I')
for j,v in enumerate(ton):
    y=188+j*47;L(45,y,1075,y);mono(45,y+28,rango(v['start'],v['end']),steel,13.2)
    T(239,y+28,v['who']+('   /   Off' if v['off'] else ''),16,'B',purple)
    T(395,y+28,v['text'],18.5,'B',INK,675);goto('t%d'%((v['start']-1)//30),45,y,1029,46)
P(45,729,1030,'Die Zeitfenster sind inklusive. Die nachfolgenden Seiten teilen jede Zeile in betonbare Gruppen. Vor der finalen Animation auf die eingesprochene Stimme abstimmen.',14,1.26,steel)
for n,(i,j) in enumerate([(0,2),(2,5),(5,8),(8,11)]):
    new('Sprechgesten %02d'%(n+1),'gest%d'%n,'SPRACHE   /   SPRECHGESTEN   %02d'%(n+1),lvl=1)
    head('Laute und Spiel','%02d    /    04'%(n+1));y=148
    for v in ton[i:j]:
        L(45,y-12,1075,y-12)
        T(45,y+15,v['who']+('   /   Off' if v['off'] else ''),16,'B',purple)
        T(260,y+15,v['text'],20,'B',INK,807)
        y=P(45,y+42,1022,v['acting'],15.5,1.27,steel)+7
        for q in v['beats']:
            mono(45,y+8,rango(q['start'],q['end']),purple,12.8)
            T(242,y+8,q['text'],15,'B',INK,197)
            T(456,y+8,q['pose'],14.5,'A',INK,617)
            y+=24
        y+=25
    if y>786:err.append((PAGE,'speech bottom',y))
for k in range(4):
    new('Geräusche %d'%(k+1),'ger' if not k else 'ger%d'%k,'TON    /    GERÄUSCHE     %02d   VON   04'%(k+1),lvl=int(k>0))
    head(['Feder, Papier und Tasten','Von Karte zu Karte','Die Spitze berührt das Glas','Vom Raster zur Rückgabe'][k])
    for x,t in [(45,'Bilder'),(208,'Ereignis'),(508,'Klangbild und Timing'),(935,'dBFS'),(1026,'Pan')]:label(x,152,t)
    for j,e in enumerate(fx[k*12:(k+1)*12]):
        y=168+j*47;L(45,y,1075,y);mono(45,y+25,rango(e['start'],e['end']),steel,12.1)
        T(208,y+25,e['name'],15.9,'B',INK,281)
        P(508,y+16,403,e['detail'],13.1,1.13,INK,maxy=y+43)
        mono(936,y+25,str(e['peak']),steel,13.4);mono(1026,y+25,fmt(e['pan'],2),steel,12)
        goto('t%d'%((e['start']-1)//30),43,y,1032,46)
chap('Kontaktplan für Secure','kontakt','BILDANKER    /    TABLET')
for j,sec in enumerate([25,30]):
    board(sec,45+j*525,138,505)
    goto('t%d'%sec,45+j*525,138,505,285)
for j,(stage,n,items) in enumerate([(0,'Deutsch',[(636,'Verben · Orange'),(657,'springt'),(681,'landet'),(702,'Adjektive · Blau'),(720,'flinke'),(743,'weichen'),(769,'Weiter')]),(1,'Mathematik',[(807,'A aktiv'),(842,'Punkt A (2 | 4)'),(867,'B auswählen'),(895,'Punkt B (5 | 1)'),(921,'Abgeben')])]):
    x=45+j*525;T(x,458,n,18,'B');mono(x+501,458,'F     /     X      Y',steel,12,a=1)
    for i,(f,name) in enumerate(items):
        v=fs[f-1];y=471+i*30;L(x,y,x+501,y);T(x,y+21,name,15.2);mono(x+501,y+21,'%04d     %4d   %4d'%(f,*v['pen'][:2]),purple,13.4,a=1)
    if j==1:P(x,651,500,'Rasterursprung (1920, 1560). Pro Einheit 210 px nach rechts und 210 px nach oben. Der Punktmittelpunkt muss die Spitze berühren.',14.3,1.26,steel)
P(45,713,1030,'Tablet außen (282, 133), 3276 × 1872 px. Glas innen (356, 207), 3128 × 1724 px. Die Spitze wird bei Kontakt auf 0 mm Hub festgesetzt. Danach löst sich der Schatten, bevor die nächste Bewegung beginnt.',14.3,1.28,steel)
chap('Auf den zweiten Blick','qa','PRÜFUNG    /    PRODUKT')
notegrid([
('Remy   /   Galerie','Klasse, Thema und Erstellungsaktion sind in der Referenz vorhanden. Der kurze Eingabewunsch ist eine Illustration. Englisch, Deutsch, Mathematik und Natur erscheinen als getrennte Beispiele. Vor einem realen Dreh prüfen, welche Eingaben ein bestimmter Test benötigt.'),
('Emmi   /   Änderung','Überarbeiten mit einem freien Wunsch ist belegt. Die Anwendung setzt das Ergebnis ein. „Speichern“ im Film steht für die Prüfung der Lehrkraft. Die genaue Position und Beschriftung mit der verwendeten Version abgleichen. Rechenregel für die Terrasse ohne Verschnitt.'),
('Secure   /   Wörter','Die geprüfte Palette bietet Blau, Orange, Grün und Violett. Deshalb Orange statt des früher angedachten Gelbs. Adjektive zuerst aktiv. Verben wählen, beide markieren, zu Adjektiven wechseln. Gruppenname zusätzlich zur Farbe. Die verwendeten Wörter sind ein erfundener Übungssatz.'),
('Secure   /   Punkte','A ist schon aktiv. Die Oberfläche ordnet A und B Farben zu. Die beiden beschrifteten Kreise zeigen verschiedene Eingaben. Bei der späteren Probe die tatsächliche Abgabebestätigung und alle Aufgaben des Testlaufs am iPad prüfen. Keine Prüfsicherheitszusage aus einer Animation ableiten.'),
('Wilma   /   Vorschlag','„Sie spenden Schatten.“ nennt genau einen Grund. Die fehlende Verdunstung ist ein Beispiel. Der Mensch kann den Punktwert ändern. Schaltfläche, Vorschlagszeile und halbe Schritte wurden anhand der Korrekturreferenz geplant. Die Figuren treffen keine echte Benotungsentscheidung.'),
('Quellen der Planfassung','Lokale Quellstände 20472b301247 für index.html, app.js, secure-student.js, secure-student.css und visual/typed-renderers.mjs sowie 2b3bc34224cb für wilma-answer-review.mjs. Inszenierte Oberflächen. Keine Abnahme am Gerät oder Prüfung einer aktuellen Veröffentlichung.')],193,143)
chap('So wird das Material verwendet','daten','ÜBERGABE    /    DATEN')
notegrid([
('Im Gespräch','Im Regiepult die gewünschte Sekunde wählen. Unter Bildplan eine einzelne Bildnummer einstellen oder die Pfeiltasten verwenden. Die Standtafel ist ein Bildbeispiel für die Sekunde. Die nummerierten Rechtecke beschreiben die Komposition zum ausgewählten Zeitpunkt.'),
('Bei Änderungswünschen','Eine Notiz mit konkretem Ziel speichern und „Für ChatGPT kopieren“ wählen. Den Text im Gespräch einfügen. Die Notiz erhält ihre Bildnummer. Sie bleibt bis zur Übergabe lokal. Die Textdatei dient als zusätzliche Sicherung.'),
('In der Produktion','Regie.json verbindet die acht Szenen mit allen Einzelbildern und den Angaben zum Ton. Bildplan.csv enthält Kamerawerte, Licht und Gelenkziele. Bildanker.csv liefert die Flächen, Boden.csv die Kontakte. Ton.csv führt Sprache, Geräusche und Musik auf. Dezimalpunkt und Semikolon als Feldtrenner.'),
('Winkelsystem','Die Winkel sind Regieziele in Sichtachsen, keine universellen Euler-Werte. Rechts, abwärts und im Uhrzeigersinn zählen positiv. Blickwinkel sind relativ zum Kopf. Öffnung ab der ruhenden Extremität. Beugung ab gestrecktem Gelenk. Der Rüssel erhält separate Werte.'),
('Zuerst prüfen','Vor der Ausarbeitung ein kurzes Bewegungsmuster für Remys Rüssel, Emmis Pfote und Wilmas Brille abnehmen. Nur die aktive Figur erhält die numerische Hauptpose. Beim Schluss sind die Richtungen der drei Zuhörer zusätzlich verzeichnet.'),
('Vor dem Rendern','Je Schnitt eine kleine Testsequenz, dann echte UHD-Einzelbilder für Text und Kontakt prüfen. Niedrige und normale Wiedergabegeschwindigkeit sowie eine stumme Projektion vergleichen. Eine neue Versionsdatei und getrennte Bilderfolge bewahren die bisherige Fassung.')],193,143)
chap('Was jede Bildzeile bedeutet','apx','ANHANG    /    EINZELBILDER')
notegrid([
('F   /   Bildzählung','Eine Seite entspricht einer Sekunde mit dreißig gültigen Bildern. Die Nummer ist global und beginnt bei 1. Der Zeitcode in den Daten enthält Stunde, Minute, Sekunde und Bild innerhalb der Sekunde. Den Titel der Bildliste anklicken, um zur zugehörigen Sekundentafel zu springen.'),
('Kamera   /   X, Y, Z','Weltkoordinaten in Metern. Objektiv in mm, Abstand zum Ziel in Metern, Blendenzahl und Rollwinkel in Grad. Die Druckwerte sind gerundet. Bei identischen Zeilen ist der Stand bewusst ruhig. Bildplan.csv und Regie.json enthalten die genaueren Planwerte.'),
('Licht   /   K, F, R','Leistungen in Watt für Hauptlicht, Aufhellung und Kantenlicht. Geometrie, Farbtemperatur und Abschattung stehen im Lichtkapitel. Die Wattzahlen sind Ausgangspunkte. Die tatsächliche Belichtung ist erst nach der Wahl des Renderers und der Materialien messbar.'),
('Kopf und Lid   /   Bei Figuren','Kopf H und V sind horizontale und vertikale Kopfdrehung in Grad. Lid ist der prozentuale Lidschluss. 0 steht für offen und 100 für geschlossen. Oberlid und Unterlid teilen sich den Weg im Verhältnis 82 zu 18. Der Wimpernsaum bleibt am Rand des Oberlids.'),
('Spitze   /   Bei Secure','X und Y sind die projizierten Koordinaten der Stiftspitze in Pixeln. Hub ist die Distanz der Spitze zum Glas in mm. Für die Gruppe „A setzen“ ist die Berührung eine bewusste Wiederwahl. Die mathematische Eingabe erfolgt erst am Raster.'),
('Karte und Ton   /   Sonderfälle','In der Galerie zeigt die Tabelle die Mitte der jeweils führenden Karte und ihre Breite in Pixeln. Die letzte Spalte nennt die Sprechrolle, auch aus dem Off. Ein Strich bezeichnet ein Bild ohne gesprochenes Wort innerhalb einer Betonungsgruppe.')],193,143)
for s in secs:
    sec=s['sec'];a=sec*30+1;b=a+29;sc=s['scene']
    new('Liste 00:%02d'%sec,'z%d'%sec,'EINZELBILDER    /    '+rango(a,b),lvl=1)
    mono(45,96,'00:%02d'%sec,purple,23);T(171,96,s['title'],27,'B',INK,611)
    mono(1075,96,'<   SEKUNDENTAFEL',purple,12,a=1);goto('t%d'%sec,44,58,1034,57)
    ispen=sc in (5,6);iscard=sc==3
    labels=['Bild','X m','Y m','Z m','mm','Fokus','f/','Roll','K','F','R']+(['Spitze X','Y','Hub'] if ispen else ['Karte X','Y','Breite'] if iscard else ['Kopf H','V','Lid %'])+['Stimme']
    positions=[100,176,249,322,391,465,518,574,633,686,739,819,883,945,1063]
    R(45,118,1030,28,deep,3)
    for x,n in zip(positions,labels):T(x,137,n,11.8,'B',WH,None,1)
    for i,d in enumerate(fs[a-1:b]):
        y=148+i*18.6
        if d['f']==s['ref']:R(45,y,1030,18.3,'#DCD6FC')
        elif i%2==0:R(45,y,1030,18.3,'#EDF2FA')
        x,yc,z,mm,fo,stop,ro=d['cam']
        row=['%04d'%d['f'],fmt(x,3),fmt(yc,3),fmt(z,3),fmt(mm,2),fmt(fo,3),fmt(stop),fmt(ro,2)]+[fmt(v,0) for v in d['light']]
        if ispen:row+=[fmt(i,n) for i,n in zip(d['pen'],(0,0,1))]
        elif iscard:
            q=min(d['boxes'],key=lambda a:abs(a[1]+a[3]/2-1920))
            row+=[str(round(i)) for i in [q[1]+q[3]/2,q[2]+q[4]/2,q[3]]]
        else:row+=[fmt(d['pose'][0]),fmt(d['pose'][1]),fmt(d['blink']*100,0)]
        row.append(d['speech'] if d['beat'] else '–')
        for k,(x,n) in enumerate(zip(positions,row)):mono(x,y+13.2,n,purple if k in [0,11,12,13] else INK,11.9,None,1)
    mono(45,729,'LILA ZEILE   /   STANDZEICHNUNG '+F(s['ref']),purple,11.3)
    mono(1074,729,'K, F, R IN WATT    /    '+('SPITZE IN PX, HUB IN MM' if ispen else 'KARTENMITTE UND BREITE IN PX' if iscard else 'KOPF IN GRAD, LID IN PROZENT'),steel,11,a=1)
c.save()
dump(work/'toc.json',toc)
print('Pages',PAGE,'Warnings',len(err),err[:24])
assert not err,err
