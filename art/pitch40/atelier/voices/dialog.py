"""GC-DESIGN-05 | Neun Originaleinsätze · 48 kHz, Stereo · 1 200 synchrone Kieferpositionen.
Nur lokale Sprachdateien aus dem früheren Crew-Dreh. Kein Timestretching.
Benötigt Python 3, NumPy und die ursprünglichen 44,1-kHz-Spuren.
"""
from pathlib import Path
import numpy as np
import wave, json, hashlib, sys, os
OUT=Path(__file__).resolve().parent
OLD=Path(os.environ.get("ORIG", OUT.parents[3]/"outputs/gradecrew-investment-20261019/animation-v6/audio-elevenlabs/full-dialogue-v2/individual_tracks"))
SR=48000
IN=44100
FPS=30
LENGTH=40
# Zeitfenster der Datei, Einsatz des ersten Samples, Untertitel, Kalibrierung pro Zeile.
CUES=[
 (1,'coco',0.,1.649,.11,.24,1.66,-17.35,'Hi, ich bin Coco!'),
 (2,'coco',0.,3.396,1.79,1.94,5.21,-17.25,'Ah, Remy! Schon wieder mitten in der Arbeit?'),
 (3,'remy',0.,.820,5.55,5.60,6.37,-17.45,'Na klar!'),
 (3,'remy',2.94,5.956,6.44,6.60,9.43,-17.25,'Sag mir das Thema und die Klasse. Dann legen wir los!'),
 (4,'emmi',0.,.955,10.71,10.75,11.67,-17.25,'Zeig mal her!'),
 (4,'emmi',3.611,6.426,12.001,12.15,14.92,-16.80,'Diese Frage können wir noch klarer machen.'),
 (8,'coco',0.,1.959,29.03,29.16,31.08,-17.20,'Und wenn die Antworten da sind?'),
 (9,'wilma',0.,2.351,31.54,31.60,33.73,-17.25,'Dann behalte ich die Ergebnisse im Blick.'),
 (14,'coco',0.,1.640,37.69,37.72,39.50,-17.15,'Und jetzt ist Martin dran!')]
def db(x):return 20*np.log10(np.maximum(x,1e-12))
def amp(x):return 10**(x/20)
def fade(s):return .5-.5*np.cos(np.clip(s,0,1)*np.pi)
def sha(f):return hashlib.sha256(f.read_bytes()).hexdigest()
def smooth(x,w):
    n=int(round(w*SR/2))
    t=np.cumsum(np.pad(x,(n+1,n),mode='edge'))
    return (t[2*n+1:]-t[:-2*n-1])/(2*n+1)
def K(f):
    z=np.exp(-2j*np.pi*f/SR)
    h1=(1.53512485958697-2.69169618940638*z+1.19839281085285*z*z)/(1-1.69065929318241*z+.73248077421585*z*z)
    h2=(1-z)**2/(1-1.99004745483398*z+.99007225036621*z*z)
    return h1*h2
def filt(x,fn):
    n=2**(len(x)+4096-1).bit_length()
    f=np.fft.rfftfreq(n,1/SR)
    return np.fft.irfft(np.fft.rfft(x,n)*fn(f),n)[:len(x)]
def lufs(x):
    z=filt(x,K)**2*2 # centered mono on identical L/R channels
    means=np.lib.stride_tricks.sliding_window_view(z,19200)[::4800].mean(axis=1)
    lu=lambda x:-.691+0.5*db(x)
    g=lu(means)>-70
    g&=lu(means)>lu(means[g].mean())-10
    return float(lu(means[g].mean()))
def peak(x):
    return float(db(np.max(np.abs(4*np.fft.irfft(np.fft.rfft(x),len(x)*4)))))
def hp(f,h):return f**2/np.sqrt(f**4+h**4)
def band(f,h,w):return np.exp(-.5*((np.log2(np.maximum(1,f)/h))/w)**2)
def src(x):
    # 160/147 polyphase, symmetric FIR, reflection padding, zero delay
    phases=np.arange(160)/160
    d=np.arange(-36,37)
    phase=phases[:,None]-d[None,:]
    coef=np.sinc(phase*.958)*np.maximum(0,(.5+.5*np.cos(np.pi*phase/37)))**2
    coef/=coef.sum(axis=1,keepdims=True)
    t=np.arange(round(len(x)*SR/IN))*147
    xp=np.pad(x,(36,37),'reflect')
    ix=t//160
    return sum(c[t%160]*xp[ix+k] for k,c in enumerate(coef.T))
