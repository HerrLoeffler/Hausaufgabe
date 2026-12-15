from pathlib import Path
import bpy,math,traceback,time
out=Path(__file__).resolve().parents[1]
try:
    s=bpy.data.scenes["GC Glasshouse"]
    bpy.context.window.scene=s
    plane=s.objects['GradeCrew • paper plane']
    s.frame_set(1)
    for o in list(s.objects):
        if o.type=='FONT':
            old=o.data.body
            o.data.body={'PROBE ERSTELLEN':'AUFGABE ERSTELLEN    /    25 % VON 80 €','KLASSE 7a':'KLASSE 7a    /    24 VON 24 ABGEGEBEN','KORREKTUR':'KORREKTURVORSCHLAG    /    20 €    /    2 PUNKTE','GRADECREW.DE':'DU ENTSCHEIDEST.    /    GRADECREW.DE'}.get(old,old)
            if len(o.data.body)>32:o.data.size=.228
        if o.type=='FONT' or (o.type=='MESH' and any(o.name.startswith(n) for n in ['GradeCrew','Remy','Live','Wilma']) and o!=plane):
            y=o.location.y if o.type=='FONT' else o.data.vertices[0].co.y
            j=round(y/12)
            if j:
                z=o.location.z-5.5
                o.animation_data_clear()
                for f,delta in [(1,55),(j*96-34,55),(j*96-23,14),(j*96-13,2.8),(j*96,0)]:
                    o.location.z=z+delta
                    o.keyframe_insert(data_path='location',frame=f)
    # A closed garden vista at the far end of the nave.
    for k in range(4):
        v=[]
        for i in range(101):
            x=i-50
            h=1.7+1.38*k+1.13*math.cos(x*.19+2*k)+.35*math.sin(x*.58+k)
            v.extend([(x,69+4*k,-3),(x,69+4*k,h)])
        m=bpy.data.meshes.new("Garden")
        m.from_pydata(v,[],[(i,i+1,i+3,i+2) for i in range(0,200,2)])
        m.materials.append(bpy.data.materials.get(['Emerald','Sage','Mint','Sea glass'][k]))
        s.collection.objects.link(bpy.data.objects.new('Garden',m))
    for f in range(1,481):
        s.frame_set(f)
        t=(f-1)/24
        u=t%4
        y=12*int(t/4)-11.6+1.36*u+6.56*(1-math.cos(math.pi*min(1,max(0,(u-1.53)/2.47))))*.5 if t<16 else 36.4+2.8*(1-math.exp(-(t-16)/1.72))
        s.camera.location.y=y
        plane.location.y=y+5.65+.32*math.cos(.71*t)
        plane.location.z=2.74+.142*math.sin(2.42*t)
        for o in [plane,s.camera]:o.keyframe_insert(data_path='location',frame=f)
    s.frame_set(1)
    s.render.resolution_percentage=100
    s.render.filepath=str(out/'frames'/'GC-')
    s.render.use_overwrite=False
    s.render.use_placeholder=False
    bpy.data.libraries.write(str(out/'GradeCrew-Reise.blend'),{s},fake_user=True,compress=True)
    (out/'film-start.txt').write_text(str((time.time(),len(s.objects),s.render.engine,s.display.render_aa)))
    bpy.ops.render.render('INVOKE_DEFAULT',animation=True,scene=s.name)
except Exception:
    (out/'film-issue.txt').write_text(traceback.format_exc())
    raise
