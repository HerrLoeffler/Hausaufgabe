"""48 kHz, 900 frames. Mix preflight including mono, fourfold peak check and speech margins."""
from pathlib import Path
import numpy as np, wave, json
from palette import SR, N, END, write
from voices import cut_voices,loud,amp,fade,filt,hp,read,smooth,db,est_peak,sha
t=np.arange(N)/SR
def ride(y):
    # Tame very short onsets without removing the natural drop before Remy's second attempt.
    power=np.maximum(0,smooth(np.mean(y.astype('d')**2,axis=0),.126))
    env=db(np.sqrt(power))
    gain=smooth(np.clip((env+26)*.43,0,3.8),.091)
    return y*amp(-gain)
def protect(y,top=-2.72):
    # Linked gain, brief lookahead, no independent compression or time shift of stereo channels.
    maxpk=amp(top)
    samples=np.max(np.abs(y),axis=0)
    red=np.zeros(len(samples))
    for ix in np.flatnonzero(samples>maxpk):
        if samples[ix]*amp(-red[ix])<=maxpk:continue
        lo=max(0,ix-485);hi=min(len(samples),ix+4130)
        z=np.arange(lo,hi)-ix
        amt=db(samples[ix]/maxpk)
        red[lo:hi]=np.maximum(red[lo:hi],amt*fade((z+485)/455)*fade((4130-z)/4030))
    return y*amp(-red)
def voice_space(base,contour):
    centre=np.mean(base,axis=0)
    speech=filt(centre,lambda f:hp(f,209)*(1-hp(f,5500)))
    return (base+speech*(amp(-3.1*contour)-1))*amp(-5.95*contour)
def normalize(y,tgt):
    for _ in range(2):
        y=protect(y*amp(tgt-loud(y.T)))
    return y
def commit(name,y):
    # Dither only the sounding programme, full silence at the tail.
    y[:,END:]=0
    write(name,y)
    path=Path(name+'.wav')
    x=read(path,2)
    assert x.shape==(N,2) and (x[END:]==0).all()
    level=loud(x);peak=est_peak(x);mono=loud(np.repeat(np.mean(x,axis=1)[:,None],2,axis=1))
    print('%s %.2f LUFS, %.2f dBTP, %.2f mono'%(name,level,peak,mono),flush=True)
    assert peak< -2
    return {'rate':48000,'samplesPerChannel':N,'channels':2,'seconds':N/SR,'lufs':round(level,2),'peak4x':round(peak,2),'monoLUFS':round(mono,2),'hash':sha(path)}
def compose():
    dialogue,lines=cut_voices()
    raw=np.load('music.npy')
    m=ride(raw*amp(-23.3-loud(raw.T)))
    music=m*amp(-17.72-loud(m.T))
    fx=np.load('effects.npy')*amp(10.3)
    # Give close-up paper less weight than the stylus and typewriter contacts.
    fx*=amp(-.65*fade((14.31-t)/.37)-.67*fade((t-23.03)/.47))
    mono=np.stack([dialogue,dialogue])
    duck=np.zeros_like(t)
    for row in lines:
        s=row['start'];e=row['end']
        lead=.22
        if row['speaker']=='Remy':tail=.16
        elif row['file']=='coco.wav':tail=.74
        else:tail=.43
        duck=np.maximum(duck,fade((t-s+lead)/lead)*fade((e+tail-t)/tail))
    bed=voice_space(music,duck)+fx*amp(-1.85*duck)
    for r in lines:
        i=slice(round(r['start']*SR),round(r['end']*SR))
        r['voiceOverBedLU']=round(float(loud(mono.T[i])-loud(bed.T[i])),2)
        print(r['speaker'],r['voiceOverBedLU'])
    pur=normalize(music+fx,-16.2)
    mix=normalize(bed+mono,-16.2)
    info={'lines':lines}
    for name,y in [('mix',mix),('pur',pur),('music',protect(music)),('foley',fx),('voices',mono)]:
        info[name]=commit(name,y)
    Path('checks.json').write_text(json.dumps(info,ensure_ascii=False,indent=2))
if __name__=='__main__':compose()
