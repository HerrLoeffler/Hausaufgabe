"""View the actual full-size renderer output at original focal detail and at review size."""
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw
from itertools import chain
import json
w=Path(__file__).parent.parent
proof=w/'proof'
panels=[(48,710,1010),(188,2860,1450),(338,2770,1440),(535,2760,1500),(937,2780,1440),(1046,1500,1140)]
idx=0
sheet=Image.new('RGB',(1400,3*410),'#122149')
for f,x,y in panels:
 p=w/'frames'/('GC-%04d.jpg'%f)
 if not p.exists():continue
 full=Image.open(p)
 s=full.crop((x-350,y-205,x+350,y+205))
 sheet.paste(s,(700*(idx%2),410*(idx//2)));idx+=1
sheet.save(proof/'details.jpg',quality=96)
matches={}
for q in sorted(proof.glob('H????.jpg')):
 p=w/'frames'/('GC-'+q.name[1:])
 if not p.exists():continue
 ref=np.asarray(Image.open(q)).astype('f')
 a=Image.open(p);a.draft('RGB',(960,540))
 err=np.abs(np.asarray(a).astype('f')-ref)
 matches[q.stem]={'mean':round(float(err.mean()),3),'fraction_over_30':round(float((err>30).mean()),4)}
assert all(k['mean']<3 for k in matches.values()),matches
print(len(matches),'H-Bilder, größte mittlere Abweichung',max(k['mean'] for k in matches.values()))
(proof/'preview.json').write_text(json.dumps(matches,indent=2))
