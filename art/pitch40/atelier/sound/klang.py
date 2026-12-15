"""Instrumente und lineare Mischwerkzeuge. Abtastung mit 48 kHz, ohne Samples."""
from pathlib import Path
import numpy as np, wave, math, json, os
R = 48_000
N = 40*R
root=Path(__file__).resolve().parent
tau=math.tau
rng=np.random.default_rng(15122026)

def db(v):return 20*np.log10(np.maximum(np.abs(v),1e-10))
def vol(d):return 10**(np.array(d)*.05)
def time(d):return np.arange(int(d*R+.5))/R
def smooth(v):return .5-.5*np.cos(math.pi*np.clip(v,0,1))
def env(t,atk=.003,rel=.04):return smooth(t/atk)*smooth((t[-1]-t)/rel)
def hz(n):return 440.*(2.**((np.asarray(n)-69.)/12.))
def note(s):
 if isinstance(s,(int,float)):return s
 return 12+int(s[-1])*12+{'C':0,'C#':1,'D':2,'Eb':3,'E':4,'F':5,'F#':6,'G':7,'G#':8,'A':9,'A#':10,'Bb':10,'B':11}[s[:-1]]
def noise(t):return rng.standard_normal(len(t))
def peak(x):return np.max(np.abs(x))
def norm(x):return x/max(1e-9,peak(x))
def stereo():return np.zeros((N,2))
def put(dest,x,at,level=1.,pan=0.):
 n=round(at*R);a,b=max(0,n),min(N,n+len(x))
 if b<=a:return
 p=math.pi*(1+pan)/4
 k=level*np.array([math.cos(p), math.sin(p)])
 dest[a:b]+=x[a-n:b-n,None]*k
def curve(pts):return np.interp(np.arange(N)/R,*zip(*pts))
def filt(x,fn):
 # Smooth zero-phase anti-leakage padding.
 M=2**((len(x)+int(.11*R)-1).bit_length())
 f=np.fft.rfftfreq(M,1/R)
 return np.fft.irfft(np.fft.rfft(x,M)*fn(f),M)[:len(x)]
def bnoise(t,lo,hi,power=5):
 x=filt(noise(t),lambda f:((1+(lo/np.maximum(f,.01))**power)*(1+(f/hi)**power))**-.5)
 return x/max(1e-7,x.std())
def rms(x):return np.sqrt(np.mean(x*x))
def EQ(x,low=28,high=20000,peaks=()):
 def spec(f):
  w=np.maximum(f,.01)
  g=(1+(low/w)**6)**-.5*(1+(w/high)**6)**-.5
  for center,octave,d in peaks:g*=vol(d*np.exp(-.5*(np.log2(w/center)/octave)**2))
  return g
 if x.ndim==1:return filt(x,spec)
 return np.column_stack([filt(q,spec) for q in x.T])
def read(path):
 with wave.open(str(path),'rb') as w:
  assert w.getsampwidth()==2 and w.getframerate()==R
  x=np.frombuffer(w.readframes(-1),dtype='<i2').reshape(-1,w.getnchannels()).astype(float)/32768.
  if x.shape[1]==1:x=np.repeat(x,2,axis=1)
 return x
def write(name,x):
 assert peak(x)<1, (name,peak(x))
 with wave.open(str(root/name),'wb') as w:
  w.setparams((2,2,R,0,'NONE','NONE'))
  d=(rng.random(x.shape)-rng.random(x.shape))*(np.abs(x)>1e-8)
  w.writeframes(np.rint(x*32766.+d).astype('<i2').tobytes())
def hall(x,rt=.78,wet=.18,predelay=.018):
 # Short asymmetrical early reflections and a band-limited decaying diffuse field.
 t=time(rt*1.11);v=np.zeros_like(x)
 for j in range(2):
  nd=rng.uniform(-.0021,.0021)
  ir=bnoise(t,195,6600-j*360)*np.exp(-7.3*t/rt)*smooth((t-predelay-nd)*73)
  ir/=np.linalg.norm(ir)
  for n,a in enumerate((.28,.39,-.27,.14,-.17)):
   idx=int((predelay+.005*n+rng.uniform(.0002,.0042))*R)
   ir[idx]+=a
  L=2**(len(x)+len(ir)-2).bit_length()
  v[:,j]=np.fft.irfft(np.fft.rfft(.66*x[:,j]+.34*x[:,1-j],L)*np.fft.rfft(ir,L),L)[:len(x)]
 return x+wet*v
