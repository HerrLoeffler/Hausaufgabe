from boards import *
from achsen import *
import re
def words(t):
    x=round(t*1000)
    return '00:00:%02d,%03d'%(x//1000,x%1000)
def check():
    data=json.loads((work/'Regie.json').read_text())
    fs=data['frames']
    assert [a['f'] for a in fs]==list(range(1,1201))
    assert [(s['start'],s['end']) for s in data['scenes']]==[(1,120),(121,270),(271,420),(421,600),(601,780),(781,930),(931,1110),(1111,1200)]
    assert [a['sec'] for a in data['seconds']]==list(range(40))
    assert all(1<=x['start']<=x['end']<=1171 for x in data['dialogue']+data['fx'])
    for a in data['seconds']:
        assert 1<=a['ref']-30*a['sec']<=30
        for num in re.findall(r'F(\d+)',a['body']):assert a['sec']*30<int(num)<=a['sec']*30+30
    for q in data['dialogue']:
        assert ' '.join(x['text'] for x in q['beats'])==q['text']
        assert all(q['start']<=x['start']<=x['end']<=q['end'] for x in q['beats'])
    for d in fs:
        assert d['boxes'] and d['scene']==data['seconds'][d['sec']]['scene']
        assert all(w>0 and h>0 for _,x,y,w,h in d['boxes'])
        assert 0<=d['blink']<=1
        assert all(abs(q-z)<.00015 for q,z in zip(project(d['cam'],1920,1080),(0,0,1.22)))
        if d['pose']:assert abs(sum(d['pose'][9:11])-d['blink'])<=.0011
    contacts={636:'Verben',657:'springt',681:'landet',702:'Adjektive',720:'flinke',743:'weichen',769:'Weiter',807:'A setzen',842:'Punkt A',867:'B setzen',895:'Punkt B',921:'Abgeben'}
    for n,name in contacts.items():
        d=fs[n-1]
        x,y,z=d['pen']
        xx,yy,w,h=next(a[1:] for a in d['boxes'] if a[0]==name)
        assert xx<=x<=xx+w and yy<=y<=yy+h and z==0
        assert any(e['start']==n for e in data['fx'])
    assert fs[841]['pen']==[1920+2*210,1560-4*210,0]
    assert fs[894]['pen']==[1920+5*210,1560-1*210,0]
    assert all(a['boxes']==fs[-1]['boxes'] for a in fs[-21:])
    assert all(not a['noise'] and a['speech']==None for a in fs[-29:])
    assert not any(d['music'] for d in fs[1171:]) and all(d['music'] for d in fs[:1171])
    assert [f for q in data['music']['cues'] for f in range(q['start'],q['end']+1)]==list(range(1,1201))
    byshot={}
    for d in fs:
        sc=d['scene'];ground=d['ground']
        assert ground==byshot.setdefault(sc,ground)
        actors={b[0] for b in d['boxes'] if b[0].lower() in zones}
        assert actors=={x[0] for x in ground}
        for name in actors:
            rows=[r for r in ground if r[0]==name]
            assert len(rows)==len(zones[name.lower()])
            _,x,y,w,h=next(b for b in d['boxes'] if b[0]==name)
            assert all(x<=a<=x+w+1 and y<=b<=y+h+1 and q>0 for _,_,a,b,q in rows)
            assert abs(max(r[3] for r in rows)-y-h)<=1.01
        if sc==8:
            boxes=[b for b in d['boxes'] if b[0] in actors]
            assert all(left[1]+left[3]+44<=right[1] for left,right in zip(boxes,boxes[1:]))
    for n in zones:
        mask,l,t,_,_=shadows(n);edge,ps=geometry(n)[-2:]
        a=np.array(mask._image.getchannel('A'))
        for label,x0,x1,x,y in ps:
            assert edge[x]==y and a[y-t,x-l]>208,(n,label,a[y-t,x-l])
    for name in ['Bildplan.csv','Bildanker.csv','Ton.csv','Boden.csv']:
        a=list(csv.reader((work/name).open(encoding='utf-8-sig'),delimiter=';'))
        assert len(set(len(z) for z in a))==1
    total=sum(len(d['boxes']) for d in fs)
    meta=dict(plan='GC-DESIGN-05 / V3.1',ground_anchors=sum(len(d['ground']) for d in fs),ground_frames=sum(bool(d['ground']) for d in fs),music=data['music']['title'],music_sections=len(data['music']['cues'])-1,duration_seconds=40,fps=30,frames=len(fs),anchor_boxes=total,boards=40,camera_center_checks=len(fs),touch_targets=len(contacts),dialogues=len(data['dialogue']),beats=sum(len(q['beats']) for q in data['dialogue']),fx=len(data['fx']),silence_tail_frames=29,voice_recording_in_zip=False,film_render_in_zip=False,product_test=False)
    print(meta);dump(work/'Kontrolle.json',meta)
    subs=[]
    for j,q in enumerate(data['dialogue']):
        t=q['who']+' · '+q['text']
        if len(t)>39:t=t.replace('. ','.\n',1)
        subs.append('%d\n%s --> %s\n%s'%(j+1,words((q['start']-1)/30),words(q['end']/30),t))
    (work/'Sprechzeiten.srt').write_text('\n\n'.join(subs)+'\n')
    dump(work/'Raumplan.json',dict(camera='36mm horizontal. (0,0,1.22) m. Positive roll clockwise. Units m. XY floor. World points on reference plane.',lights=[dict(id=k,center=p,size=si,kelvin=t) for k,p,si,t in [('K',[-2.35,-2.15,3.45],[2.4,1.7],4700),('F',[2.1,-1.65,2.45],[2.8,2],5800),('R',[1.9,1.1,2.85],[.4,2.3],6700)]],groupKeyWidth=3.2,views=[dict(scene=i+1,f=f,overhead=captions[i][0],side=captions[i][1],centers=[dict(anchor=n,px=[x+w/2,y+h/2],world_m=[round(q,6) for q in project(fs[f-1]['cam'],x+w/2,y+h/2)]) for n,x,y,w,h in fs[f-1]['boxes']]) for i,f in enumerate(positions)]))
    dump(work/'Auflage.json',dict(legend='X and Y in UHD pixels, top left origin. Floor Z=0 in local model space. Sample points represent visible contact areas prior to occlusion. Do not bind a moving camera to these screen points.', threshold=128, static_per_shot=byshot,
      actors={n.title():dict(pose=weights[n],original_px=geometry(n)[:2],bounds_left_top_right_bottom_px=geometry(n)[2:6],points=[dict(region=label,x_from=a,x_until=z,sample_x=x+.5,sample_y=y) for label,a,z,x,y in geometry(n)[-1]]) for n in zones}))
    (work/'Liesmich.txt').write_text('''GRADECREW  /  ICH ÜBERNEHME.  /  REGIE V3.1
GC-DESIGN-05 · 15. Dezember 2026 · Vorproduktion

Das Paket enthält Planungsdaten für die spätere Blender-Produktion. Es ist kein Film und enthält keine ausführbaren Skripte oder fertigen 3D-Modelle.

Regie.json ist die zusammenhängende maschinenlesbare Fassung mit allen 40 Sekunden, 1200 Einzelbildern, 8 Szenen, Kamerakurven, Tonereignissen und Sprechgesten. Die Reihenfolge und Einheiten der Felder sind dort unter units verzeichnet. Raumplan.json ergänzt Bühnenaufbau und Referenzpunkte. Die Werte der Diagramme liegen in der Fokusebene. Das Bildziel ist der Anker in UHD. Für räumlich versetzte Oberflächen und einzelne Gliedmaßen die Position entlang des Sehstrahls weiterführen.

Bildplan.csv enthält eine Zeile pro Bild. Bildanker.csv liefert mehrere Flächen je Bild. Sie können sich gegenseitig verdecken. Negative Werte kennzeichnen den Bildrand. Ton.csv enthält Sprechgruppen, geplante Geräusche und die Musikregie. Alle Tabellen sind UTF-8 mit BOM, Semikolon als Trennzeichen und Dezimalpunkt. Die F-Nummer beginnt bei 1. t in Sekunden = (F − 1) / 30. Das letzte Bild beginnt bei 39,9667 s und endet bei 40,0000 s. Timecode HH:MM:SS:FF ist nullbasiert.

Sprechzeiten.srt ist die vorläufige Untertitelspur zum Probesprechen. Zuerst aufnehmen, dann die Mundformen und endgültigen Untertitel an die echte Tonspur anpassen. „Die Übergabe“ ist als separate Musikprobe vorgesehen. Fis – A – E bilden das Leitmotiv über leisen Streichern, gezupften Saiten und trockenem Puls. F1172 bis F1200 bleiben still, einschließlich aller Hallfahnen. Die Regie führt die Sprecherbilder im Kontext der Live-Präsentation mit Martin links aus Publikumssicht.

Boden.csv liefert pro sichtbarer Figur die geplanten Kontaktpunkte inklusive der später von Karten verdeckten Teile. Auflage.json enthält die Zuordnung zu den Originalmotiven und die Koordinaten pro Einstellung. X und Y kennzeichnen jeweils den tiefsten Punkt eines untersuchten Bereichs. Die Suchbreite bezeichnet den untersuchten Ausschnitt. Die Koordinaten sind in den Zeichnungen fixiert. Im bewegten 3D-Bild die Kontakte in der lokalen Bodenebene verankern und die Projektion mit der Kamera neu bestimmen. Fersen und Becken bleiben bei Coco unten, Remy sitzt hinter der Maschine. Emmi und Wilma stehen.

Der Ordner Tafeln enthält 40 Bildbeispiele in 1440 × 810. Der Name nennt die Startsekunde und die genaue Referenzbildnummer. Originalmotive dienen der Identität, die Gesten sind als Spielanweisungen separat beschrieben. Die Tafeln legen die Komposition fest. Für die spätere 4K-Animation neue dreidimensionale Posen und hochwertige Oberflächentexturen verwenden. Kontrolle.json dokumentiert den geprüften Planumfang.

Gelenke sind relative Zielwinkel für das künftige Rig. Die Schulteröffnung bezieht sich bei Coco auf den zur Handlung gerichteten Flügel, bei Remy auf das vorlaufende Vorderbein, bei Emmi auf die Stiftpfote und bei Wilma auf die Stiftschwinge. Fünf Segmente formen Remys Rüssel. Der Parameter für die Spitze summiert die letzten beiden Biegungen. Bei der Schlussgruppe ist Coco die Hauptfigur. Ein leeres Feld bedeutet, dass dafür kein Wert vorgegeben ist. Angaben mit der endgültigen Anatomie am Kontakt nachjustieren.

Vor dem Dreh die Bedienansichten am verwendeten Gerät prüfen. Die gezeigten Aufgaben sind inszenierte, fiktive Beispiele aus mehreren Fächern. Kein Produktions- oder Gerätetest. Das vorherige Video und das alte Notizstudio bleiben erhalten.
''')
    z=out/'GradeCrew-Produktionsdaten.zip'
    with zipfile.ZipFile(z,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=7) as h:
        for n in ('Liesmich.txt','Regie.json','Raumplan.json','Ton.csv','Bildplan.csv','Bildanker.csv','Sprechzeiten.srt','Kontrolle.json','Auflage.json','Boden.csv'):
            h.write(work/n,n)
        for q in data['seconds']:
            h.write(work/('%02d.jpg'%q['sec']),'Tafeln/%02ds_F%04d.jpg'%(q['sec'],q['ref']))
    with zipfile.ZipFile(z) as h:assert h.testzip() is None and len(h.namelist())==50
if __name__=='__main__':check()
