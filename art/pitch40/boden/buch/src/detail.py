"""Ergänzende Buchseiten zu den Bewegungen und dem musikalischen Bogen."""
def grounding_layout(ns):
    globals().update({k:v for k,v in ns.items() if not k.startswith('_')})
    new('Die Crew hat Boden unter den Füßen','boden','AUFLAGE    /    01')
    head('Die Crew hat Boden unter den Füßen','F1135    /    V3.1')
    px=1030/3840
    # Draw a precise enlargement of the actual final row in UHD plan space.
    c.saveState();path=c.beginPath();path.rect(45,H-421,1030,300);c.clipPath(path,stroke=0)
    c.translate(45,H-421);c.scale(px,px);draw(c,1135);c.restoreState()
    marks=fs[1134]['ground']
    for i,(name,region,x,y,width) in enumerate(marks):
        x1=45+x*px;y1=421-(2160-y)*px
        x2=x1+(-4.3 if i==3 else 4.3 if i==4 else 0)
        L(x1,y1+4,x2,404,mint,.8)
        c.setFillColor(co(mint));c.circle(x1,H-y1-3,1.9,fill=1,stroke=0)
        mono(x2,415,str(i+1),mint,10.2,a=.5)
    goto('t37',45,121,1030,300)
    for k,j in enumerate([0,5,7,10]):
        x=45+k*261
        name=marks[j][0]
        T(x,445,name,19,'B')
        label(x,465,'Sitzend' if name in ['Coco','Remy'] else 'Stehend')
        for q,(i,a) in enumerate([(i,m) for i,m in enumerate(marks) if m[0]==name]):
            y=491+q*22
            T(x,y,str(i+1)+'   '+a[1],13.2,'A',INK,121)
            mono(x+236,y,('%d / %d'%(round(a[2]),round(a[3]))),purple,12.1,a=1)
    note(45,602,496,137,'Lesart   /   X und Y in UHD-Pixeln','Jede Zahl markiert die tiefste Kontur im jeweiligen Ausschnitt. Bei Coco liegt der Sitz hinter den Fersen. Bei Remy verdeckt die Maschine den Sitz. Die Perspektive gibt den Auflagen verschiedene Bildhöhen.',15.8)
    note(576,602,499,137,'Messung   /   Boden.csv','Für die Zeichnung gilt eine Deckkraft ab 128 von 255. Transparente Ränder zählen nicht mit. Die Liste enthält auf zwei Stellen gerundete Werte vor Verdeckung. Die 3D-Auflagen bleiben beim Kamerazug in der Bodenebene verankert.',15.8)
    new('Was sich bewegt und was trägt','gelenke','AUFLAGE    /    02')
    head('Was sich bewegt und was trägt','ZIELBILD    /    3D')
    P(45,150,1028,'Jede Figur bekommt eine feste Basis. Brust, Kopf und Arme bewegen sich relativ dazu. Eine Kamerafahrt darf die Figur im Bild verschieben. Am Boden bleiben die belasteten Teile am selben Ort.',17.6,1.34)
    for j,(n,title,base,joints,details) in enumerate([
      ('coco','Coco','Sitzpolster und Fersen','Brust, Hals, Kopf, Unterkiefer und beide Flügel. Je Auge eine Blickachse, unabhängige Ober- und Unterlider.','Die Flügelwurzel beginnt den Bogen. Zwei Bilder später folgt die Spitze. Beim Zeigen neigt sich die Brust um 6°. Das Becken bleibt tief, die Fersen stützen nach vorn.'),
      ('remy','Remy','Becken, Hinterfüße und Maschine','Brust, Kopf, getrennte Ohransätze, Vorderbeine und Rüssel. Unterkiefer unter der Rüsselwurzel.','Rüssel bis zur Spitze in fünf Biegezonen ausformen. F0217 frei halten. Erst F0232 drücken Spitze und Taste zugleich 3 mm ein. Die Walze hat eine eigene Achse.'),
      ('emmi','Emmi','Beide Hinterpfoten','Becken, Brust, Kopf, Kiefer, Ohren, Oberarme, Unterarme, Greifpfoten, Schwanzwurzel und Spitze.','Der Filzstift folgt der Greifpfote. Pfote zwei fängt das Blatt hinten ab. Der Schwanz federt den Schub gegenläufig aus. Die Sohle auf der entlasteten Seite bleibt flach.'),
      ('wilma','Wilma','Beide Zehenfächer','Brust, kurzer Hals, Kopf, Brillenfassung, Unterkiefer, Flügelschultern und gestaffelte Federgruppen.','Die Brille folgt nur dem Kopf. Der Lidsaum passiert die Fassung von hinten. Der Stift sitzt zwischen zwei Federlagen. Nach der Linie zieht sich die Schwinge zurück.')]):
        y=207+j*129
        L(45,y,1075,y)
        R(45,y+10,123,109,deep,8)
        w,h,l,t,right,b=geometry(n)[:6]
        width=82*w/(b-t)
        mascot(n,106.5-width/2,y+61-width*h/(2*w),width)
        T(190,y+35,title,23,'B',INK)
        T(190,y+57,base,14,'B',purple,232)
        P(190,y+80,230,['Drei sichtbare Auflagen','Fünf sichtbare Auflagen','Zwei Ballenflächen','Zwei breite Fußflächen'][j],14.3,1.25,steel)
        P(432,y+29,281,joints,15.3,1.29,INK,maxy=y+116)
        P(743,y+29,329,details,15.3,1.29,INK,maxy=y+116)
        goto('ch%d'%j,45,y,374,123)
    mono(45,740,'AUSBAUPLAN   /   GELENKE UND FEINE GESICHTSFORMEN AM BEWEGUNGSMUSTER EINZELN PRÜFEN',steel,11.4)
    new('Kontaktprüfung beim Spielen','kontrollen','AUFLAGE    /    03')
    head('Kontaktprüfung beim Spielen','4K    /    30 fps')
    notegrid([
      ('01   /   Front und Profil','Zuerst ohne Fell und mit einem matten Boden prüfen. Vorne jeden Fuß bis zur Silhouette verfolgen. Im Profil die Sitzfläche und beide Fersen von Coco kontrollieren. Bei Remy hinter die Maschine schauen. Kontaktflächen lokal auf Z = 0 ausrichten. Abstand und Durchdringung je Kontrollpunkt als Ziel unter 0,5 mm halten.'),
      ('02   /   Draufsicht und Gewicht','Pro Figur drei Belastungsphasen prüfen. Coco nimmt die Karte an, schiebt sie und löst den Flügel. Remy bremst das Blatt, tippt und lehnt sich zurück. Bei Emmi und Wilma bleibt der Schwerpunkt über der Fläche zwischen den Füßen. Die Blickwendung bewegt zuerst die Augen, dann Kopf und Brust.'),
      ('03   /   Licht auf dem Boden','Eine matte Hohlkehle verbindet Hintergrund und Boden. Das breite Hauptlicht erzeugt eine weiche Halbschattenzone. Direkt unter Ballen, Fersen und Sitz muss die Abdunklung dicht anliegen. Nur die unbelasteten Kanten öffnen sich. Die Schatten im Modell aus der beleuchteten Geometrie berechnen.'),
      ('04   /   Silhouette und Gelenknaht','Kritische Bewegungen ohne Bewegungsunschärfe abspielen. F0067 den Griff unter den Falz, F0232 die Rüsselspitze, F0491 die Pfote am Stift und F1096 die Lider unter der Brille prüfen. Erst die Körperteile einzeln betrachten, dann gemeinsam. Bei Hautlücken die Gelenküberdeckung anpassen.'),
      ('05   /   Gleiten und Zittern','Die Auflagen in der Welt markieren. Pro Bild die Abweichung zur Ruheposition messen. Ziel bei verriegelten Füßen unter 0,5 mm. Bei fahrender Kamera die Markierung ins Bild projizieren. Nur der Abstand zur projizierten Marke zeigt Rutschen. Bei fester Kamera soll er unter einem UHD-Pixel bleiben.'),
      ('06   /   Abnahme im Zusammenhang','Die kritischen Abschnitte mit zwölf Bildern Vor- und Nachlauf in Originaltempo und bei Vierteltempo prüfen. Fellkanten vor heller Karte, Brillenreflexe und einzelne Zehen bei 100 % ansehen. Zum Schluss F1172 bis F1200 übereinanderlegen. Licht, Blick und alle Auflagen bleiben ruhig.')],194,145)
