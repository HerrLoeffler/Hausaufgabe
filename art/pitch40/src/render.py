"""Store the portable Blender project and render at native resolution in the current UI session."""
import bpy, time, json
from pathlib import Path
root=Path(__file__).resolve().parents[1]
s=bpy.data.scenes[(root/'proof'/'scene.txt').read_text()]
assert not bpy.app.is_job_running('RENDER')
assert s.render.engine=='BLENDER_WORKBENCH'
bpy.context.window.scene=s
s.frame_set(1)
s.render.filepath='//frames/GC-'
s.render.resolution_percentage=100
s.render.use_overwrite=False
s.render.use_sequencer=False
if not s.sequence_editor:
    seq=s.sequence_editor_create()
    track=seq.strips.new_sound('GradeCrew • Schulglocke + Crew',str(root/'mix'/'GradeCrew-Stimmen.wav'),channel=1,frame_start=1)
    track.sound.pack()
    assert track.sound.packed_file
    track.sound.filepath='//GradeCrew-Stimmen.wav'
    if hasattr(s,'use_audio'):s.use_audio=True
for ob in s.objects:
    for m in ob.material_slots:
        mat=m.material
        if not mat or not mat.use_nodes:continue
        for n in mat.node_tree.nodes:
            if n.type=='TEX_IMAGE':
                im=n.image
                if not im.packed_file:im.pack()
                assert im.packed_file
                im.filepath='//textures/'+im.name
s['Konzept']='Ein Lerncheck, vom Entwurf bis zur Entscheidung der Lehrkraft. Visualisierte Demo, fiktive Daten.'
s['Ausgabe']='3840 × 2160 / 30 Bilder pro Sekunde / 1200 Bilder. Zwölf Kapitel über Timeline-Marker. Stimmen und Titelmusik eingebettet.'
s['Montage']='Workbench mit Texturen. Geometrie, Kamera, Eingaben und 3D-Modelle sind animiert. Filmton im Videoeditor, für die Bildsequenz deaktiviert.'
copy=root/'film'/'GradeCrew-Pitch-V2.blend'
bpy.data.libraries.write(str(copy),{s},fake_user=True,compress=True)
s.render.filepath=str(root/'frames'/'GC-')
(root/'proof'/'render.json').write_text(json.dumps({'scene':s.name,'resolution':[s.render.resolution_x,s.render.resolution_y],'start':time.time(),'engine':s.render.engine,'build':bpy.app.version_string,'objects':len(s.objects),'source_bytes':copy.stat().st_size}))
if 'render' in args[1:]:
    bpy.ops.render.render('INVOKE_DEFAULT',animation=True,scene=s.name)
