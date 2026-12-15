"""Second, independent QC pass over the finished H.264 file and its AAC track."""
from pathlib import Path
import numpy as np,av,hashlib,json,wave
from PIL import Image,ImageDraw
D=Path(__file__).resolve().parents[1]
file=D/'output'/'GradeCrew-Schulgarten-4K.mp4'
dest=D/'proof'/'qc'
shots=[1,51,132,168,304,348,481,523,691,811,906,955,1111,1201]
events={1:'Auftritt',24:'Coco',40:'Zwinkern',93:'Vorstellung',148:'Flosse',159:'Rüssel',179:'Remy',215:'Thema',248:'Klasse',285:'Entwurf',333:'Emmi',368:'Rechnung',422:'Wasser',473:'Gesichert',526:'Secure',539:'Orange',593:'Verben',612:'Blau',661:'Wortarten',732:'Punkt A',796:'Punkt B',860:'Antwort',896:'Abgabe',936:'Flügel',962:'Wilma',1035:'Hinweise',1072:'Punkte',1106:'Bestätigt',1158:'Martin',1200:'Logo'}
thumbs=Image.new('RGB',(480*5,294*6),'#0a403b')
dr=ImageDraw.Draw(thumbs)
with av.open(str(file)) as movie:
 stream=movie.streams.video[0];stream.thread_type='AUTO'
 previous=None;changes=[];luminance=[];i=0
 for frame in movie.decode(stream):
  i+=1
  assert abs(float(frame.time)-(i-1)/30)<1e-6
  y=np.frombuffer(frame.planes[0],np.uint8).reshape(-1,frame.planes[0].line_size)[:2160:8,:3840:8].astype('f')
  if previous is not None:changes.append(float(abs(y-previous).mean()))
  if i in events:
   j=list(events.keys()).index(i);x,y0=j%5*480,j//5*294
   thumbs.paste(frame.to_image().resize((480,270),Image.Resampling.LANCZOS),(x,y0))
   dr.text((x+14,y0+275),f'{i:04d}   {events[i]}',fill='#FFDF86',font_size=14)
  previous=y;luminance.append([float(y.mean()),float(y.std())])
 assert i==1200
thumbs.save(dest/'uebergaenge.jpg',quality=93)
with wave.open(str(D/'sound'/'mix.wav'),'rb') as f:
 pcm=np.frombuffer(f.readframes(f.getnframes()),'<i2').astype('f').reshape(-1,2)/32768.
with av.open(str(file)) as movie:
 audio=np.hstack([i.to_ndarray() for i in movie.decode(audio=0)]).T[:len(pcm)]
assert audio.shape==pcm.shape and audio.shape==(1920000,2)
corr=np.corrcoef(audio[:,0],pcm[:,0])[0,1]
C=np.array(changes)
skips=sorted([(j+2,round(changes[j],3)) for j in np.argsort(C)[-24:]],key=lambda t:-t[1])
print('Bildunterschiede',skips)
def conv(v):return v.item()
report={'bilder':len(luminance),'ton':len(audio),'korrelation_l':round(corr,6),
 'duplikate':np.where(C==0)[0].tolist(),'groessteWechsel':skips,
 'helligkeit':[round(min(j[0] for j in luminance),3),round(max(j[0] for j in luminance),3)],'mindestkontrast':round(min(j[1] for j in luminance),3)}
(dest/'schnitt.json').write_text(json.dumps(report,indent=2,default=conv))
print(report['korrelation_l'],len(report['duplikate']),report['helligkeit'],report['mindestkontrast'])
assert corr>.98 and report['mindestkontrast']>10 and max(C)<155