def loud(a):
 # ITU-R BS.1770 K-weighting, relative and absolute gates
 def K(f):
  z=np.exp(-2j*np.pi*f/R)
  s=(1.53512485958697-2.69169618940638*z+1.19839281085285*z*z)/(1-1.69065929318241*z+.73248077421585*z*z)
  r=(1-2*z+z*z)/(1-1.99004745483398*z+.99007225036621*z*z)
  return s*r
 e=sum(filt(ch,K)**2 for ch in a.T)
 E=np.lib.stride_tricks.sliding_window_view(e,19200)[::4800].mean(axis=1)
 LU=lambda v:-.691+10.*np.log10(np.maximum(v,1e-14))
 a=LU(E)>-70
 if not np.any(a):return -140.
 a&=LU(E)>LU(np.mean(E[a]))-10
 return LU(np.mean(E[a]))

def guitar(n,d=.5,mute=0.,pick=.22,det=0.):
 # Coupled transverse string modes. The pluck position suppresses individual modes.
 t=time(d+.08);f=float(hz(n+det));x=0*t
 pitch=f*(t+.00019*(1-np.exp(-65*t)))+.00042*np.sin(29.*t)
 for j in range(1,min(17,int(10000/f))):
  b=1./j**1.16*np.sin(np.pi*j*pick)
  # Air and soundboard resonances
  freq=f*j
  b*=.78+.62*np.exp(-((freq-204)/59)**2)+.55*np.exp(-((freq-411)/90)**2)+.25*np.exp(-((freq-905)/201)**2)
  b*=.62 if mute>.4 and j>6 else 1.
  ph=tau*j*pitch*np.sqrt(1+.000031*j*j)
  x+=b*np.exp(-t*(1.9+mute*10+j*(.64+.65*mute)))*np.sin(ph+.07*j)
 x*=smooth(t/.0028)
 z=time(.066)
 x[:min(len(x),len(z))]+=(.071*noise(z)*np.exp(-z*240)+.045*np.sin(tau*343*z)*np.exp(-54*z))[:min(len(x),len(z))]
 return norm(x*env(t,.00075,.072))
def bass(n,d,other=None,dead=False):
 t=time(d+.079);f=hz(n)
 delta=.0 if other is None else other-n
 ff=f*2**((.31*np.exp(-t*48)+delta*smooth((t-d+.079)/.083))/12)
 phi=tau*np.cumsum(ff)/R
 # Neck pickup with light lamp compression and finger noise
 x=(np.sin(phi)+.43*np.sin(2*phi+.21)*np.exp(-t*3)+.19*np.sin(3*phi+.13)*np.exp(-t*4)+.09*np.sin(4*phi)*np.exp(-t*21)+.063*np.sin(7*phi)*np.exp(-t*35))
 x=np.tanh(1.47*x)*np.exp(-t*(1.3+dead*13))+.014*noise(t)*np.exp(-t*223)
 return norm(x*env(t,.0033,.079))
def key(n,d,kind='felt'):
 t=time(d+.22); f=hz(n);v=tau*f*t+.006*np.sin(t*35.)
 if kind=='felt':
  # Muted reed, played behind the guitar
  x=np.sin(v+.58*np.exp(-t*8)*np.sin(v*2.002))+.13*np.sin(2*v+.13)*np.exp(-t*3.1)
  x=(x+.18*np.sin(v*1.0036))*np.exp(-t*1.6)
  x*=env(t,.018,.22)
 elif kind=='carillon':
  x=(np.sin(v)+.37*np.sin(v*2.002)*np.exp(-t*8.6)+.19*np.sin(v*3.014)*np.exp(-t*15)+.15*np.sin(v*5.42)*np.exp(-t*22))*np.exp(-t*3.04)*env(t,.003,.15)
 else:
  x=(np.sin(v+1.3*np.exp(-t*36)*np.sin(2*v))+.52*np.sin(2*v)*np.exp(-t*11)+.145*np.sin(3*v)*np.exp(-t*6))*np.exp(-t*7)*env(t,.002,.153)
 return norm(x)
