"""GC-DESIGN-05 | Ein iPad für die Crew. Neu vertonte 40-s-Bewegungsprobe."""
from pathlib import Path
import math, json, numpy as np, wave, hashlib, io
from fractions import Fraction
import av
P=Path(__file__).resolve().parent
SR=48000
N=40*SR
END=39*SR
TAU=math.tau
def zeros():return np.zeros((2,N),np.float32)
def fade(x):
    v=np.clip(x,0,1)
    return v*v*(3-2*v)
def tline(d):return np.arange(int(d*SR+.5),dtype=np.float32)/SR
def amp(db):return 10.**(db*.05)
def db(x):return 20*np.log10(max(x,1e-10))
def hz(note):
    if type(note)==str:note=(int(note[-1])+1)*12+'C C# D Eb E F F# G G# A Bb B'.split().index(note[:-1])
    return 440*2**((note-69)/12)
def fftcurve(x,curve):
    n=len(x);k=2**(n+512).bit_length()
    f=np.fft.rfftfreq(k,1/SR)
    return np.fft.irfft(np.fft.rfft(x.astype('f'),k)*np.asarray(curve(f),dtype='f'),k)[:n].astype('f')
def band(g,n,lo,hi,tilt=.1):
    y=fftcurve(g.normal(size=n),lambda f:(1+(lo/(f+1))**6)**(-.5)*(1+(f/hi)**6)**(-.5)*(f+50)**(-tilt))
    return y/(y.std()+1.e-9)
def tap(dst,x,t,p,level):
    i=round(t*SR);j=min(N,i+len(x))
    if j<=i or i<0:return
    q=amp(level)/(np.max(np.abs(x))+1.e-10)
    p=np.asarray(p)
    if p.ndim:p=p[:j-i]
    for ch in range(2):
        dst[ch,i:j]+=x[:j-i]*q*np.sqrt(1+(2*ch-1)*p)
def write(name,x):
    assert x.shape==(2,N) and np.isfinite(x).all()
    g=np.random.default_rng(998)
    q=np.round((x*32768)+(g.random(x.shape)-g.random(x.shape))*.66).clip(-32767,32767).astype('<i2')
    q[:,END:]=0
    q[:,:480]=0
    with wave.open(str(P/(name+'.wav')),'wb') as w:
        w.setparams((2,2,SR,N,'NONE',''));w.writeframes(q.T.copy().tobytes())
def impulse(x,decay=1.5,wet=.3,bias=0.,size=1.0,early=.35):
    # Small recording room, separate early reflections and diffuse stereo decay.
    g=np.random.default_rng(750+round(311*wet));t=tline(decay*1.1);n=len(t)
    h=np.empty((2,n),np.float32)
    common=band(g,n,150,3800,.4)
    for k in range(2):
        z=.86*band(g,n,80,4400,.25)+.38*common
        l=band(g,n,140,1300,.25)
        z=z*np.exp(-8*t/decay)+.44*l*np.exp(-5.4*t/decay)
        z*=fade((t-.027*size)/.03)
        z/=np.linalg.norm(z)
        for j,(d,a) in enumerate([(9.3,.46),(15.8,-.35),(24.3,.3),(36.2,.27),(47.9,-.22),(66.2,.17)]):
            z[round(SR*.001*size*(d+g.uniform(-2,2)))]+=a*early
        h[k]=z
    m=x.mean(axis=0)
    y=x.copy();B=2**(x.shape[1]+h.shape[1]-1).bit_length()
    for ch in range(2):
        a=np.fft.irfft(np.fft.rfft(.36*x[ch]+.64*m,B)*np.fft.rfft(h[ch],B),B)[:N]
        y[ch]+=wet*a
    return y
def note_env(t,d,att,rel):
    return fade(t/att)*fade((d+rel-t)/rel)
def filt(x,low=28,high=17100):
    return np.stack([fftcurve(ch,lambda f:(1+(low/(f+.1))**6)**(-.5)*(1+(f/high)**10)**(-.5)) for ch in x])
