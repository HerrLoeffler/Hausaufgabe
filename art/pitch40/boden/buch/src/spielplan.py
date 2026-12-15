"""Planwinkel in der Kameraebene. Auf das spätere Rig übertragen, dann Kontakt und Silhouetten prüfen."""
from boards import *
# f, Kopf horizontal +nach rechts, vertikal +hinunter, Neigung +Uhrzeigersinn, Augen relativ, oberer Flügel/Pfote, Ellbogen, Ohr/Federn, Brustvorlage, Maßen s. Buch.
K={
1:[(1,-19,1,-3,-5,0,9,10,1,1),(6,-19,1,-3,-5,0,9,10,1,0),(13,-19,6,-3,-5,-2,10,10,0,3),(23,-18,0,-1,-5,0,11,12,1,1),(30,-17,0,-1,8,1,12,12,1,1),(37,0,0,0,0,0,14,15,0,1),(55,0,0,-2,0,0,53,24,2,2),(61,1,1,0,12,5,50,27,1,3),(67,10,4,4,9,2,66,34,-1,5),(76,16,5,3,7,-1,49,22,1,6),(83,17,3,3,11,-5,47,19,1,5),(92,21,0,4,6,0,41,38,2,4),(103,23,1,3,6,0,78,11,-4,11),(114,22,1,1,7,0,54,23,2,7),(120,21,1,1,7,0,52,22,1,6)],
2:[(121,-22,-6,4,-10,3,21,23,-4,4),(127,-16,-1,3,-6,3,23,29,-1,8),(136,-11,8,1,-3,6,25,31,9,3),(148,-16,10,1,-8,3,24,26,2,6),(157,-19,6,-3,-6,-3,22,23,-1,7),(165,-21,1,-4,-7,-1,31,30,1,5),(181,-11,10,1,-1,6,19,22,2,6),(188,-9,10,2,3,5,24,27,2,7),(197,-15,2,-4,-8,-2,21,29,6,3),(208,-20,1,-4,-3,0,19,26,10,2),(216,-14,8,-2,8,7,16,24,4,4),(224,-14,8,-2,-5,6,16,24,4,4),(232,-13,10,-1,-1,4,15,22,0,6),(241,-10,7,1,-6,-8,19,24,-3,4),(257,-16,-9,-3,-6,-4,16,21,-7,-1),(270,-19,-10,-2,-8,-3,16,21,2,-2)],
4:[(421,-22,-5,-4,-7,-3,61,24,4,4),(435,-20,-3,-5,-6,3,53,29,8,5),(451,-18,5,-2,-8,-1,58,27,4,6),(462,-16,9,2,-6,3,49,20,3,6),(470,-14,11,3,-6,7,35,34,2,6),(481,-20,3,-3,-9,-2,54,30,5,7),(491,-22,2,-5,-5,0,62,18,3,9),(499,-12,1,1,-4,1,47,28,-1,6),(511,-7,3,2,-10,1,21,49,4,3),(527,-16,3,0,-6,2,18,44,2,2),(541,-14,1,-3,-4,0,18,43,4,2),(552,-13,7,0,-6,6,18,43,3,3),(566,-14,9,2,-5,3,16,42,1,5),(579,-15,3,4,-5,1,20,36,-4,10),(592,-16,1,1,-5,-2,15,23,2,5),(600,-14,0,1,-3,-1,16,22,1,4)],
7:[(931,-12,1,-2,-1,0,24,33,1,1),(944,-24,-4,-4,-2,0,38,29,2,3),(957,-22,-2,-2,-1,1,40,29,1,3),(966,-24,7,-1,0,0,35,35,0,5),(980,-16,6,0,-1,0,53,22,3,7),(996,-23,6,-2,-2,1,65,21,2,8),(1013,-14,5,2,-1,0,55,26,1,7),(1020,-15,8,2,-1,-1,41,29,0,6),(1031,-21,12,1,-1,1,33,35,2,4),(1044,-16,15,-3,-1,0,29,31,4,4),(1052,-16,15,-3,-1,0,22,38,1,4),(1068,0,0,-2,0,0,17,41,0,1),(1082,-4,4,0,-1,1,16,38,0,2),(1091,-9,8,0,-1,0,16,38,0,2),(1099,-9,13,0,-1,0,18,41,2,4),(1107,-5,0,0,-1,-1,18,40,1,1),(1110,-5,0,0,-1,-1,18,40,1,1)],
8:[(1111,-4,-8,2,1,-4,8,9,0,0),(1122,-2,0,0,2,0,10,10,1,1),(1130,0,0,0,0,0,12,11,2,2),(1138,-1,0,-1,-11,1,34,21,1,3),(1148,-15,1,-3,-7,1,69,26,-2,6),(1165,-21,0,-3,-3,0,61,19,1,3),(1172,-21,0,-3,-3,0,61,19,1,3),(1200,-21,0,-3,-3,0,61,19,1,3)]
}
TRUNK=[(121,-26,15,32),(127,-29,7,73),(134,-20,11,81),(151,-16,42,45),(158,-8,47,24),(180,6,33,31),(196,-4,22,47),(211,2,37,35),(217,11,46,16),(225,11,46,16),(229,2,49,20),(232,2,54,19),(238,1,43,26),(248,17,20,50),(270,21,16,48)]
def rig(d,ton):
    f=d['f'];s=d['scene'];d['pose']=None;d['move']=None;d['cast']=None
    d['speech']=next((q['who'] for q in ton['dialogue'] if q['start']<=f<=q['end']),None)
    beat=next((b for q in ton['dialogue'] for b in q['beats'] if b['start']<=f<=b['end']),None)
    d['beat']=beat['text'] if beat else None
    d['noise']=[e['name'] for e in ton['fx'] if e['start']<=f<=e['end']]
    if s in K:
        angles=lin(f,K[s])
        lag=lin(f-2,K[s])[7];b=d['blink']
        # Eyelid travel is distributed between upper and lower rims. Lash roots are constrained.
        res=[*angles[:7],lag,angles[8],.82*b,.18*b,0.]
        res[-1]=max(0,12*b-2*lin(f-1,K[s])[7]*b/10)
        d['pose']=[round(x,3) for x in res]
        if s==2:d['move']=[round(q,3) for q in lin(f,TRUNK)]
        if s==8:
            d['cast']={name:round(r(f,(1111,0),(1126,look),(a,look),(a+12,-18)),2) for name,a,look in [('Remy',1150,18),('Emmi',1146,12),('Wilma',1155,-9)]}