def kick(a):
 t=time(.34);v=tau*(49.1*t+.029*87*(1-np.exp(-t/.029))+.00095*1600*(1-np.exp(-t/.00095)))
 x=np.tanh(1.24*np.sin(v)) * np.exp(-t*13.8)
 x+=.125*noise(t)*np.exp(-490*t)+.18*np.sin(2*v)*np.exp(-t*38)
 return norm(x*env(t,.0007,.05))
def clap(body=1.):
 t=time(.206)
 x=np.zeros_like(t);f=191+rng.uniform(-8,8)
 x+=body*(.57*np.sin(tau*(f*t+.53*(1-np.exp(-t*74))))+.28*np.sin(tau*(f*1.7)*t))*np.exp(-32*t)
 x+=.19*bnoise(t,2300,9650)*np.exp(-26*t)
 for i in [0,.0036,.0094,.0135]:
  u=t-i-rng.uniform(-.0009,.0009)
  x+=bnoise(t,830,3250)*smooth(u*2300)*np.exp(-np.maximum(u,0)*(270 if i<.013 else 23))*.30
 return norm(x*env(t,.0004,.022))
def hat(loose):
 t=time(.32 if loose else .106)
 x=bnoise(t,7200,14100,9)
 for f in [4710,5354,6552,8034,8662,12097]:x+=.135*np.sin(tau*f*rng.uniform(.994,1.006)*t)
 return norm(x*np.exp(-t*(17 if loose else rng.uniform(58,115)))*env(t,.00051,.021))
def shaker():
 t=time(.111);u=bnoise(t,4300,11200,7)
 return norm(u*np.exp(-27*t)*env(t,rng.uniform(.008,.028),.039))
def rim(n):
 t=time(.079);f=hz(n)
 x=(np.sin(tau*f*t)+.38*np.sin(tau*1.57*f*t)+.28*np.sin(tau*3.78*f*t))*np.exp(-84*t)+noise(t)*.32*np.exp(-181*t)
 return norm(x*env(t,.00055,.017))

def silk(n,d,pick=.12,det=0.):
 # Secondary steel strings. Wound overtones, asymmetric pluck and detuned decay.
 t=time(d+.124);f=float(hz(n+det));x=0*t
 pitch=f*(t+.00024*(1-np.exp(-43*t)))+.00033*np.sin(29.*t)
 j=np.arange(1,min(30,int(12300/f)))
 ratio=np.sqrt(1+.000018*j*j)
 modal=np.sin(np.pi*j*pick)*np.sin(.61*math.pi*j)*j**-.80
 base_phase=rng.uniform(-.18,.18,len(j))*(j**.38)
 for k,g,inh,p in zip(j,modal,ratio,base_phase):
  x+=g*np.exp(-t*(3.25+k**1.19*.82))*np.cos(tau*k*pitch*inh+p)
 x*=smooth(t/.0012)
 # Fingerboard sounds at release.
 z=time(.052)
 x[:len(z)]+=(.116*bnoise(z,980,8400)*np.exp(-z*157)+.108*np.sin(tau*259*z)*np.exp(-82*z))
 x[-len(z):]+=(.019*bnoise(z,1440,6720)*np.exp(-z*64))
 return norm(x*env(t,.00044,.087))
def swish(tone,d):
 t=time(d)
 x=bnoise(t,2200,14400,7)*.4
 for j in range(22):
  f=tone*rng.uniform(3.2,18.3)
  x+=np.sin(tau*f*t+rng.uniform(-2.87,2.1))*.13
 return norm(x*np.exp(-4.3*t/d)*env(t,.0033,.041))
def stereo_open(x,a):
 m=x.mean(axis=1)
 d=(x[:,0]-m)*a
 return np.stack((m+d,m-d),axis=1)