def sine(f,t,p=0.):return np.sin((TAU*f)*t+p)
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

def read(path):
    with wave.open(str(path),'rb') as src:
        assert (src.getnchannels(),src.getsampwidth(),src.getframerate(),src.getnframes())==(2,2,SR,N)
        return np.frombuffer(src.readframes(N),dtype='<i2').reshape(-1,2).T.astype('f')/32768

def aac(y):
    f=io.BytesIO()
    with av.open(f,'w',format='mp4') as out:
        s=out.add_stream('aac',rate=SR)
        s.layout='stereo';s.bit_rate=224000
        for i in range(0,N,1024):
            fr=av.AudioFrame.from_ndarray(np.ascontiguousarray(y[:,i:i+1024]),format='fltp',layout='stereo')
            fr.sample_rate=SR;fr.time_base=Fraction(1,SR);fr.pts=i
            for packet in s.encode(fr):out.mux(packet)
        for packet in s.encode(None):out.mux(packet)
    f.seek(0)
    with av.open(f) as inp:
        st=inp.streams.audio[0]
        assert st.time_base*st.duration==40 and inp.duration==40_000_000
        return np.concatenate([f.to_ndarray() for f in inp.decode(st)],axis=1)

def meter(y):
    assert y.shape==(2,N) and np.isfinite(y).all()
    assert np.max(abs(y[:,END:]))==0.
    m={'samples_per_channel':N,'channels':2,'Hz':SR,'seconds':N/SR,'lufs':round(lufs(y),2),'peak_dBTP':round(oversampled(y),2),'correlation':round(float(np.corrcoef(y)[0,1]),3),'silence_last_30_frames':True}
    assert m['peak_dBTP'] < -1.5,m
    return m

source=P/'../../boden/music/score.wav'
music=read(source)
fx=zeros()
cues=[]
def event(at,material,lev,pan=0,duration=.18,variant=None,context=''):
    g=np.random.default_rng(43332+(round(at*SR) if variant is None else variant))
    t=tline(duration);u=t/duration;n=len(t);x=np.zeros(n,'f')
    def air(a,b):return band(g,n,a,b,.37)
    def impact(offset,amount,resonance,k,noise=.23,attack=.0013):
        q=np.maximum(t-offset,0.)
        contour=fade(q/attack)*np.exp(-k*q)
        tone=air(resonance[0],min(7600,resonance[-1]*3))*noise*np.exp(-k*q*1.35)
        for j,h in enumerate(resonance):
            tone+=.68**j*sine(h,q-.00013*np.exp(-100*q),g.uniform(-1.8,1.8))*np.exp(-k*q*j*.245)
        x[:]+=amount*tone*contour
    def rub(a,w,lo,hi,amount,detail):
        x[:]+=np.exp(-.5*((u-a)/w)**2)*(air(lo,hi)+detail*air(920,6000))*(.9+.17*air(16,87)+.09*air(110,703))*amount
    if material=='Lidschlag':
        rub(.28,.11,430,1680,.7,.13);rub(.67,.14,320,880,.33,.2)
    if material=='Armbewegung':
        rub(.53,.194,85,318,.66,.044);rub(.48,.113,182,780,.33,.048)
    if material=='Greifen':
        # Palm compresses the case first. A light glass click follows without any UI pitch.
        impact(.0002,.87,(174,317,481,829),28,.17,.002)
        impact(.009,.98,(443,784,1541,2690),103,.66,.0008)
        impact(.021,.53,(227,519,809,1201),50,.37,.002)
        rub(.27,.12,240,920,.068,.36)
    if material=='Loslassen':
        rub(.29,.13,255,1240,.31,.16)
        impact(.002,.63,(378,689,1209),74,.32)
        rub(.54,.18,108,481,.24,.14)
    if material=='Gewicht':
        impact(.003,.71,(129,198,311,442),25,.17,.005)
        impact(.028,.22,(308,670,1216),58,.23)
    if material=='Tasten':
        impact(0,.63,(414,912,1931,3412),162,.84,.0007)
        impact(.007,.94,(151,312,561,789,1130),39,.52)
        impact(.055,.34,(258,504,930),67,.37)
    if material=='Glas':
        impact(.0001,.89,(476,763,1541,2690),110,.65,.0007)
        impact(.001,.58,(177,331,552),54,.21)
        impact(.003,.27,(853,1671,2418),86,.32,.001)
    if material=='Auslösen':
        impact(.0004,.95,(272,546,816,1270),59,.41)
        impact(.002,.71,(167,331,709),31,.13,.0027)
    if material=='Karte':
        rub(.36,.15,219,1400,.48,.31)
        rub(.24,.09,710,2210,.28,.53)
        impact(.038,.69,(239,473,693),49,.25)
    if material=='Stift':
        impact(.0005,.71,(332,699,990),72,.27)
        rub(.29,.135,630,1670,.16,.66)
        rub(.62,.117,620,2450,.085,1.11)
    if material=='Blättern':
        rub(.37,.155,131,488,.41,.054)
        rub(.54,.168,261,1230,.28,.19)
    if material=='Schrift':
        # Twelve quiet mechanical touches with a small phrase break between the two words.
        for j,a in enumerate((0,.062,.141,.217,.289,.356,.495,.583,.641,.715,.811,.873,.966)):
            impact(a,.68*g.uniform(.49,.94),(g.uniform(313,384),739,1382),115,.42,.001)
            impact(a+.005,.41*g.uniform(.49,.98),(174,325,517),67,.12,.0016)
    assert np.max(abs(x))>.001
    x*=fade(t/.00053)*fade((duration-t)/min(.03,duration*.15))
    loc=pan[0]+(pan[1]-pan[0])*fade(u) if isinstance(pan,tuple) else pan
    tap(fx,x,at,loc,lev)
    cues.append({'seconds':round(at,4),'frame_1_based':math.floor(at*30+1e-6)+1,'sample_0_based':round(at*SR),'material':material,'action':context,'pan':pan,'source_peak_dB':lev})

