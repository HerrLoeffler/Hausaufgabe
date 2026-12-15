"""Reproducible, offline 30 s GradeCrew pitch mix, 48 kHz stereo. Python 3, NumPy."""
import argparse, numpy as np, wave, hashlib, json
from pathlib import Path
import re
HERE = Path(__file__).resolve().parent
SR=48000
SHOTS = [
    ('remy', 3.30, -14.3, 'Remy', 'Sag mir das Thema und die Klasse. Dann legen wir los!'),
    ('emmi', 11.32, -14.5, 'Emmi', 'Diese Frage können wir noch klarer machen.'),
    ('coco', 19.03, -14.8, 'Coco', 'Und wenn die Antworten da sind?'),
    ('wilma',21.28, -14.6,'Wilma','Dann behalte ich die Ergebnisse im Blick.'),
]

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
    if name=='wilma':x*=amp(2*fade((t-1.3)/.6))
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
def main():
    cli=argparse.ArgumentParser()
    cli.add_argument('--assets',type=Path,default=HERE/'../../pitch30/assets')
    cli.add_argument('--score',type=Path,default=HERE/'../../pitch30/audio/score.wav')
    cli.add_argument('--out',type=Path,default=HERE)
    cli.add_argument('--audition',action='store_true')
    args=cli.parse_args()
    args.out.mkdir(exist_ok=True,parents=True)
    b=read(args.score,2)
    assert b.shape==(SR*30,2)
    data={'scoreSHA256':sha(args.score),'scoreLUFS':loud(b),'lines':[]}
    voices=np.zeros(len(b))
    subs=[]
    intro=np.zeros(len(b))
    for name,start,tgt,speaker,line in SHOTS:
        path=args.assets/(name+'.wav')
        v=clean_voice(name,read(path,1)[:,0],tgt)
        begin=round(start*SR)
        stop=begin+len(v)
        voices[begin:stop]+=v
        sig=(np.flatnonzero(abs(v)>.0125))
        s=start+max(0,sig[0]/SR-.04)
        e=start+min(len(v)/SR,sig[-1]/SR+.095)
        caption = {
            'remy':'Sag mir das Thema und die Klasse.\nDann legen wir los!',
            'emmi':'Diese Frage können wir\nnoch klarer machen.',
            'coco':line,
            'wilma':'Dann behalte ich\ndie Ergebnisse im Blick.',
        }[name]
        subs.append(f'{len(subs)+1}\n{clock(s)} --> {clock(e)}\n{speaker} · {caption}\n')
        t=np.arange(len(b))/SR
        intro=np.maximum(intro,fade((t-s+.28)/.26)*fade((e+.55-t)/.60))
        data['lines'].append({'file':path.name,'SHA256':sha(path),'cue':start,'speaker':speaker,'line':line,'firstSpeech':float(s),'lastSpeech':float(e),'peak':float(db(abs(v).max()))})
    # Let cut between question and answer breathe without pumping.
    bridge=fade((t-20.6)/.28)*fade((21.62-t)/.25)
    intro=np.maximum(intro,.82*bridge)
    # Retain low-end rhythm and upper transients while carving speech space in the centre.
    center=b.mean(axis=1)
    presence=filt(center,lambda f:hp(f,216)*(1-hp(f,5500)))
    music=b*amp(-1.3-7.5*intro)[:,None]+(presence*amp(-1.3-7.5*intro)*(amp(-2.8*intro)-1))[:,None]
    mix=music+voices[:,None]
    for row in data['lines']:
        region=slice(int(row['firstSpeech']*SR),int(row['lastSpeech']*SR))
        row['musicLUFS']=loud(music[region])
        row['voiceLUFS']=loud(np.repeat(voices[region,None],2,axis=1))
        row['marginLU']=row['voiceLUFS']-row['musicLUFS']
    target_lufs=-15
    initial=loud(mix)
    tp=est_peak(mix)
    gain=min(-1.8-tp,target_lufs-initial)
    mix*=amp(gain)
    prng=np.random.default_rng(59)
    mix+=(prng.random(mix.shape)-prng.random(mix.shape))/65536
    out=args.out/'GradeCrew-Stimmen.wav'
    write(out,mix,SR)
    check=read(out,2)
    assert check.shape==(1440000,2)
    data.update({'duration':len(check)/SR,'sampleRate':SR,'channels':2,'mixLUFS':loud(check),'peakDBFS':float(db(abs(check).max())),'peak4x':est_peak(check),'mixSHA256':sha(out)})
    assert data['peak4x'] < -1.
    print(json.dumps(data,ensure_ascii=False,indent=2))
    (args.out/'mix.json').write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
    (args.out/'GradeCrew-Untertitel.srt').write_text('\n'.join(subs),encoding='utf-8')
    vtt = 'WEBVTT\n\n'+re.sub(r'(?<=\d),(?=\d)', '.', '\n'.join(subs))
    (args.out/'GradeCrew-Untertitel.vtt').write_text(vtt,encoding='utf-8')
    if args.audition:
        small=filt(mix.mean(axis=1),lambda f:1-fade((f-6450)/1450))[::3,None]
        write(args.out/'listen.wav',small,16000)
if __name__=='__main__':main()