def export():
    ss=seconds();ton=load('ton.json');fs=frames();music=load('musik.json')
    for d in fs:
        d['music']=next((q['title'] for q in music['cues'] if q['start']<=d['f']<=q['end']<music['silenceFrom']),None)
    for d in fs:rig(d,ton)
    for sec in ss:
        assert sec['actor'] in ['Karte','Stift','Coco','Emmi','Remy','Wilma']
    def datauri(p):return 'data:image/'+('png' if p.suffix=='.png' else 'jpeg')+';base64,'+base64.b64encode(p.read_bytes()).decode()
    data=dict(release='V3.1',scenes=scenes,seconds=ss,frames=fs,music=music,**ton)
    data['units']=dict(ground='[actor, region, x_px, y_px, sampling_width_px] on visible alpha contour before occlusion. Contact geometry in the model is locked to the local floor, not the camera.',music='Planned section title or null for silence. No speech recording.',first=1,last=1200,fps=30,origin='UHD top left, pixels, x right y down, inclusive frames',box='label x y w h, projected layout before occlusion. Mascots registered to alpha >= 128, rounded to full pixels.',cam='X Y Z m, lens mm, focus m, fstop, roll clockwise deg. Target (0,0,1.22)m. Sensor 36 mm horizontal.',light='key fill rim in W, relative Blender starting values',pose='head_yaw_deg head_pitch_deg head_roll_deg offset_eye_yaw_deg offset_eye_pitch_deg active_limb_open_deg bend_deg secondary_lag_deg chest_lean_deg upper_lid_fraction lower_lid_fraction rim_curl_deg',move='trunk_yaw_deg trunk_pitch_deg trunk_tip_bend_deg',cast='secondary head yaw in degrees',pen='x_px y_px lift_mm',blink='0 open - 1 closed',notes='Shot specification. Not measured output. Reference drawings use static art. Retime mouth after recording.')
    assert len(fs)==1200 and len(ss)==40
    dump(work/'Regie.json',data,None)
    with (work/'Bildplan.csv').open('w',encoding='utf-8-sig',newline='') as h:
        w=csv.writer(h,delimiter=';');w.writerow(('Bild Timecode Szene Hauptmotiv KameraX_m KameraY_m KameraZ_m Brennweite_mm Fokus_m Blende Roll_grad Haupt_W Fuell_W Saum_W KopfX_grad KopfY_grad Neigung_grad AugeX_grad AugeY_grad Arm_grad Beugung_grad Saum_grad Brust_grad Oberlid Unterlid Wimper_grad RuesselX_grad RuesselY_grad Spitze_grad StiftX_px StiftY_px Hub_mm Stimme Textgruppe Geraeusch Musik').split())
        for d in fs:w.writerow([d['f'],d['tc'],d['scene'],d['actor'],*d['cam'],*d['light'],*(d['pose'] or [None]*12),*(d['move'] or [None]*3),*(d['pen'] or [None]*3),d['speech'],d['beat'],' / '.join(d['noise']),d['music']])
    with (work/'Bildanker.csv').open('w',encoding='utf-8-sig',newline='') as h:
        w=csv.writer(h,delimiter=';');w.writerow(['Bild','Objekt','X_px','Y_px','Breite_px','Hoehe_px'])
        for d in fs:
            for a in d['boxes']:w.writerow([d['f'],*a])
    with (work/'Boden.csv').open('w',encoding='utf-8-sig',newline='') as h:
        w=csv.writer(h,delimiter=';');w.writerow(['Bild','Figur','Auflage','X_px','Y_px','Suchbreite_px'])
        for d in fs:
            for a in d['ground']:w.writerow([d['f'],*a])
    with (work/'Ton.csv').open('w',encoding='utf-8-sig',newline='') as h:
        w=csv.writer(h,delimiter=';');w.writerow(['Von','Bis','Spur','Text','Anweisung','Peak_dBFS','Pan'])
        for e in sorted([[b['start'],b['end'],q['who']+(' (Off)' if q['off'] else ''),b['text'],b['pose'],'',''] for q in ton['dialogue'] for b in q['beats']]+[[q['start'],q['end'],'Foley',q['name'],q['detail'],q['peak'],q['pan']] for q in ton['fx']]+[[q['start'],q['end'],'Musik' if q['start']<1172 else 'Stille',q['title'],q['text'],'',''] for q in music['cues']]):w.writerow(e)
    if not (src/'pult.html').exists():return
    for s in ss:s['image']=datauri(work/('%02d.jpg'%s['sec']))
    template=(src/'pult.html').read_text()
    template=template.replace('const light=block(\'Licht\',scene.light);',"""if(frame.pose){
  const u=frame.pose;
  const rig=block('Figur · '+s.actor,'Planwinkel in Grad. Nach rechts und unten positiv. Der Blick ist relativ zum Kopf.');
  specGrid(rig,[['Kopf horizontal',german(u[0],2)+'°'],['Kopf vertikal',german(u[1],2)+'°'],['Neigung',german(u[2],2)+'°'],['Blick horizontal',german(u[3],2)+'°'],['Blick vertikal',german(u[4],2)+'°'],['Öffnung',german(u[5],2)+'°'],['Beugung',german(u[6],2)+'°'],['Ohr oder Federn',german(u[7],2)+'°'],['Brust',german(u[8],2)+'°'],['Oberlid',german(100*u[9],1)+' %'],['Unterlid',german(100*u[10],1)+' %'],['Lidsaum',german(u[11],2)+'°']]);
  if(frame.move)specGrid(rig,[['Rüssel seitlich',german(frame.move[0],2)+'°'],['Rüssel abwärts',german(frame.move[1],2)+'°'],['Spitze',german(frame.move[2],2)+'°']])
 }
 if(frame.pen){const styl=block('Stift · Kontakt am Glas');specGrid(styl,[['X',german(frame.pen[0],2)+' px'],['Y',german(frame.pen[1],2)+' px'],['Hub',german(frame.pen[2],2)+' mm']])}
 const light=block('Licht',scene.light);""")
    assert 'Figur · ' in template
    template=template.replace('__MARKE__',datauri(assets/'mark.png')).replace('__DATEN__',json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c'))
    (out/'GradeCrew-Regiepult.html').write_text(template)
    print(len(ss),len(fs),sum(len(d['boxes']) for d in fs),'Anker')
if __name__=='__main__':export()
