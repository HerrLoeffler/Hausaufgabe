"""Embed the original soundtrack and store a portable copy of just this scene."""
import bpy,traceback
from pathlib import Path
out=Path(__file__).resolve().parents[1]
try:
    s=bpy.data.scenes['GC Glasshouse']
    assert not bpy.app.is_job_running('RENDER')
    s.frame_set(1)
    s.render.filepath='//frames/GC-'
    s.render.use_overwrite=True
    s.render.use_sequencer=False
    seq=s.sequence_editor_create()
    a=seq.strips.new_sound('Glass & Ink',str(out.parent/'audio'/'score.wav'),channel=1,frame_start=1)
    a.sound.pack()
    assert a.sound.packed_file
    a.sound.filepath='//GlassAndInk.wav'
    s['Musik']='Glass & Ink · 48 kHz · Stereo'
    s['Dauer']='20 s · 24 fps · 3840 × 2160'
    s['Montage']='Szenenbilder mit Workbench rendern. Die Musik ist für die Vorschau eingebettet. Die MP4 enthält zusätzlich die Farbkorrektur.'
    if hasattr(s,"use_audio"):s.use_audio=True
    bpy.data.libraries.write(str(out/'GradeCrew-4K-Reise.blend'),{s},fake_user=True,compress=True)
    (out/'portable.txt').write_text(str((s.name,len(s.objects),s.camera.name,a.frame_final_duration,a.sound.packed_file.size,s.render.filepath)))
except Exception:
    (out/'portable-issue.txt').write_text(traceback.format_exc())
    raise
