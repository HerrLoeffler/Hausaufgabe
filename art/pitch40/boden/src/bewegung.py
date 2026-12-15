"""Eigenständige Gestenstudie. F1–120 ist keine Zeitangabe des Pitchfilms."""
import bpy, math, json, time, traceback
from mathutils import Vector
import numpy as np
from math import radians as rad
def k(o,att,frame,v):
    setattr(o,att,v)
    o.keyframe_insert(data_path=att,frame=frame,group='Spiel')
def r(o,keys):
    for frame,x,y,z in keys:k(o,'rotation_euler',frame,(rad(x),rad(y),rad(z)))
def xy(o,keys):
    for frame,x,y,z in keys:k(o,'location',frame,(x,y,z))
def spiel(s,a):
    for i,(name,j) in enumerate(a.items()):
        for side in ['L','R']:
            eye=j['Auge.'+side];lid=j['Lid.'+side]
            # Wimper und offener Bogen folgen dem Lid bis zum Schluss.
            for o in s.objects:
                if o.name.startswith((name+' · Wimper.'+side,name+' · Lidbogen.'+side)) and o.parent!=eye:
                    o.location=o.location-eye.location
                    o.parent=eye
            blink=[[22,91],[39,100],[13,76],[58]][i]
            for f in blink:
                for t,z,l in [(-3,1,.0001),(-1,.38,.0001),(0,.018,1),(1,.018,1),(3,.78,.0001),(5,1,.0001)]:
                    k(eye,'scale',f+t,(1,1,z))
                    k(lid,'scale',f+t,(l,l,l))
            # winzige Blicksprünge vor dem Kopfdrehen
            blick=[[(1,0,0),(7,0,0),(10,1,7),(28,1,7),(33,0,0),(76,0,0),(80,1,5),(100,0,0)],[(1,0,0),(9,0,0),(12,2,7),(28,2,7),(34,0,-6),(48,0,-6),(53,0,0)],[(1,0,0),(15,0,0),(18,1,-7),(47,1,-7),(51,0,0),(65,0,0),(69,1,6),(90,1,6),(93,0,0)],[(1,0,0),(39,0,0),(43,0,-6),(69,0,-6),(74,5,4),(86,5,4),(93,0,0)]][i]
            r(j['Blick.'+side],[(t,x,0,z) for t,x,z in blick])
        for frame in [1,120]:
            k(j['Auge.L'],'scale',frame,(1,1,1))
            k(j['Auge.R'],'scale',frame,(1,1,1))
        for t in range(1,122,10):
            z=math.sin((t+i*13)*2*math.pi/60)*.006
            k(j['Brust'],'scale',min(t,120),(1-z*.35,1+z*.5,1+z))
    c,e,w,m=a['Coco'],a['Emmi'],a['Wilma'],a['Remy']
    r(c['Kopf'],[(1,-2,-5,2),(11,3,-4,2),(21,-4,-1,-9),(33,-3,4,-15),(48,-3,2,-13),(58,-1,-4,0),(70,-1,-1,10),(84,1,2,13),(101,-4,-3,0),(112,-2,-5,2),(120,-2,-5,2)])
    r(c['Arm.L'],[(1,0,0,0),(12,1,-4,0),(24,10,37,8),(31,12,65,13),(39,10,53,12),(45,11,62,11),(61,2,-2,0),(69,0,0,0),(120,0,0,0)])
    r(c['Arm.R'],[(1,0,0,0),(27,-3,-5,0),(46,0,1,0),(75,6,-14,0),(86,4,-11,0),(101,0,0,0)])
    r(c['Kiefer'],[(1,0,0,0),(20,0,0,0),(24,9,0,0),(29,2,0,0),(32,7,0,0),(38,0,0,0)])
    r(e['Kopf'],[(1,-1,0,0),(12,-1,0,0),(23,-3,-7,11),(30,2,-6,9),(43,-4,-9,-9),(56,-2,0,-4),(68,-3,0,0),(99,1,-3,2),(120,-1,0,0)])
    r(e['Arm.L'],[(1,0,0,0),(27,0,0,0),(39,-6,13,12),(50,-5,9,10),(68,0,0,0)])
    r(e['Hand.L'],[(1,0,0,0),(31,0,0,0),(40,0,-9,0),(46,0,4,0),(58,0,0,0)])
    r(e['Ohr.R'],[(1,0,0,0),(15,0,0,0),(20,-6,4,1),(28,0,0,0)])
    r(e['Schwanz'],[(1,0,0,0),(30,0,7,3),(56,0,2,1),(79,0,6,2),(120,0,0,0)])
    r(m['Kopf'],[(1,-2,1,1),(19,-4,3,7),(35,-2,3,7),(46,3,-2,1),(56,-3,-3,-1),(68,0,1,0),(87,-2,2,4),(120,-2,1,1)])
    for side,sign in [('L',-1),('R',1)]:
        r(m['Ohr.'+side],[(1,0,0,0),(40,0,0,0),(51,3,4*sign,-6*sign),(60,-1,-1*sign,1*sign),(70,0,0,0)])
    r(m['Rüssel'],[(1,0,0,0),(41,0,0,0),(53,-6,-10,2),(66,0,0,0),(120,0,0,0)])
    r(m['Rüsselbogen'],[(1,0,0,0),(45,0,0,0),(56,0,-13,0),(69,0,0,0)])
    for side,t in [('L',48),('R',55)]:
        r(m['Arm.'+side],[(1,0,0,0),(t,0,0,0),(t+3,3,0,0),(t+8,0,0,0)])
    p=m['Papier'].location.copy()
    xy(m['Papier'],[(1,*p),(52,*p),(57,p.x,p.y,p.z+.031),(64,p.x,p.y,p.z+.054),(106,p.x,p.y,p.z+.054),(120,*p)])
    r(w['Kopf'],[(1,-2,-2,0),(40,-2,-2,0),(53,-2,-8,-11),(67,-2,-6,-10),(78,6,-2,5),(86,4,-2,5),(93,-3,-2,0),(99,3,0,0),(106,-3,-1,0),(120,-2,-2,0)])
    r(w['Arm.L'],[(1,0,0,0),(69,0,0,0),(76,-1,2,0),(82,2,3,0),(88,-3,-1,0),(96,0,0,0)])
    r(w['Federohren.R'],[(1,0,0,0),(88,0,0,0),(95,0,6,0),(107,0,0,0)])
    for frame,title in [(1,'Auftakt'),(17,'Coco gibt ab'),(33,'Emmi grüßt'),(48,'Remy tippt'),(72,'Wilma prüft'),(94,'Alle zurück')]:s.timeline_markers.new(title,frame=frame)
    s.frame_set(1)
