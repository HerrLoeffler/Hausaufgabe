"""The handoff · a self-contained acoustic palette, all tones and noises calculated here."""
from pathlib import Path
import math, json, os, numpy as np, wave, hashlib
P=Path(__file__).resolve().parent
SR=48000
N=40*SR
END=1171*(SR//30)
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
def soundboard(f):
    y=.7
    for p,r,w in [(100,.16,.23),(180,.15,.25),(274,-.11,.16),(348,.23,.18),(500,-.06,.08),(639,.18,.16),(821,.14,.12),(1108,-.07,.2),(1530,.08,.23),(2204,-.14,.28),(3900,-.2,.55)]:
        y+=r*math.exp(-.5*(math.log(f/p)/w)**2)
    return y
class Players:
    def __init__(self):
        self.keys,self.pluck,self.bows,self.rhythm=[zeros() for k in range(4)]
        self.g=np.random.default_rng(71229)
        self.n=0
    def piano(self,s,n,vol=-20,d=1.15,p=0,touch=.6):
        # Felt hammered trichord, stretched partials, double slope decay and key return.
        self.n+=1;g=self.g
        f=hz(n);s+=g.uniform(-.008,.008)
        p+=np.clip(math.log(f/340)*.2,-.4,.4)
        rel=.56 if f<280 else .44
        t=tline(d+rel)
        at=fade(t/max(.003,.005-3.e-6*f))*fade((d+rel-t)/rel)
        env0=np.exp(-t*(.81+.00115*f)**.94)
        h=[1,.62,.34,.19,.175,.14,.12,.099,.085,.089,.056,.058,.07,.037,.041,.026,.015,.013]
        mono=np.zeros_like(t);spread=np.zeros_like(t);detune=g.uniform(.00086,.00151)
        shift=(.000061+(f/480)**2*.00011)
        for k,r in enumerate(h):
            m=k+1
            base=f*m*math.sqrt(1+shift*m*m)
            if base>8800:break
            strength=r*soundboard(base)*(.66+.57*touch)**(m*.47)
            strength*=.56+.66*abs(math.sin(.138*m*math.pi))
            strength*=g.uniform(.78,1.16)
            phase=TAU*base*t+g.uniform(-1.9,1.9)-m*.16*np.exp(-t*86)
            piano=env0*strength*((.55*np.exp(-(m-1)*1.1*t))+.45*np.exp(-m*5.5*t))
            y=np.sin(phase)
            if m<=7:
                up=np.sin(phase+TAU*(base*detune*.67)*t+.19)
                down=np.sin(phase-TAU*(base*detune*.86)*t-.37)
                spread+=piano*(up-down)*.23
                y=.50*y+.285*up+.215*down
            mono+=piano*y
        j=t<t[min(len(t)-1,round(.123*SR))]
        mono[j]+=(.23*band(g,j.sum(),130,690,.4)+.075*band(g,j.sum(),850,3900,.5))*np.exp(-t[j]*62)
        mono+=.034*band(g,len(t),110,620)*np.exp(-np.abs(t-d)*49)
        mono+=.19*np.sin(TAU*154*t)*np.exp(-t*37)+.15*np.sin(TAU*102*t)*np.exp(-t*53)
        mono+=.040*np.sin(TAU*515*t)*np.exp(-t*25)
        mono+=.055*np.sin(TAU*229*t)*np.exp(-t*29)
        mono+=.046*np.sin(TAU*f*.4992*t)*np.exp(-t*15)
        wav=mono*at
        tap(self.keys,wav,s,p,vol)
        i=round(s*SR);l=min(N-i,len(t));v=spread[:l]*at[:l]*amp(vol)/np.max(np.abs(wav))
        self.keys[0,i:i+l]-=v;self.keys[1,i:i+l]+=v
    def chord(self,s,ns,vol=-23,d=1.48,strum=.021):
        for i,n in enumerate(ns.split()):
            self.piano(s+i*strum,n,vol+self.g.uniform(-1.9,.45),d-i*strum*.42,0,.51)
    def pizz(self,s,n,vol=-21,d=.38,p=0,skin=.4):
        # Rounded plucked string. Body modes and pressure noise follow the fingering.
        g=self.g;f=hz(n);s+=g.uniform(-.004,.005)
        t=tline(d+.18);x=np.zeros_like(t)
        position=g.uniform(.176,.244);j=0
        for k in range(1,19):
            u=f*k*math.sqrt(1+.000013*k**2)
            if u>6100:break
            a=abs(math.sin(math.pi*k*position))*k**(-1.18)*soundboard(u)
            ph=TAU*u*(t-.00013*np.exp(-t*32))
            x+=a*np.sin(ph)*np.exp(-(1.64+1/d*.5+((k-1)**.98)*(1.12+(1-skin)*1.3))*t)
        for m,a in [(116,.078),(184,.061),(375,.028),(820,.012)]:
            x+=a*sine(m,t)*np.exp(-t*(23+m*.016))
        x+=.08*skin*band(g,len(t),750,4200,.7)*np.exp(-t*56)
        x*=note_env(t,d,.004,.18)
        tap(self.pluck,x,s,p,vol)
    def strings(self,s,ns,vol=-34,d=2.8,att=.88,tail=1.4):
        # Quiet con sordino strings. Each stand with three individual tuning and bow curves.
        g=self.g
        for j,n in enumerate(ns.split()):
            p=(-.48,.26,.12,-.17)[j%4]
            f=hz(n)
            for i in range(3):
                t=tline(d+tail);length=len(t)
                drift=.0024*np.sin(g.uniform(1.7,3.8)*t+g.random()*TAU)
                vibr=.0019*sine(g.uniform(4.4,5.5),t,g.random()*6)*fade((t-.22)/.67)
                ph=np.asarray(np.cumsum(TAU/SR*f*(1+drift+vibr+g.uniform(-.004,.004)),dtype='d')+g.random()*6,dtype='f')
                x=np.zeros(length,'f')
                for k,v in enumerate([1,.60,.28,.20,.153,.089,.056,.03,.013,.012,.008,.006]):
                    x+=v*soundboard(f*(k+1))*np.sin((k+1)*ph+g.random()*6)
                sh=np.exp(-((t-.75*d)/(.48*d))**2)
                x+=.025*band(g,length,780,5300,.4)
                x*=note_env(t,d,att,tail)*(.72+.28*sh)*(.91+.09*sine(.87,t,g.random()*6))
                tap(self.bows,x,s+g.uniform(.05,.13),p+(i-1)*.18,vol+g.uniform(.5,3.5))
    def tick(self,s,kind='kick',lev=-25,p=0):
        g=self.g;s+=g.uniform(-.004,.004)
        t=tline(.4);n=len(t)
        if kind=='kick':
            ph=TAU*(52*t-1.11*np.exp(-57*t)-.12*np.exp(-236*t))
            x=(np.sin(ph)+.25*np.sin(ph*2+.21)*np.exp(-t*10)+.14*band(g,n,110,680)*np.exp(-t*64))*np.exp(-t*17)
            x*=fade(t/.002)
        if kind=='ash':
            x=(.68*band(g,n,4200,11700,.8)+.42*band(g,n,1700,5900,.24))*np.exp(-t*24)*fade(t/.026)
        if kind=='wood':
            x=(.74*sine(g.uniform(301,330),t)+.56*sine(783,t)+.34*sine(1210,t)+.75*band(g,n,700,3900,.5))*np.exp(-t*58)*fade(t/.0014)
        if kind=='brush':
            x=(.75*sine(192,t)*np.exp(-t*24)+.36*band(g,n,820,4900,.69)+.68*band(g,n,150,1800,.13))*np.exp(-t*20)*fade(t/.003)
        x*=fade((.4-t)/.03)
        tap(self.rhythm,x,s,p,lev)
