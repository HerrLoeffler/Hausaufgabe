"""Write sample-aligned 48 kHz stereo stems and AAC preview, validate length, silence and peaks."""
from palette import *
from fractions import Fraction
import av
def lufs(x):
    # BS.1770 K weighting at 48 kHz. Overlapping 400 ms windows with absolute & relative gates.
    n=2**(x.shape[1]+4800).bit_length()
    f=np.fft.rfftfreq(n,1/SR)
    z=np.exp(-1j*TAU*f/SR)
    h=((1.53512485958697-2.69169618940638*z+1.19839281085285*z*z)/(1-1.69065929318241*z+.73248077421585*z*z))*((1-2*z+z*z)/(1-1.99004745483398*z+.99007225036621*z*z))
    a=np.fft.irfft(np.fft.rfft(x,n)*h,n)[:,:N]
    q=(a*a).sum(axis=0).reshape(-1,4800).mean(axis=1)
    q=np.convolve(q,[.25]*4,'valid')
    q=q[q>10**((-70.+.691)/10)]
    q=q[q>.1*q.mean()]
    return float(-.691+10.*np.log10(q.mean()))
def oversampled(y):
    # 4x windowed sinc peak measurement
    w=np.arange(-17,18);peaks=[]
    for i in [0,.25,.5,.75]:
        z=np.sinc(w-i)*np.blackman(len(w));z/=z.sum()
        peaks.append(max(abs(np.convolve(x,z,'same')).max() for x in y))
    return float(db(max(peaks)))
def encode(name):
    with wave.open(name+'.wav','rb') as w:
        y=np.frombuffer(w.readframes(N),dtype='<i2').reshape(-1,2).T.astype('f')/32768
    with av.open(name+'.m4a','w',format='mp4',options={'movflags':'+faststart'}) as out:
        s=out.add_stream('aac',rate=SR)
        s.layout='stereo';s.bit_rate=224000
        for i in range(0,N,1024):
            fr=av.AudioFrame.from_ndarray(np.ascontiguousarray(y[:,i:i+1024]),format='fltp',layout='stereo')
            fr.sample_rate=SR;fr.time_base=Fraction(1,SR);fr.pts=i
            for packet in s.encode(fr):out.mux(packet)
        for packet in s.encode(None):out.mux(packet)
    with av.open(name+'.m4a') as inp:
        st=inp.streams.audio[0]
        assert st.time_base*st.duration==40 and inp.duration==40_000_000
        a=np.concatenate([f.to_ndarray() for f in inp.decode(st)],axis=1)
    metrics={}
    for tag,v in [('wav',y),('m4a',a)]:
        assert v.shape==(2,N),v.shape
        assert np.max(abs(v[:,END:]))==0.,np.max(abs(v[:,END:]))
        lv=lufs(v);pk=oversampled(v);corr=np.corrcoef(v)[0,1]
        metrics[tag]={'seconds':40,'sample_rate':SR,'samples_per_channel':N,'channels':2,'lufs':round(lv,2),'peak_dBTP':round(pk,2),'stereo_correlation':round(float(corr),3),'tail_nonzero_samples':0}
        print(name,tag,'LUFS %.2f   peak %.2f   L/R %.3f'%(lv,pk,corr),flush=True)
        assert pk<=-2.0
    return metrics
def run():
    y=np.load('music.npy');f=np.load('effects.npy')
    t=tline(40)
    plan=json.load(open('cues.json'))
    duck=np.zeros_like(t)
    for c in plan['dialogue']:
        a=(c['start']-1)/30;b=c['end']/30
        duck=np.maximum(duck,fade((t-a+.18)/.21)*fade((b+.27-t)/.29))
    y*=amp(-3.55*duck)
    y*=(1-fade((t-6.82)/.32)*fade((7.77-t)/.09))
    y*=(1-fade((t-23.04)/.41)*fade((24.42-t)/.38))
    y*=amp(-2.2*fade((t-25.49)/.5)*fade((31.07-t)/.59))
    # Keep pitched detail intact at moderate levels. Leave room for future dialogue.
    y*=fade((38.913-t)/.62)
    f*=fade((38.913-t)/.65)
    a=lufs(y)
    y*=amp(-23.9-a)
    f*=amp(5.1)
    # Exact same gain in stems and summed preview. Let the final room die before the AAC guard.
    info={}
    for name,x in [('mix',y+f),('score',y),('foley',f)]:
        write(name,x)
        with wave.open(name+'.wav','rb') as w:
            q=np.frombuffer(w.readframes(N),dtype='<i2').copy().reshape(-1,2)
        q[round(38.93*SR):]=0
        if name=='foley':q[:round(1.34*SR)]=0;q[round(37.96*SR):]=0
        if name=='score':q[round(7.14*SR):round(7.68*SR)]=0;q[round(23.45*SR):round(24.04*SR)]=0
        if name=='mix':q[round(7.14*SR):round(7.68*SR)]=0;q[round(23.45*SR):round(23.93*SR)]=0
        with wave.open(name+'.wav','wb') as w:
            w.setparams((2,2,SR,N,'NONE','')); w.writeframes(q.tobytes())
        info[name]=encode(name)
    json.dump(info,open('checks.json','w'),indent=2)
if __name__=='__main__':run()
