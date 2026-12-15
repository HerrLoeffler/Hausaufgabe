"""Aufbau in einer NEUEN Szene der laufenden Blender-App. Kein Zurücksetzen."""
from pathlib import Path
import bpy,math,runpy,traceback,json,time
from mathutils import Vector
D=Path(__file__).resolve().parent
W=D.parent
P=W/'proof';O=W/'output'
P.mkdir(exist_ok=True);O.mkdir(exist_ok=True)
def log(*l):
    with open(P/'atelier.log','a') as f:print(time.strftime('%H:%M:%S'),*l,file=f)
def mod(name):return runpy.run_path(str(D/(name+'.py')))
def show(s):
    if bpy.context.window:bpy.context.window.scene=s
def studio(s):
    def add(name,data,xyz,aim=None):
        obj=bpy.data.objects.new(name,data)
        obj.location=xyz
        s.collection.objects.link(obj)
        if aim:obj.rotation_euler=(Vector(aim)-Vector(xyz)).to_track_quat('-Z','Y').to_euler()
        return obj
    def lamp(name,p,aim,energy,size,tint):
        l=bpy.data.lights.new(name,'AREA');l.energy=energy;l.size=size;l.color=tint
        add(name,l,p,aim)
    s.world=bpy.data.worlds.new("GC31 • Dämmerung")
    s.world.color=(.075,.115,.18)
    cam=add('GC31 • Ensemble',bpy.data.cameras.new("Portrait 58"),(-.14,-13.7,3.1),(-.14,-.03,.97))
    cam.data.lens=60;cam.data.sensor_width=36
    s.camera=cam
    mesh=bpy.data.meshes.new("Kehle")
    profile=[(-26,0),(2,0)]+[(2+3*math.sin(math.pi*i/64),3-3*math.cos(math.pi*i/64)) for i in range(1,33)]+[(5,20)]
    mesh.from_pydata([(x,y,z) for y,z in profile for x in (-30,30)],[],[(i,i+1,i+3,i+2) for i in range(0,2*len(profile)-2,2)])
    mesh.materials.append(lib['stoff']('#153357','paper'))
    for p in mesh.polygons:p.use_smooth=True
    add('GC31 • Boden und Rückwand',mesh,(0,0,0))
    lamp('01 • Hauptlicht',(-3.4,-4.8,6),(0,0,.91),670,4.2,(1,.87,.74))
    lamp('02 • Aufhellung',(4.2,-4,3.6),(.6,0,1.1),410,4.6,(.75,.88,1))
    lamp('03 • Kante',(.25,1.8,4.3),(0,-.65,1.23),680,3.3,(.8,.89,1))
    lamp('04 • Hintergrund',(-3,1.8,2.1),(-3,5,1.77),330,3.1,(.2,.83,1))
    lamp('05 • Abendlicht',(3.7,2,1.75),(3.1,5,1.86),165,2.3,(.63,.32,1))
    try:s.render.engine='CYCLES'
    except TypeError:log('engine',s.render.engine);raise
    s.cycles.samples=6;s.cycles.use_denoising=True
    s.cycles.max_bounces=4;s.cycles.diffuse_bounces=2
    s.render.fps=30;s.render.fps_base=1.
    s.render.resolution_x=3840;s.render.resolution_y=2160
    s.frame_start=1;s.frame_end=120
    s.view_settings.exposure=-.08
    try:s.view_settings.view_transform='AgX';s.view_settings.look='AgX - Medium High Contrast'
    except TypeError:pass
def build():
    s=bpy.data.scenes.new("GradeCrew • Atelier 03.1")
    studio(s)
    actors={}
    for name,x in [('Remy',-2.835),('Emmi',-.67),('Coco',1.08),('Wilma',2.815)]:
        m=lib['Modell'](s,name,x)
        mod(name.lower())['build'](m)
        actors[name]=m
        log(name,len(m.j),len(m.parts))
    s['GC31']=True
    s['Regie']='Eigenständige Bewegungsstudie 4 s • Die Übergabe • 30 B/s'
    s['Steuerung']=json.dumps({n:{k:o.name for k,o in m.j.items()} for n,m in actors.items()},ensure_ascii=False)
    (P/'scene').write_text(s.name)
    show(s)
    s.frame_set(1)
    return s
def render(s,path,percent,samples):
    s.render.resolution_percentage=percent
    s.cycles.samples=samples
    lib['ident'](s.render.image_settings,'file_format','JPEG');s.render.image_settings.quality=97
    s.render.filepath=str(path)
    log('Render',path,percent,samples)
    log(bpy.ops.render.render('INVOKE_DEFAULT',write_still=True,scene=s.name))
def main():
    job=(P/'auftrag').read_text().strip()
    if (P/'letzter').exists() and (P/'letzter').read_text()==job:
        log('bereits gestartet',job);return
    if bpy.app.is_job_running('RENDER'):log('Rendering läuft');return
    (P/'letzter').write_text(job)
    log('Auftrag',job)
    act,token=job.split()
    if act in ('bau','atelier'):s=build()
    else:
        s=bpy.data.scenes[(P/'scene').read_text()]
        assert s['GC31']
        show(s)
    if act in ('bau','probe'):render(s,P/('ansicht'+token+'.jpg'),35,5)
    elif act=='foto':render(s,O/'GradeCrew-Atelier-4K.jpg',100,16)
    else:mod("bewegung")['start'](s,act,lib,P,O,log,render)
try:
    lib=mod('teile')
    main()
except Exception:
    log(traceback.format_exc());raise
