"""Verbindliche Sekundenregie und Kamerakurven der Planfassung, keine Filmproduktion."""
import math,json,base64,csv,hashlib,zipfile
from pathlib import Path
from math import *
ROOT=Path(__file__).resolve().parents[1]
src=ROOT/'src';work=ROOT/'stage';out=ROOT/'output';assets=ROOT.parents[1]/'assets'
def dump(p,v,indent=2):p.write_text(json.dumps(v,ensure_ascii=False,indent=indent))
def load(n):return json.loads((src/n).read_text())
def F(f):return 'F%04d'%f
def tc(f):return '00:00:%02d:%02d'%divmod(f-1,30)
def lin(f,ks):
    if f<=ks[0][0]:return ks[0][1:]
    for a,b in zip(ks,ks[1:]):
        if f<=b[0]:
            t=(f-a[0])/(b[0]-a[0]);t=t*t*t*(t*(t*6-15)+10)
            return tuple(x+t*(y-x) for x,y in zip(a[1:],b[1:]))
    return ks[-1][1:]
def r(f,*ks):return lin(f,ks)[0]
def env(f,a,b,k=4):return max(0,min(1,(f-a)/k,(b-f)/k)) if a<=f<=b else 0
# A scene key is (frame, camera X, Y, Z in metres, focal length in mm, T-stop, clockwise screen roll, light powers).
DATA=[
(1,120,'Coco übernimmt','Der erste Blick gehört dem Menschen neben der Leinwand. Erst wenn Coco den Blick zum Publikum hebt, beginnt die Vorführung. Ein kleiner violetter Falz verbindet die leere Karte mit dem weiteren Film.',
'F0113–0120 streicht die helle Rückseite nach rechts über die Optik. F0121 beginnt auf derselben Fläche. Der Rüssel erscheint erst, wenn die Kante nach rechts abzieht.',
'Das linke Hauptlicht zeichnet einen klaren Reflex im oberen linken Irisviertel. Weiße Bauchfedern bleiben unter der Helligkeit des Papiers. Ein schmaler blauer Rand trennt den Kopf vom Fond.',
[(1,-.38,-3.22,1.34,48,4.0,-.8,515,145,166),(60,-.14,-3.07,1.26,50,4.5,-.15,555,155,158),(99,.08,-3.02,1.23,50,5.6,.18,555,162,183),(120,.33,-2.86,1.24,49,6.3,.52,502,146,193)]),
(121,270,'Remys Einsatz','Die Maschine aus dem Markenmotiv dient als physische Eingabe. Zwei klar lesbare Vorgaben lösen die Beispielauswahl aus. Remys winzige Korrektur vor dem Tastendruck ist der erste Witz.',
'Die vorderste Karte löst sich bei F0251, nicht schon beim Klick. F0268–0273 liegen Papier und Falz in beiden Einstellungen deckungsgleich. Die Flugrichtung bleibt von rechts nach links.',
'Blauer Lack bekommt ein langes, schmales Glanzband. Das Fell liegt eine halbe Blende darunter. Die helle Eingabekarte hellt die linke Ohrinnenseite nur leicht auf.',
[(121,.31,-3.19,1.33,46,5.6,.5,535,163,168),(160,.23,-3.32,1.32,48,5.6,.1,570,173,173),(229,-.11,-3.02,1.36,51,6.3,-.35,570,173,183),(270,-.29,-3.24,1.4,47,7.1,0,490,152,145)]),
(271,420,'Fünf Aufgaben, vier Fächer','Eine Galerie zeigt fünf einzelne Beispiele. Jede Karte trägt einen Fachnamen und eine lesbare Aktion. Die Koordinatenkarte bleibt beim seitlichen Wechsel als Orientierung erhalten.',
'Der orange Stift berührt den Falz bei F0409. Die Kamera landet frontal. F0420 und F0421 teilen sich exakt dieselbe Rechteckkarte, nur der neue Bildraum rechts wird sichtbar.',
'Große, weiche Lichtquelle auf Papier. Schmale, versetzte Kontaktschatten lesen die Tiefe. Dem Text dient eine eigene matte Schicht. Der Glanz läuft ausschließlich über die Kanten.',
[(271,-.28,-3.26,1.39,47,7.1,0,485,152,147),(311,-.14,-3.48,1.33,49,8,-.4,515,155,136),(345,-.12,-3.48,1.33,49,8,-.4,515,155,136),(379,.14,-3.4,1.33,48,8,.35,514,158,138),(420,.08,-3.08,1.28,50,6.3,0,534,157,154)]),
(421,600,'Emmi baut eine Terrasse','Eine abstrakte Fläche wird zu einer Anwendung mit Packungsgröße. Das 8-mal-5-Rechteck bleibt während der Änderung an Ort und Stelle. Der geschriebene Wunsch gehört der Lehrkraft.',
'Die Lehrkraft bestätigt den Vorschlag. Ab F0571 deckt der Rahmen der Karte die Bildmitte ab. Die violette Falte wird an einer Schnittkante zur Spiegelung des Tablet-Rands. Das Fach wechselt sichtbar.',
'Warmweißes Hauptlicht schräg auf Emmi. Rechteck und Schrift behalten neutrales Weiß. Ein schwarzer Abschatter rechts hält die Spitzen des Fells orange und gibt dem Stift eine Kontur.',
[(421,.08,-3.08,1.28,50,6.3,0,534,157,154),(468,-.16,-3.18,1.29,51,5.6,-.26,554,142,156),(511,-.21,-3.05,1.34,51,7.1,0,566,163,162),(567,-.21,-3.05,1.34,51,7.1,0,566,163,162),(600,0,-2.74,1.22,53,8,0,422,132,90)]),
(601,780,'Zwei Farben im Satz','Eine Handlungsregel pro Wortart. Die Lernenden wählen eine beschriftete Gruppe und tippen die passenden Wörter an. Wir sehen vier unabhängige Antworten und keine Auflösung.',
'F0769 betätigt Weiter. Die äußere Gerätefassung bleibt bis F0930 identisch. Nur die innere Seite wechselt hinter einer kurzen Bewegung des Stifts. Keine fliegenden Wörter über der neuen Aufgabe.',
'Für die Bedienung frontal auf das Glas schauen. Die Flächenleuchte spiegelt sich als Streifen nur im Metall. Ein zweites, schwächeres Band konturiert den weißen Stift auf hellem Grund.',
[(601,0,-2.74,1.22,53,8,0,422,132,90),(635,0,-2.71,1.22,53,8,0,419,132,95),(745,0,-2.71,1.22,53,8,0,419,132,95),(780,0,-2.74,1.22,53,8,0,422,132,90)]),
(781,930,'Zwei Punkte im Raster','Die Beschriftung bestimmt den aktiven Punkt. Farbe und Buchstabe bleiben zusammen. Erst nach der Eingabe erscheint der jeweilige Punkt an seinem Schnittpunkt. Beide bleiben gleichzeitig lesbar.',
'Nach F0921 senkt sich der Stift. Ein harter Schnitt auf die eingegangene Arbeit trennt die Perspektiven bei F0931. Der neue Fachname macht die andere Aufgabe erkennbar.',
'Gleiche Belichtung und gleiche Gerätekante wie im Deutschbild. Die Punktfarben bleiben stabil. Glanz und Schatten dürfen weder die Null noch die Rasterlinien überlagern.',
[(781,0,-2.74,1.22,53,8,0,422,132,90),(830,.012,-2.72,1.22,53,8,0,414,130,92),(902,.012,-2.72,1.22,53,8,0,414,130,92),(930,0,-2.74,1.22,53,8,0,422,132,90)]),
(931,1110,'Wilma schlägt vor','Ein anderes Beispiel aus dem Stapel macht die Teilbewertung verständlich. Der zweite Aspekt wurde verlangt und fehlt. Wilma zieht den Stift vor der Entscheidung zurück. Nur der Mauszeiger bestätigt.',
'F1091 löst die Lehrkraft die Bestätigung aus. F1103–1110 wird die Karte kleiner und die Kante dreht zur Kamera. Der Falz trifft im nächsten Bild auf die Ecke des Gradesymbols.',
'Ein länglicher Reflex auf der Brille bleibt oberhalb der Pupillen. Dunkle Abschatter seitlich der Kamera halten die Gläser frei. Ein kleiner warmer Lichtsaum löst die Flügel aus dem Fond.',
[(931,.28,-3.39,1.4,49,6.3,.38,544,149,154),(978,.09,-3.19,1.35,51,6.3,.12,554,162,148),(1017,-.06,-3.08,1.32,52,7.1,0,555,168,142),(1096,-.06,-3.08,1.32,52,7.1,0,555,168,142),(1110,.04,-3.29,1.29,49,7.1,0,495,147,138)]),
(1111,1200,'Zurück zu Martin','Die Crew bildet einen gemeinsamen Bogen unter der Marke. Coco gibt mit einem kleinen Blick und einem Flügel an den echten Vortragenden zurück. Für den letzten Moment bleibt die Bühne ruhig.',
'Ab F1172 keine neue Geste. F1180–1200 stehen URL und Logo pixelgenau. Keine Schwarzblende. Die Anschlussfolie kann den letzten Frame als Hintergrund halten.',
'Die gesamte Gruppe erhält eine einzige breite Lichtquelle. Das Logo bleibt farbverbindlich und ohne Lichtlauf. Die matte Hohlkehle verbindet alle vier. Kurze Schatten liegen unter Sitz, Fersen, Pfoten und Maschinenfüßen.',
[(1111,.04,-3.29,1.29,49,7.1,0,495,147,138),(1146,0,-4.18,1.29,54,7.1,0,664,214,178),(1172,0,-4.25,1.28,55,7.1,0,666,214,178),(1200,0,-4.25,1.28,55,7.1,0,666,214,178)])
]
scenes=[dict(id=i+1,start=a,end=b,title=n,goal=g,cut=cut,light=l,keys=ks) for i,(a,b,n,g,cut,l,ks) in enumerate(DATA)]
def spec(f):
 s=next(s for s in scenes if s['start']<=f<=s['end'])
 x,y,z,mm,ap,rol,k,fi,ri=lin(f,s['keys'])
 return s['id'],[round(n,4) for n in (x,y,z,mm,sqrt(x*x+y*y+(z-1.22)**2),ap,rol)],[round(t,1) for t in (k,fi,ri)]
