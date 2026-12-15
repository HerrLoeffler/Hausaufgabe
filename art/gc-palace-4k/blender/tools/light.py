from pathlib import Path
import bpy,math,traceback,time
out=Path(__file__).resolve().parents[1]
try:
    s=bpy.data.scenes["GC Glasshouse"]
    bpy.context.window.scene=s
    s.objects['Glazed canopy'].hide_render=True
    s.objects['Glazed canopy'].hide_set(True)
    sh=s.display.shading
    sh.shadow_intensity=.18
    sh.show_cavity=False
    sh.show_specular_highlight=False
    opts=[i.name for i in bpy.context.preferences.studio_lights if i.type=='STUDIO']
    (out/'studio.txt').write_text(str(opts))
    if 'paint.sl' in opts:sh.studio_light='paint.sl'
    s.view_settings.exposure=.46
    s.world.color=(.36,.61,.705)
    plane=s.objects['GradeCrew • paper plane']
    plane.scale=(.68,.75,.78)
    for m in plane.data.materials:
        m.diffuse_color=(1,.085,.021,1) if m.name.startswith('Coral') else (1,.39,.16,1)
    for o in s.objects:
        if o.type=='FONT' or (o.type=='MESH' and any(o.name.startswith(n) for n in ['GradeCrew','Remy','Live','Wilma']) and o!=plane):
            y=o.location.y if o.type=='FONT' else o.data.vertices[0].co.y
            j=round(y/12)
            if j:
                z=o.location.z
                for f,delta in [(1,5.5),(j*96-24,5.5),(j*96+1,0)]:
                    o.location.z=z+delta
                    o.keyframe_insert(data_path='location',frame=f)
    for frame in (1,49,83,106,442):
        s.frame_set(frame)
        s.render.resolution_percentage=30
        s.render.filepath=str(out/('look%d.jpg'%frame))
        bpy.ops.render.render(write_still=True,scene=s.name)
    s.frame_set(1)
    s.render.resolution_percentage=100
    s.render.filepath=str(out/'frames'/'GC-')
    bpy.data.libraries.write(str(out/'GradeCrew-4K.blend'),{s},fake_user=True,compress=True)
except Exception:
    (out/'light-issue.txt').write_text(traceback.format_exc())
    raise