def pruefen(s,a,P):
    pts={};report={'scene':s.name,'count':len(s.objects),'meshes':sum(o.type=='MESH' for o in s.objects),'rigs':{name:list(j) for name,j in a.items()},'frames':[]}
    models={n:[o for o in s.objects if o.type=='MESH' and o.name.startswith(n+' · ')] for n in a}
    for t in range(1,121):
        s.frame_set(t)
        results={}
        for name,obs in models.items():
            contacts=[];mn=999.
            for o in obs:
                mx=o.matrix_world
                if min((mx@Vector(q)).z for q in o.bound_box)>.0005:continue
                if o.name not in pts:
                    xyz=np.empty(3*len(o.data.vertices),np.float32)
                    o.data.vertices.foreach_get('co',xyz)
                    pts[o.name]=xyz.reshape(-1,3)
                z=pts[o.name]@np.array(mx[2][:3])+mx[2][3]
                mn=min(mn,float(z.min()))
                if (abs(z)<.00001).sum()>=3:contacts.append(o.name.split(' · ')[-1])
            results[name]={'ground':contacts,'minZ':round(mn,7)}
        report['frames'].append(results)
    (P/'auflage-3d.json').write_text(json.dumps(report,ensure_ascii=False,indent=1))
    s.frame_set(1)
def start(s,act,lib,P,O,log,render):
    a={n:{k:bpy.data.objects[p] for k,p in m.items()} for n,m in json.loads(s['Steuerung']).items()}
    if act=='atelier':
        spiel(s,a)
        pruefen(s,a,P)
        log('geprüft')
    if act in ('atelier','sichern'):
        s.frame_set(1)
        s.render.resolution_percentage=100
        s.render.filepath='//Frames/Ensemble-'
        s.cycles.samples=24
        out=O/'GradeCrew-Atelier-31.blend'
        bpy.data.libraries.write(str(out),{s},fake_user=True,compress=True)
        with bpy.data.libraries.load(str(out),link=False) as (src,dst):
            assert len(src.scenes)==1
            dst.scenes=src.scenes
        b=dst.scenes[0]
        try:
            d={'objects':len(b.objects),'frames':b.frame_end,'fps':b.render.fps,'engine':b.render.engine,'width':b.render.resolution_x,'height':b.render.resolution_y,'animation':sum(bool(o.animation_data and o.animation_data.action) for o in b.objects),'markers':len(b.timeline_markers)}
            assert d['objects']==len(s.objects) and d['animation']>=30
            (P/'kopie.json').write_text(json.dumps(d,indent=1))
            log('Wieder eingelesen',d)
        finally:bpy.data.scenes.remove(b)
        def naechste():
            if bpy.app.is_job_running('RENDER'):return 2.
            if not (O/'GradeCrew-Atelier-4K.jpg').exists():
                log('Kein Bild, kein automatischer Folgeschritt')
                return None
            try:
                if s.name in bpy.data.scenes and bpy.context.scene==s:
                    start(s,'spiel',lib,P,O,log,render)
                else:log('Szenenwechsel, keine automatische Vorschau')
            except Exception:log(traceback.format_exc())
            return None
        render(s,O/'GradeCrew-Atelier-4K.jpg',100,16)
        bpy.app.timers.register(naechste,first_interval=5.)
    elif act=='spiel':
        s.frame_set(1)
        s.render.resolution_percentage=50
        s.cycles.samples=4
        s.render.use_overwrite=False
        lib['ident'](s.render.image_settings,'file_format','JPEG');s.render.image_settings.quality=97
        s.render.filepath=str(P/'vorschau'/'bild-')
        log('Animation',bpy.ops.render.render('INVOKE_DEFAULT',animation=True,scene=s.name))
        def ende():
            if bpy.app.is_job_running('RENDER'):return 3.
            if s.name in bpy.data.scenes:
                s.render.resolution_percentage=100
                s.cycles.samples=24
                s.render.filepath='//Frames/Ensemble-'
                log('Vorschau beendet',len(list((P/'vorschau').glob('*.jpg'))))
            return None
        bpy.app.timers.register(ende,first_interval=5.)