def process(x,speaker,target,line):
    t=np.arange(len(x))/SR
    x=x*fade(t/.005)*fade((t[-1]-t)/.014)
    if line==7:x*=amp(-11*fade((t-1.855)/.046)) # keep a light final /t/
    x=filt(x,lambda f:hp(f,72 if speaker=='remy' else 88)*amp(-.50*band(f,300,.47)+.85*band(f,2010,.77)))
    if speaker=='emmi':
        x=filt(x,lambda f:amp(-1.35*band(f,7600,.81)+.7*band(f,1200,.65)))
        if line==6:x*=amp(5.2*fade((t-1.44)/.5)+1.5*fade((t-2.15)/.35))
    if speaker=='coco':x=filt(x,lambda f:amp(-.59*band(f,4100,.52)+.42*band(f,740,.7)))
    bright=filt(x,lambda f:hp(f,5500))
    head=db(np.sqrt(np.maximum(0,smooth(bright**2,.025))))
    x+=bright*(amp(-smooth(np.clip((head+38)*.36,0,3.8),.016))-1)
    local=db(np.sqrt(np.maximum(0,smooth(x*x,.098))))
    x*=amp(smooth(np.clip((-27.8-local)*.44,-4,2.1),.072))
    x*=amp(target-lufs(x))
    # soft precomputed gain rides, no hard clipping
    red=np.zeros(len(x))
    for ix in np.nonzero(np.abs(x)>.60)[0]:
        lo=max(0,ix-480); hi=min(len(x),ix+4320)
        if abs(x[ix])*amp(-red[ix])<=.60:continue
        region=np.arange(lo,hi)-ix
        red[lo:hi]=np.maximum(red[lo:hi],db(abs(x[ix])/.60)*fade((region+480)/430)*fade((4320-region)/4050))
    return x*amp(-red)
def stamp(t):
    s=round(t*1000)
    return '00:00:%02d,%03d'%(s//1000,s%1000)
def write(path,a):
    ix=np.rint(a*32767)
    assert np.abs(ix).max() < 32767
    with wave.open(str(path),'wb') as w:
        w.setparams((2,2,SR,0,'NONE','not compressed'))
        w.writeframes(np.repeat(ix.astype('<i2'),2).tobytes())
def main():
    rend=np.zeros(SR*LENGTH);subs=[];log=[]
    for i,(idx,s,a,b,start,lo,hi,g,text) in enumerate(CUES,1):
        f=next(OLD.glob('line%02d-*.wav'%idx))
        with wave.open(str(f)) as w:
            assert (w.getframerate(),w.getnchannels(),w.getsampwidth())==(IN,1,2)
            v=np.frombuffer(w.readframes(-1),'<i2').astype('f8')/32768
        v=src(v[round(a*IN):round(b*IN)]);v=process(v,s,g,i)
        q=round(start*SR);r=q+len(v)
        assert not rend[q:r].any()
        rend[q:r]=v
        subs.append(f'{i}\n{stamp(lo)} --> {stamp(hi)}\n{s.title()} · {text}\n')
        p=round(peak(v),2);assert p<-1.
        log.append(dict(line=i,speaker=s,source=f.name,source_sha256=sha(f),source_from=a,source_to=b,start=start,say_from=lo,say_to=hi,text=text,peak_dbtp=p,stereo_lufs=round(lufs(v),2)))
        print(i,stamp(lo),s,p,round(lufs(v),2),text,flush=True)
    write(OUT/'dialog.wav',rend)
    (OUT/'dialog.srt').write_text('\n'.join(subs),encoding='utf-8')
    record=dict(file='dialog.wav',sha256=sha(OUT/'dialog.wav'),rate=SR,channels=2,length=LENGTH,samples_per_channel=len(rend),peak_dbtp=max(k['peak_dbtp'] for k in log),stereo_lufs=round(lufs(rend),2),lines=log)
    print(record['stereo_lufs'],'LUFS',record['peak_dbtp'],'dBTP')
    (OUT/'dialog.json').write_text(json.dumps(record,ensure_ascii=False,indent=2))
if __name__=='__main__':main()
