"""GradeCrew 05. Run inside the existing Blender session. Builds a separate scene only."""
from pathlib import Path
import bpy,json,traceback,time,sys
D=Path(__file__).resolve().parent
W=D.parent
P=W/'proof'
def log(*a):
 with open(P/'render.log','a') as f:print(time.strftime('%H:%M:%S'),*a,file=f)
def build():
 ns={'__file__':str(D/'core.py')}
 for mod in ['core','stage','regie','ensemble','garten','kulisse','spiel','glas','film']:
  src=D/(mod+'.py')
  log(mod)
  exec(compile(src.read_text(),str(src),'exec'),ns)
 s=ns['s'];s['GC05']=True
 s['Schnitt']='05 · Im Schulgarten · Vier frei drehbare Gelenkmodelle, 40 Sekunden, UHD 30p'
 s['Modell']='Jedes Tier hat einen Gelenkbaum, eigene Teile und eine unabhängige Sprachkurve. Atelierlicht auf die Ruhepose gebacken.'
 s['Hinweis']='Redaktionell reduzierte Demooberflächen. 13 Kapitel auf der Zeitleiste.'
 (P/'scene').write_text(s.name)
 bpy.context.window.scene=s
 ns['view']()
 log('Erstellt',s.name,len(s.objects))
 return s
def prova(s,frames,label):
 r=s.render
 r.resolution_percentage=25
 try:
  for i in frames:
   s.frame_set(i)
   r.filepath=str(P/(label+'%04d.jpg'%i))
   bpy.ops.render.render(write_still=True,scene=s.name)
 finally:
  r.resolution_percentage=100
  s.frame_set(104)
 log('Vorschau',len(frames))
def pack(s):
 assert s['GC05']
 ims=set()
 for o in s.objects:
  for m in o.material_slots:
   mat=m.material
   if not mat or not mat.use_nodes:continue
   for a in mat.node_tree.nodes:
    if a.type=='TEX_IMAGE' and a.image:ims.add(a.image)
 for im in ims:
  if not im.packed_file:im.pack()
  assert im.packed_file
  im.filepath='//Medien/'+im.name
 seq=s.sequence_editor or s.sequence_editor_create()
 if not list(seq.strips):
  snd=seq.strips.new_sound('Die Übergabe • Crew',str(W/'sound'/'mix.wav'),channel=1,frame_start=1)
  snd.sound.pack()
  assert snd.sound.packed_file
  snd.sound.filepath='//Medien/Crew.wav'
 s.frame_set(1)
 s.render.use_overwrite=False
 s.render.use_sequencer=False
 s.render.resolution_percentage=100
 s.render.filepath='//Bilder/GC-'
 export=W/'output'/'GradeCrew-Schulgarten-4K.blend'
 bpy.data.libraries.write(str(export),{s},fake_user=True,compress=True)
 log('Pack',len(ims),export.stat().st_size)
 with bpy.data.libraries.load(str(export),link=False) as (src,dst):
  assert len(src.scenes)==1
  dst.scenes=src.scenes
 b=dst.scenes[0]
 try:
  imgs={a.image for o in b.objects for p in o.material_slots if p.material and p.material.use_nodes for a in p.material.node_tree.nodes if a.type=='TEX_IMAGE'}
  details={'scene':b.name,'objects':len(b.objects),'images':len(imgs),'unpacked':sum(1 for im in imgs if not im.packed_file),'sound':list(b.sequence_editor.strips)[0].sound.packed_file.size,'fps':b.render.fps,'range':[b.frame_start,b.frame_end],'size':[b.render.resolution_x,b.render.resolution_y],'timecodes':[m.frame for m in b.timeline_markers]}
  (P/'packed.json').write_text(json.dumps(details,indent=2))
  assert len(b.objects)==len(s.objects) and not details['unpacked'] and details['sound']>5000000 and len(imgs)==len(ims)
  log('Gelesen',details)
 finally:
  bpy.data.scenes.remove(b)
def run():
 pair=(P/'auftrag').read_text().strip()
 if bpy.app.is_job_running('RENDER'):log('busy');return
 if (P/'token').exists() and (P/'token').read_text()==pair:log('skip',pair);return
 cmd,tag,*opts=pair.split()
 (P/'token').write_text(pair)
 log(pair)
 if cmd in ['probe','neu']:s=build()
 else:
  s=bpy.data.scenes[(P/'scene').read_text()]
  assert s['GC05']
  bpy.context.window.scene=s
 if cmd in ['probe','test']:
  frames=[int(v) for v in opts] or [1,38,78,101,158,168,188,234,264,282,304,339,358,398,413,440,488,525,562,608,638,678,695,732,757,804,820,859,893]
  prova(s,frames,tag)
 if cmd in ['neu','film','pack']:pack(s)
 if cmd in ['neu','film','weiter']:
  s.frame_set(1);s.render.filepath=str(W/'frames'/'GC-')
  log('Dreh',bpy.ops.render.render('INVOKE_DEFAULT',animation=True,scene=s.name))
try:run()
except BaseException:log(traceback.format_exc());raise
