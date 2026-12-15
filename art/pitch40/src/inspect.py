"""Re-read packed Blender data in isolation and render two frames from the copy."""
import bpy,json,datetime
from pathlib import Path
root=Path(__file__).resolve().parents[1]
assert not bpy.app.is_job_running('RENDER')
path=root/'film'/'GradeCrew-Pitch-V2.blend'
old=bpy.context.window.scene
with bpy.data.libraries.load(str(path), link=False) as (src,dst):
    assert len(src.scenes)==1
    dst.scenes=src.scenes
new=dst.scenes[0]
ims={n.image for o in new.objects for m in o.material_slots if m.material and m.material.use_nodes for n in m.material.node_tree.nodes if n.type=='TEX_IMAGE'}
snd=list(new.sequence_editor.strips)[0].sound
report={'scene':new.name,'items':len(new.objects),'textures':len(ims),'missing':[a.name for a in ims if not a.packed_file],'audio_bytes':snd.packed_file.size,'fps':new.render.fps,'first':new.frame_start,'last':new.frame_end,'timeline_markers':[m.name for m in new.timeline_markers]}
(root/'proof'/'reopen.json').write_text(json.dumps(report,indent=2))
assert not report['missing'] and report['audio_bytes']>5000000 and len(new.objects)==len(old.objects)
try:
    bpy.context.window.scene=new
    for frame in [55,346,749,855,1069,1169]:
        new.render.resolution_percentage=25;new.frame_set(frame)
        new.render.filepath=str(root/'proof'/('packed-%d.jpg'%frame))
        bpy.ops.render.render(write_still=True,scene=new.name)
finally:
    bpy.context.window.scene=old
    bpy.data.scenes.remove(new)
    old.frame_set(346)
