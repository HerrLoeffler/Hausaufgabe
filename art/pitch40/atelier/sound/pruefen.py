"""Prüfung der 40 Sekunden, beider Ausspielverfahren und der Offline-Mischung."""
import json, hashlib, subprocess
from pathlib import Path
from mix import *
def decode_aac(x,rate):
 b=io.BytesIO()
 with av.open(b,'w','mp4') as f:
  s=f.add_stream('aac',rate=R);s.layout='stereo';s.bit_rate=rate
  for i in range(0,N,1600):
   a=av.AudioFrame.from_ndarray(np.ascontiguousarray(x[i:i+1600].T,dtype='f'),format='fltp',layout='stereo')
   a.sample_rate=R;a.pts=i;a.time_base=Fraction(1,R);f.mux(s.encode(a))
  f.mux(s.encode())
 b.seek(0)
 with av.open(b) as f:
  frames=list(f.decode(audio=0))
  assert len(frames)==1875
  assert all(frame.pts*frame.time_base==Fraction(j*1024,R) for j,frame in enumerate(frames))
  return np.concatenate([a.to_ndarray().T for a in frames]).astype(float)
def validate():
 reference=json.loads((root/'qc.json').read_text())
 assert reference['sha256']==hashlib.sha256((root/'mix.wav').read_bytes()).hexdigest()
 x=read(root/'mix.wav')
 assert x.shape==(N,2)
 measurements={}
 for mode,x0 in [('pcm',x),('aac160',decode_aac(x,160000)),('aac256',decode_aac(x,256000))]:
  assert x0.shape==(N,2)
  qc=meter(x0)
  qc['mono_center_stereo_lufs']=round(float(loud(np.repeat(x0.mean(axis=1)[:,None],2,axis=1))),3)
  qc['mono_delta_lu']=round(qc['mono_center_stereo_lufs']-qc['lufs'],3)
  assert abs(qc['mono_delta_lu'])<1.4
  assert -17.5<qc['lufs']<-14.5 and qc['true_peak_dbtp']<-1.0 and qc['rms_dbfs']<-12
  assert abs(qc['lufs']-reference['mix']['lufs'])<.4
  measurements[mode]=qc
 assert len(set(hashlib.sha256(x0.tobytes()).hexdigest() for x0 in np.split(read(root/'musik.wav'),15)))==15
 assert all(v>=7.4 for v in reference['words_over_background_db'].values())
 events=json.loads((root/'akzente.json').read_text())
 assert all(0<=i['at_s']<40 for i in events)
 measurements['layers']=len(events)
 measurements['score_bars']=15
 measurements['sha256']=reference['sha256']
 (root/'kontrolle.json').write_text(json.dumps(measurements,indent=2))
 print(json.dumps(measurements,indent=2))
if __name__=='__main__':validate()