def music_layout(ns):
    globals().update({k:v for k,v in ns.items() if not k.startswith('_')})
    new('Die Übergabe','musik','TON    /    MUSIK')
    head('Die Übergabe','D-DUR    /    120 BPM')
    T(45,152,'Fis',27,'B',purple);T(111,152,'A',27,'B',purple);T(151,152,'E',27,'B',purple)
    P(217,138,846,db['music']['description'],16,1.31,INK,maxy=184)
    def xat(f):return 153+(f-1)*921/1200
    for i,t in enumerate(['Kamera','Sprechen','Geräusch']):
        y=218+24*i
        T(45,y+11,t,13,'B',steel);R(153,y,921,13,'#DBE3F7',3)
        seq=[scenes,ton,fx][i]
        for j,q in enumerate(seq):
            a=xat(q['start']);b=xat(q['end']+1);w=b-a
            R(a,y,max(1.3,w-(1 if i==0 else .2)),13,[purple if j%2==0 else '#847BE3',GR,'#C77C2D'][i],2)
            if not i:
                T(a+w/2,y+10.2,str(j+1),9.5,'B',WH,None,.5)
                goto('s%d'%(j+1),a,y,w,13)
    for sec in range(0,41,5):
        x=xat(1+sec*30);mono(x,207,'%d s'%sec,steel,10.8,a=.5)
    for j,q in enumerate(db['music']['cues']):
        y=300+j*44
        L(45,y,1075,y)
        mono(45,y+24,rango(q['start'],q['end']),steel,12.2)
        T(211,y+24,q['title'],14.7,'B',purple,221)
        P(458,y+17,616,q['text'],14.1,1.22,INK,maxy=y+38)
        goto('t%d'%((q['start']-1)//30),45,y,1030,43)
    L(45,699,1075,699)
    P(45,722,1028,'Die Musikprobe ist instrumental. Die farbigen Balken zeigen die geplanten Sprach- und Geräuschfenster. Lautstärke und Pausen nach der Aufnahme im Saal nach Gehör abstimmen.',14,1.23,steel)
