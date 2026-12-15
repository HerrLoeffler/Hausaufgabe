import bpy,time
from pathlib import Path
root=Path(__file__).resolve().parents[1]
s=bpy.data.scenes[(root/'proof'/'scene.txt').read_text()]
assert not bpy.app.is_job_running('RENDER')
bpy.context.window.scene=s
s.render.filepath=str(root/'frames'/'GC-')
s.render.use_overwrite=False
s.render.resolution_percentage=100
bpy.ops.render.render('INVOKE_DEFAULT',animation=True,scene=s.name)
