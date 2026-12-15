"""Original voice treatment from the offline GradeCrew session, refit to the 900-frame cut."""
import numpy as np, wave, hashlib, json
from pathlib import Path
SR=48000
def read(path,channels):
    with wave.open(str(path),'rb') as w:
        assert (w.getframerate(), w.getnchannels(), w.getsampwidth(),w.getcomptype()) == (SR,channels,2,'NONE')
        return np.frombuffer(w.readframes(-1),'<i2').reshape(-1,channels).astype(np.float64)/32768

def write(path,a,sr):
    with wave.open(str(path),'wb') as w:
        w.setparams((a.shape[1],2,sr,0,'NONE','not compressed'))
        assert abs(a).max()<.99999
        w.writeframes(np.rint(a*32767).astype('<i2').tobytes())

def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()
def db(x):
    return 20*np.log10(np.maximum(x,1e-12))
def amp(x):
    return 10**(x/20)
def fade(s):
    return 0.5-0.5*np.cos(np.clip(s,0,1)*np.pi)
def filt(x,fn):
    n=2**(len(x)+4096-1).bit_length()
    f=np.fft.rfftfreq(n,1/SR)
    return np.fft.irfft(np.fft.rfft(x,n)*fn(f),n)[:len(x)]
def smooth(x,w):
    n=int(round(w*SR/2))
    t=np.cumsum(np.pad(x,(n+1,n),mode='edge'))
    return (t[2*n+1:]-t[:-2*n-1])/(2*n+1)
def K(f):
    z=np.exp(-2j*np.pi*f/SR)
    h1=(1.53512485958697-2.69169618940638*z+1.19839281085285*z*z)/(1-1.69065929318241*z+.73248077421585*z*z)
    h2=(1-z)**2/(1-1.99004745483398*z+.99007225036621*z*z)
    return h1*h2
def loud(a):
    # ITU-R BS.1770 block-gated integrated loudness at 48 kHz.
    E=sum(filt(ch,K)**2 for ch in a.T)
    windows=np.lib.stride_tricks.sliding_window_view(E,19200)[::4800]
    means=windows.mean(axis=1)
    lu=lambda x:-.691+10*np.log10(np.maximum(x,1e-12))
    gate=lu(means)>=-70
    if not gate.any():return -120.
    gate&=lu(means)>=lu(means[gate].mean())-10
    return float(lu(means[gate].mean()))
def hp(f,cut):return f**2/np.sqrt(cut**4+f**4)
def band(f,center,width):
    return np.exp(-.5*(np.log2(np.maximum(f,1)/center)/width)**2)
def clean_voice(name,x,target):
    # Clean rumble and gently control sibilants and varying voice levels.
    t=np.arange(len(x))/SR
    x=x*fade(t/.005)*fade((t[-1]-t)/.014)
    x=filt(x,lambda f:hp(f,76 if name=='remy' else 91)*amp(-.95*band(f,300,.5)+.72*band(f,2300,.77)))
    if name=='emmi':x*=amp(5.5*fade((t-1.44)/.5)+1.8*fade((t-2.15)/.35))
    if name=='wilma-points':x*=amp(2*fade((t-1.3)/.6))
    bright=filt(x,lambda f:hp(f,5600))
    head=db(np.sqrt(np.maximum(0,smooth(bright**2,.025))))
    x+=bright*(amp(-smooth(np.clip((head+38)*.36,0,3.8),.016))-1)
    local=db(np.sqrt(np.maximum(0,smooth(x*x,.098))))
    x*=amp(smooth(np.clip((-27.8-local)*.44,-4,2.1),.072))
    x*=amp(target-loud(np.stack([x,x],axis=1)))
    # Catch isolated plosives, smooth look-ahead with a 90 ms tail.
    reduce=np.zeros(len(x))
    for ix in np.nonzero(np.abs(x)>.63)[0]:
        lo=max(0,ix-480); hi=min(len(x),ix+4320)
        if abs(x[ix])*amp(-reduce[ix])<=.63:continue
        region=np.arange(lo,hi)-ix
        reduce[lo:hi]=np.maximum(reduce[lo:hi],db(abs(x[ix])/.63)*fade((region+480)/430)*fade((4320-region)/4050))
    return x*amp(-reduce)
def est_peak(y):
    # Four-times oversampled peak by sinc interpolation.
    return float(max(db(np.max(np.abs(4*np.fft.irfft(np.fft.rfft(x),len(x)*4)))) for x in y.T))
def clock(s):
    sec=round(s*1000)
    return '00:00:%02d,%03d'%(sec//1000,sec%1000)
# Cue positions are clip in-points. Subtitles are derived from audible frames below.
takes = [
    ('coco-intro', .305, -15.85, 'Coco', 'Wie kann ich dir helfen?'),
    ('remy', 2.80, -15.55, 'Remy', 'Sag mir das Thema und die Klasse.\nDann legen wir los!'),
    ('emmi', 10.50, -15.95, 'Emmi', 'Diese Frage können wir\nnoch klarer machen.'),
    ('coco', 21.735, -15.85, 'Coco', 'Und wenn die Antworten da sind?'),
    ('wilma-points',24., -15.55,'Wilma','Passen die Lösungen und die Punkte?'),
]
def cut_voices(assets=Path(__file__).parent/'../../assets'):
    a=np.zeros(30*SR,'f')
    lines=[];subs=[]
    for name,start,tgt,speaker,line in takes:
        path=assets/(name+'.wav')
        x=read(path,1)[:,0]
        if name=='remy':
            # Tighten only a quiet inter-sentence gap, keep 165 ms for a natural breath.
            i,j,n=[round(SR*v) for v in (1.707,1.850,.012)]
            r=fade(np.linspace(0,1,n))
            x=np.r_[x[:i],x[i:i+n]*(1-r)+x[j:j+n]*r,x[j+n:]]
        if name=='emmi':
            x=filt(x,lambda f:amp(-1.6*band(f,4000,.68)+.58*band(f,810,.54)))
        if name.startswith('coco'):
            x=filt(x,lambda f:amp(-.74*band(f,4640,.48)+.48*band(f,680,.66)))
        v=clean_voice(name,x,tgt)
        begin=round(start*SR);stop=begin+len(v)
        a[begin:stop]+=v
        sig=np.flatnonzero(abs(v)>.0125)
        s=start+max(0,sig[0]/SR-.04)
        e=start+min(len(v)/SR,sig[-1]/SR+.095)
        subs.append(f'{len(subs)+1}\n{clock(s)} --> {clock(e)}\n{speaker} · {line}\n')
        lines.append({'speaker':speaker,'line':line.replace('\n',' '),'start':round(float(s),3),'end':round(float(e),3),'file':path.name,'SHA256':sha(path),'cue':start,'peak':float(db(abs(v).max()))})
        print(clock(s),clock(e),speaker,line.replace('\n',' '))
    Path('dialog.srt').write_text('\n'.join(subs),encoding='utf-8')
    return a,lines
if __name__=='__main__':cut_voices()
