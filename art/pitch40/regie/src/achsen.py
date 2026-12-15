"""Camera, elevation and set-out views for each shot, measured in Blender world coordinates."""
import math
def mul(a,x):return tuple(q*x for q in a)
def add(a,b):return tuple(x+y for x,y in zip(a,b))
def unit(a):return mul(a,1/math.sqrt(sum(x*x for x in a)))
def cross(a,b):return a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]
def project(cam,u,v,offset=0):
    x,y,z,l,f,ap,ang=cam
    d=f+offset
    M=(x,y,z);n=unit((-x,-y,1.22-z));r=unit(cross(n,(0,0,1)));up=cross(r,n)
    a=math.radians(ang);p=(u-1920)*36*d/(3840*l);q=(1080-v)*36*d/(3840*l)
    return add(add(M,mul(n,d)),add(mul(r,p*math.cos(a)-q*math.sin(a)),mul(up,p*math.sin(a)+q*math.cos(a))))
positions=[78,207,318,528,765,916,1076,1158]
captions=[
['Martin steht vom Saal aus links. Bei Abruf der Karte bleibt die Nase zur Bildmitte ausgerichtet. Den Bogen des rechten Flügels unter dem Falz prüfen.','Seitlich zwischen Schnabel und Kartenkante mindestens eine Schnabelhöhe Luft lassen. Die Karte passiert die Augen erst nach dem Ruf.'],
['Von der Rückseite die Maschine mittig vor dem Bauch halten. Seitlich versetzte Vorderfüße stabilisieren das Gehäuse. Der Rüssel hat einen freien Korridor über der Walze.','Zwischen Rüssel und Taste kurz vor der Korrektur 8 mm Luft. F0232 ist der einzige Anschlag der Eingabetaste. Taste und Spitze sinken gemeinsam.'],
['Die Karten parallel zur Leseebene auffächern. Die äußeren beiden maximal 6° zur Mitte eindrehen. Die Mitte rückt 4 cm vor. Bei der Seitwärtsfahrt den Tiefenversatz auf die neue Mitte übertragen.','Je Karte 1,4 mm Materialstärke. Während der Überlagerung 8 mm Mindestabstand der Träger. Die seitliche Kontur der Karten bleibt gerade, der Schatten wechselt mit der Tiefe.'],
['Der Falz ist der körperliche Kontakt. Emmi steht rechts an der Blattkante. Die Pfote bleibt bei der Figur. Die Bewegung über dem Rechteck ist die grafische Projektion der Stiftbewegung.','Der Stift berührt den Falz mit dem Filz, die Kappe bleibt frei. Die zweite Pfote geht hinter das Papier. Schatten von Schwanz und Ohren haben keinen Kontakt zur Schrift.'],
['Die Spitze von rechts unten führen. Den Schaft außerhalb der gerade zu lesenden Wortgruppe halten. Bei F0702 zur Leiste abheben und den bereits markierten Wörtern ausweichen.','0 mm Hub gilt für den äußersten Kontaktpunkt auf dem Glas. Der Schatten liegt dahinter. Bei 20 mm Hub schiebt er sich rund 12 mm zur Seite und wird weicher.'],
['Ursprung links unten im Gitter. A liegt links oberhalb von B. Der Weg von A zum B-Feld wird in einer leichten Kurve geführt. Keine Hilfslinie vom Ziel zur Achse einblenden.','Die Pad-Fläche führt alle Punkte und Beschriftungen. Das Gerät behält die Stärke von 7 mm. A und B stehen bündig als Bildschirminhalt. Der Stift schwebt vor den Kreisen.'],
['Der Punkt in der Farbe von Wilmas Bleistiftmine ist die verlängerte Zeigegeste. Der echte Stift bleibt in Reichweite des rechten Bilddrittels. Die Maus beginnt erst, wenn die Schwinge Platz macht.','Brillenfassung vor den Brauenfedern prüfen. Die Mine bleibt während des Zeigens in einer Ebene vor dem Brustgefieder. Die Krallen stehen bis zur letzten Geste unverrückbar.'],
['Alle vier teilen eine leicht gebogene Linie. Coco sitzt rund 6 cm vor der Gruppe, Remy und Wilma bleiben am Rand. Die drei Zuhörer wenden ihre Köpfe nacheinander zum Vortragenden.','Jede Figur auf dem virtuellen Podest abstützen. Unterkante auf den gemeinsamen Boden projizieren und Größen vor dem Dreh einmal kalibrieren. Logo und Domain liegen auf einer separaten frontalen Ebene.']]
def ortho(ns,s):
    R,L,T,mono,co,c,H,fs,board,head,new,note,label,INK,steel,BLUE,purple,GR,OR,WH,secs,goto=[ns[x] for x in 'R L T mono co c H fs board head new note label INK steel BLUE purple GR OR WH secs goto'.split()]
    i=s['id']-1;f=positions[i];g=fs[f-1];cam=g['cam'];C=cam[:3]
    new('Raumplan %02d'%(i+1),'raum%d'%(i+1),'RAUMPLAN    /    SZENE %02d'%(i+1),lvl=1)
    head('Blickachsen und Tiefe');mono(1075,103,'F%04d    /    %s'%(f,s['title']),purple,13,388,1)
    o=(0,0,1.22)
    K=(-2.35,-2.15,3.45);F=(2.1,-1.65,2.45);S=(1.9,1.1,2.85)
    for k in range(2):
        x=45+k*351
        R(x,142,334,240,'#EAF0FB',7)
        if k==0:
            def xy(P):return x+165+P[0]*38,142+60-P[1]*38
        else:
            def xy(P):return x+220+P[1]*43,142+203-P[2]*43
        def m(a,b,col,w=.6):L(*xy(a),*xy(b),col,w)
        def d(a,n,col,r=4,dx=7,dy=3):
            u,v=xy(a);c.setFillColor(co(col));c.circle(u,H-v,r,stroke=0,fill=1)
            if n:T(u+dx,v+dy,n,10.2,'B',col)
        for j in range(-4,2):
            if k==0:m((-3,j,0),(3,j,0),'#D2DBED')
            else:m((0,j,0),(0,j,4),'#D2DBED')
        for q in range(-3,4) if k==0 else range(5):
            if k==0:m((q,-4.3,0),(q,1.24,0),'#D2DBED')
            else:m((0,-4.25,q),(0,1.24,q),'#D2DBED')
        a=project(cam,0,1080) if k==0 else project(cam,1920,0)
        b=project(cam,3840,1080) if k==0 else project(cam,1920,2160)
        for p in (a,b):m(C,p,BLUE,1.1)
        m(C,o,'#6987C7',.65);m(a,b,INK,1.6)
        for p in (K,F,S):m(p,o,'#D6A887',.9)
        for j in range(len(s['keys'])-1):m(s['keys'][j][1:4],s['keys'][j+1][1:4],purple,2.2)
        d(K,'K',OR);d(F,'F',OR);d(S,'R',OR)
        d(C,'Kamera',purple,4.2,13,6 if not k else 21);d(o,'Ziel',GR,3,7,-6)
        T(x+167,403,'Draufsicht    /    X und Y' if not k else 'Seite    /    Y und Z',14.2,'B',INK,None,.5)
    board(g['sec'],747,169,328)
    T(911,403,'Hauptkamera    /    16 zu 9',14.2,'B',INK,None,.5)
    goto('t%d'%g['sec'],747,160,328,224)
    note(45,434,498,143,'Von oben',captions[i][0],15.7)
    note(577,434,496,143,'Von der Seite',captions[i][1],15.7)
    for x,n in [(45,'Auf der Fokusebene'),(394,'Boxmitte in px'),(678,'Weltmittelpunkt X / Y / Z in m')]:label(x,601,n)
    boxes=g['boxes']
    if i==4:boxes=[b for b in boxes if b[0] in ['flinke','springt','landet','weichen']]
    if i==5:boxes=[b for b in boxes if b[0] in ['Punkt A','Punkt B','Raster','Tablet']]
    for j,(n,x,y,w,h) in enumerate(boxes[:4]):
        yy=613+29*j;L(45,yy,1075,yy)
        T(45,yy+20,n,14,'B',INK,301);mono(394,yy+20,('%.1f   /   %.1f'%(x+w/2,y+h/2)).replace('.',','),steel,13.3)
        p=project(cam,x+w/2,y+h/2);mono(678,yy+20,'    /    '.join(('%+.3f'%v).replace('.',',') for v in p),purple,13.3)
