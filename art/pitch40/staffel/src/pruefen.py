"""Inspects the real animation curves in the Blender scene. Read-only."""
import bpy, json
from pathlib import Path
src=Path(__file__).parent
ns={}
exec((src/'ellbogen.py').read_text(),ns)
matrix=ns['curves_at']
s=bpy.data.scenes[(src.parent/'proof'/'scene').read_text()]
assert s['GC04'] and s.frame_end==1200
out={'sets':{},'shape_channels':sum(len(o.data.shape_keys.key_blocks)-1 for o in s.objects if o.type=='MESH' and o.data.shape_keys),'rigged_eyes':sum(' | Lid ' in o.name for o in s.objects)}
for o in s.objects:
 if 'Last geteilt' not in o:continue
 a,b=o['Last geteilt'];start=a-17
 hands=sorted([p for p in o.children if 'Doppelgriff ab Bild' in p],key=lambda t:t.name.split(' / ')[1])
 assert len(hands)==2
 ranges=[]
 for f in range(start,start+45):
  contacts=[]
  for j,hand in enumerate(hands):
   m=matrix(hand,f);ref=matrix(hand,a);error=max(abs(m[k][l]-ref[k][l]) for k in range(4) for l in range(4))
   if error<.00005:contacts.append(j)
  assert len(contacts)==1+(a<=f<=b),(f,contacts)
  if len(contacts)==2:ranges.append(f)
 assert ranges==list(range(a,b+1))
 out['sets'][o.name]={'start':start,'end':start+44,'dual_contact':[a,b],'frames':len(ranges)}
assert len(out['sets'])==4
print(out)
(src.parent/'proof'/'holds.json').write_text(json.dumps(out,indent=2,ensure_ascii=False))