event(1.55,'Lidschlag',-33.,-.4,.152,context='Coco zwinkert')
transfers=[(5.5,'Coco → Remy'),(10.5,'Remy → Emmi'),(17.,'Emmi → Klasse'),(30.5,'Klasse → Wilma')]
for i,(a,desc) in enumerate(transfers):
    p=[(-.4,.36),(-.39,.4),(-.29,.04),(.01,.32)][i]
    event(a+.079,'Armbewegung',-25.5,p,.75,context=desc)
    event(a+.58,'Greifen',-15.5,p[1]*.55,.243,context=desc)
    event(a+.95,'Loslassen',-23.,p[0],.184,context=desc)
    event(a+1.153,'Gewicht',-21.,p[1],.272,context=desc)
event(7.245,'Tasten',-23.2,.19,.143,context='Remy')
event(7.413,'Tasten',-21.8,.14,.184,context='Remy')
event(8.35,'Auslösen',-15.4,.03,.19,context='Erstellen')
for i in range(3):event(8.58+i*.189,'Karte',-22.1+i*.7,-.38+i*.36,.285,context=f'Karte {i+1}')
event(13.15,'Auslösen',-16.,.09,context='Überarbeiten')
event(13.37,'Stift',-21.2,(-.31,.025),.472,context='Aus der Rechnung wird eine Frage')
event(16.65,'Auslösen',-15.2,.16,variant=733,context='Speichern')
for t,pan,name in [(19.1,-.17,'Verben'),(19.7,.31,'springt'),(20.3,-.17,'landet'),(21.,.19,'Adjektive'),(21.6,-.19,'flinke'),(22.3,.19,'weichen')]:
    event(t,'Glas',-16.2 if name[0].isupper() else -17.,pan,.143,context=name)
for t,label in [(23.6,'Wortarten'),(27.7,'Koordinaten')]:
    event(t,'Glas',-16.8,.34,.142,variant=912,context=f'{label} weiter')
    event(t+.09,'Blättern',-26.,(.27,-.28),.316,context=label)
