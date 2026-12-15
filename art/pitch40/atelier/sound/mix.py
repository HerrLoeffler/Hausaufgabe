"""GradeCrew · Sprachfassung. Build in sound/ after sonnenlauf.py and foley.py."""
from klang import *
import hashlib,io,av
from fractions import Fraction

def true_peak(x):
 # Four phases of a band-limited interpolator, 48 taps per fractional phase.
 n=np.arange(-24,24)
 peaks=[peak(x)]
 for k in (.25,.5,.75):
  r=np.sinc(n+k)*np.kaiser(48,9)
  r/=r.sum()
  for q in x.T:peaks.append(peak(np.convolve(q,r,mode='same')))
 return float(max(peaks))
def meter(x):
 return {k:round(float(v),3) for k,v in [
  ('duration_s',len(x)/R),('lufs',loud(x)),('peak_dbfs',db(peak(x))),('true_peak_dbtp',db(true_peak(x))),('rms_dbfs',db(rms(x))),('correlation',np.corrcoef(x.T)[0,1])]}
def normLU(x,d):return x*vol(d-loud(x))
def avg(x,n):
 t=np.cumsum(np.pad(x,(n+1,n),mode='edge'))
 return (t[2*n+1:]-t[:-2*n-1])/(2*n+1)
def limiter(x,ceiling=-1.98):
 # Stereo-linked soft peak controller with lookahead. No hard clip.
 sm=np.max(abs(x),axis=1)
 blocks=sm.reshape((-1,48)).max(axis=1)
 env=np.pad(blocks,(68,12),mode='edge')
 capture=np.lib.stride_tricks.sliding_window_view(env,81)
 weight=np.r_[np.linspace(.57,.98,61)**1.4,np.ones(20)]
 d=db(np.max(capture*weight,axis=1))-ceiling
 # Five dB knee
 ratio=np.where(d>2.5,d,np.maximum(0,d+2.5)**2/10)
 gain=avg(avg(np.repeat(ratio,48),168),98)
 return x*vol(-gain[:,None]),float(np.max(gain))
def aac(x):
 b=io.BytesIO()
 with av.open(b,'w','mp4') as f:
  s=f.add_stream('aac',rate=R);s.layout='stereo';s.bit_rate=256000
  for i in range(0,N,1600):
   a=av.AudioFrame.from_ndarray(np.ascontiguousarray(x[i:i+1600].T,dtype='f'),format='fltp',layout='stereo')
   a.sample_rate=R;a.pts=i;a.time_base=Fraction(1,R)
   f.mux(s.encode(a))
  f.mux(s.encode())
 b.seek(0)
 with av.open(b) as f:return np.concatenate([a.to_ndarray().T for a in f.decode(audio=0)])[:N].astype(float)
def mix():
 raw=read(root.parent/'voices'/'dialog.wav')
 assert raw.shape==(N,2)
 voice=normLU(hall(raw,.36,.052),-15.35)
 # Non-uniform breathing spaces keep a phrase from triggering one duck per syllable.
 points=[(0,-2.5),(.185,-7.95),(1.6,-7.5),(1.84,-7.32),(2.03,-7.9),(5.09,-7.82),(5.39,-5.01),(5.58,-7.74),(9.25,-8.25),(9.75,-1.82),(10.23,-1.38),(10.66,-9.6),(11.77,-9.35),(12.,-8.52),(12.16,-9.33),(14.89,-9.57),(15.46,-1.5),(16.,-.54),(17.2,.06),(20.33,.16),(23.1,-.38),(24.14,.11),(26.53,-.42),(27.1,-.94),(28.4,-1.01),(29.12,-6.8),(31.1,-6.88),(31.32,-5.72),(31.57,-7.45),(33.71,-7.52),(34.07,-1.73),(35.2,-1.06),(36.55,-.16),(37.40,-1.77),(37.71,-6.46),(39.11,-5.83),(39.49,-1.33),(39.72,0),(40,0)]
 gain=curve(points)*.80
 naked=read(root/'musik.wav')
 cushion=EQ(naked,low=28,high=20000,peaks=[(1390,1.02,-2.4),(440,.87,-.82)])
 p=np.minimum(1,np.maximum(0,-gain*.114))[:,None]
 bed=(p*cushion+(1-p)*naked)*vol(gain[:,None])*vol(-17.70-loud(naked))
 foley=read(root/'geraeusche.wav')
 fx=foley*vol(7.7+gain[:,None]*.32)
 pre=voice+bed+fx
 go=-15.7
 master=normLU(pre,go)
 master,reduction=limiter(master)
 tp=true_peak(master)
 if db(tp)>-1.6:master*=vol(-1.6-db(tp))
 master[-int(R*.09):]*=smooth(np.linspace(1.,0.,int(R*.09)))[:,None]
 write('mix.wav',master)
 output=read(root/'mix.wav')
 assert output.shape==(N,2)
 report={'dialog':meter(voice),'musik':meter(bed),'fx':meter(fx),'mix':meter(output),'aac_256':meter(aac(output)),'max_gain_reduction_db':round(reduction,3),'sample_rate_hz':R,'samples_per_channel':len(output)}
 report['words_over_background_db']={}
 for a,b in [(.24,1.66),(1.94,5.21),(5.60,6.37),(6.6,9.43),(10.75,11.67),(12.15,14.92),(29.16,31.08),(31.60,33.73),(37.72,39.50)]:
  i=slice(round(a*R),round(b*R))
  report['words_over_background_db'][str(a)]=round(float(loud(voice[i])-loud(bed[i]+fx[i])),2)
 report['sha256']=hashlib.sha256((root/'mix.wav').read_bytes()).hexdigest()
 print(json.dumps(report,indent=2))
 (root/'qc.json').write_text(json.dumps(report,indent=2))
 assert report['mix']['true_peak_dbtp']<=-1 and report['aac_256']['true_peak_dbtp']<-.45
 assert min(report['words_over_background_db'].values())>6
if __name__=='__main__':mix()
