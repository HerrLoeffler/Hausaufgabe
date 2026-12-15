from pathlib import Path
import json,re,hashlib,av,base64,numpy as np,io
f=Path('../pitch-studio/film')
page=Path('finish/GradeCrew-Pitchstudio.html').read_text()
m=json.loads(Path('../pitch-studio/proof/masters.json').read_text())
def h(b):return hashlib.sha256(b).hexdigest()
for k,x in m.items():
 p=(f/k).read_bytes()
 assert len(p)==x['bytes'] and h(p)==x['sha256']
print('5 originals byte-verified')
ins=[]
for a in ('source','musicSrc'):
 b=base64.b64decode(re.search('id="'+a+'">data:video/mp4;base64,([^<]+)<',page)[1],validate=True)
 assert b==(Path('finish/Deck-HD.mp4') if a=='source' else Path('../pitch-studio/film-musik/GradeCrew-Web.mp4')).read_bytes()
 ins.append((a,b))
for k in ('GradeCrew-Deck-4K.mp4','GradeCrew-Pitch-Musik-4K.mp4'):
 ins.append((k,((Path('finish') if 'Deck' in k else f)/k).read_bytes()))
proof={}
for title,b in ins:
 c=av.open(io.BytesIO(b));v=c.streams.video[0]; a=c.streams.audio[0]
 assert v.average_rate==30 and v.frames==900 and v.duration*v.time_base==a.duration*a.time_base==30
 assert a.sample_rate==48000 and a.channels==2
 assert v.width==(3840 if title.endswith('mp4') else 1920) and v.height*16==v.width*9
 v.thread_type='AUTO';n=0;z=0; peak=0;dg=hashlib.sha256()
 for p in c.demux():
  if p.stream==v:dg.update(bytes(p))
  for d in p.decode():
   if p.stream==v:
    assert abs(d.time-n/30)<.00001
    n+=1
   else:
    arr=d.to_ndarray();z+=d.samples;peak=max(peak,float(abs(arr).max()))
 assert n==900 and 1440000<=z<=1441024 and 0.1<peak<1
 proof[title]=dict(resolution=[v.width,v.height],codec=v.codec_context.name,count=n,seconds=float(v.duration*v.time_base),fps=30,rate=a.sample_rate,audio=a.codec_context.name,channels=a.channels,peak=round(20*np.log10(peak),3),frames_sha=dg.hexdigest(),sha=h(b))
 print(title,proof[title],flush=True)
assert proof[ins[-1][0]]['frames_sha']==proof[ins[-2][0]]['frames_sha']
proof['Studio']={'sha':h(page.encode()),'bytes':len(page.encode())}
Path('proof/checked.json').write_text(json.dumps(proof,indent=2))