for t,pan,label in [(24.45,-.29,'A wählen'),(25.15,.12,'A setzen'),(26.,-.29,'B wählen'),(26.75,.39,'B setzen')]:
    click=label.endswith('setzen')
    event(t,'Glas',-15.7 if click else -18.,pan,.162,variant=321 if click else 322,context=label)
event(28.35,'Schrift',-22.,(-.15,.06),1.103,context='Sieben Tische.')
event(30.15,'Auslösen',-15.4,.33,.204,context='Abgeben')
for t,p,label in [(33.1,-.22,'Ergebnis'),(34.2,-.18,'Begründung')]:
    event(t,'Stift',-19.8,(p,p+.23),.332,variant=725,context=label)
event(36.85,'Auslösen',-14.6,.15,variant=733,context='Lehrkraft bestätigt')
event(37.211,'Armbewegung',-26.2,(-.24,.015),.552,context='Logo')
cues.sort(key=lambda c:c['seconds'])
assert len(cues)==46,len(cues)
assert len({c['sample_0_based'] for c in cues})==len(cues)
for a,desc in transfers:
    times=[c['sample_0_based'] for c in cues if c['action']==desc]
    assert times[2]-times[1]==round(.37*SR)
(P/'cues.json').write_text(json.dumps(cues,ensure_ascii=False,indent=2)+'\n')

# A single small acoustic room for every hand, then a short dip around each handoff.
fx=filt(impulse(fx,.28,.104,size=.84),63,15100)
t=tline(40)
for a,_ in transfers:
    music*=amp(-2.15*fade((t-a-.11)/.345)*fade((a+1.42-t)/.344))
music*=amp(-1.85*fade((t-32.44)/.388)*fade((36.99-t)/.323))
fx*=fade((38.78-t)/.48)
master=music+fx
trim=-18.7-lufs(master)
master*=amp(trim)
# Stereo linked, same gain on both buses, 4 ms anticipatory envelope and 74 ms decay.
windows=np.max(abs(master).reshape(2,-1,48),axis=(0,2))
required=np.maximum(0,20*np.log10(windows+1e-9)+3.0)
curve=required.copy()
for i in np.flatnonzero(required):
    k=np.arange(max(0,i-5),min(len(curve),i+76))
    curve[k]=np.maximum(curve[k],required[i]*fade((k-i+5)/4)*fade((i+75-k)/74))
volume=amp(trim-np.interp(np.arange(N)/48,np.arange(len(curve)),curve))
print('master trim',trim,'peak control',np.max(curve))
for name,y in [('music',music),('foley',fx),('mix',music+fx)]:
    write(name,y*volume)
    q=read(P/(name+'.wav'))
    q[:,round(38.93*SR):]=0
    if name=='foley':q[:,:round(1.54*SR)]=0;q[:,round(38.12*SR):]=0
    with wave.open(str(P/(name+'.temp.wav')),'wb') as w:
        w.setparams((2,2,SR,N,'NONE',''));w.writeframes(np.rint(q.T*32768).astype('<i2').tobytes())
    (P/(name+'.temp.wav')).replace(P/(name+'.wav'))
mix=read(P/'mix.wav')
dry=read(P/'music.wav')
close=read(P/'foley.wav')
assert np.max(np.abs(mix-dry-close))<=3./32768
for e in cues:
    off=e['sample_0_based']
    assert np.max(abs(close[:,off:off+round(.2*SR)]))>.007
checks={'events':len(cues),'sha256_music_source':hashlib.sha256(source.read_bytes()).hexdigest(),'wav':meter(mix),'aac_224_preview':meter(aac(mix)),'mono_lufs':round(lufs(mix.mean(axis=0,keepdims=True)),2),'layers_lufs':{'music':round(lufs(dry),2),'foley':round(lufs(close),2)},'max_gain_reduction_dB':round(float(curve.max()),2),'sha256_mix':hashlib.sha256((P/'mix.wav').read_bytes()).hexdigest()}
print(json.dumps(checks,indent=2))
(P/'checks.json').write_text(json.dumps(checks,indent=2)+'\n')
