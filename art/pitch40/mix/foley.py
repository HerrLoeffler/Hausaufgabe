"""Selbst synthetisierte Schul- und Bediengeräusche. NumPy, Python 3."""
import wave,math
from pathlib import Path
import numpy as np
R=48000
T=40
rng=np.random.default_rng(45131)
tau=2*math.pi
def tm(d):return np.arange(int(d*R))/R
def tone(phase):return np.sin(tau*phase)
def ramp(x):return np.sin(np.clip(x,0,1)*math.pi*.5)**2
def env(t,atk,fall):return ramp(t/atk)*np.exp(-t/fall)
def nb(t,f,w):
    a=rng.standard_normal(len(t))
    spec=np.fft.rfft(a)
    k=np.fft.rfftfreq(len(a),1./R)
    y=np.fft.irfft(spec*np.exp(-.5*((k-f)/w)**2)*(1-np.exp(-(k/130)**2)),len(t))
    return y/np.std(y)
def amp(db):return 10**(db*.05)
def norm(a):return a/(np.max(np.abs(a))+1e-8)
out=np.zeros((R*T,2))
def put(st,y,db,pan=0,tail=False):
    dt=tm(len(y)/R+1/R)[:len(y)]
    a=norm(y)*amp(db)*ramp((dt[-1]-dt)/min(.01,dt[-1]/9))
    i=round(R*st)
    if i<0:raise ValueError(st)
    b=a[:,None]*np.column_stack((np.sqrt(1-np.maximum(pan,0)),np.sqrt(1+np.minimum(pan,0))))
    for offset,g in [(0,1),(.0147,.067),(.0301,.037)]+([(.056,.067),(.088,.038),(.119,.021),(.193,.015)] if tail else []):
        j=i+round(R*offset)
        out[j:j+len(b)]+=b[:max(0,len(out)-j),::-1 if offset else 1]*g
def bell(st,db,count,p):
    # Metal gong. Each hammer hit injects partials into the still vibrating bell.
    t=tm(.057*count+.82)
    y=t*0
    hit=.002
    for i in range(count):
        u=np.maximum(0,t-hit)
        v=rng.uniform(.7,1.) if i else 1.24
        rate=1.+rng.normal(0,.00048)
        for f,a,d in ((614,.26,.085),(988,.72,.127),(995,.32,.115),(1557,1.,.092),(1565,.34,.123),(2282,.34,.127),(2869,.39,.066),(3477,.28,.05),(4792,.27,.033),(5820,.11,.020),(8311,.067,.017)):
            y+=a*v*tone(f*rate*u+.046*(1-np.exp(-u/.002)))*env(u,.0005,d)
        y+=v*(1.12*nb(t,2800,1911)+.56*tone(272*u))*env(u,.00025,.0029)
        y+=.55*v*tone(123*u)*env(u,.002,.013)
        hit+=.055+rng.normal(0,.002)
    y+=ramp(t/.012)*ramp((hit-t+.05)/.08)*(.064*nb(t,358,125)+.074*tone(101*t))
    y=np.tanh(2.4*norm(y))
    put(st,y,db,p,True)
def leaf(end,db,side,d=.275):
    t=tm(d+.14);q=t/d;s=q**1.25
    g=lambda mu,sigma:np.exp(-.5*((q-mu)/sigma)**2)
    a=nb(t,1300,650)*.24*g(.64,.24)+nb(t,3550,1230)*.33*g(.39,.15)+nb(t,6500,1941)*.15*g(.72,.18)
    a*=.7+.3*np.sin(2*np.pi*(37*t+12*t*t))
    a+=.35*nb(t,390,170)*g(.835,.074)
    a+=.46*nb(t,174,48)*g(.997,.039)
    a+=.15*nb(t,2600,1244)*g(1.02,.054)
    for k in range(18):
        a+=nb(t,3200,2100)*rng.uniform(.027,.176)*g(rng.uniform(.12,1.05),rng.uniform(.0015,.0067))
    put(end-d,a*ramp(t/.025),db,side*.6*(np.clip(2*s-1,-1,1)))
def whoosh(end,db,side,d=.32):
    t=tm(d+.16);q=t/d
    x=tone(155*t-88*t*t)*.26+nb(t,245,148)*.5
    x+=nb(t,680,360)*.38*np.exp(-((q-.68)/.31)**2)+nb(t,1970,811)*.14*np.exp(-((q-.81)/.17)**2)
    x*=ramp(q)*ramp((d+.16-t)/.185)
    put(end-d,x,db,side*(ramp(q)-.5))
def thump(st,db,p=0):
    t=tm(.26)
    y=tone(81*t+2.7*(1.-np.exp(-t/.014)))*env(t,.0016,.052)+.2*nb(t,168,91)*env(t,.001,.038)
    put(st,y,db,p)
def tap(st,db,p=0,ty=False):
    t=tm(.112)
    y=t*0
    vel=rng.uniform(.93,1.15)
    for dt,k in [(0,1),(.018 if not ty else .035,.42)]:
        u=np.maximum(0,t-dt)
        y+=k*(.47*nb(t,2390,1310)+.16*nb(t,6211,1950))*env(u,.00028,.0042)
        y+=k*tone((506 if ty else 352)*vel*u)*env(u,.0006,.009)
        y+=k*.52*tone(1178*vel*u)*env(u,.0004,.005)
    put(st,y,db,p)
def ding(st,midi,db,p):
    t=tm(.57);f=440*2**((midi-69)/12)
    y=tone(f*t+.01*env(t,.002,.06))*env(t,.004,.119)+tone(2.003*f*t)*env(t,.003,.052)*.32+tone(3.018*f*t)*env(t,.002,.03)*.113
    put(st,y,db,p,True)
def marker(st,db,p):
    t=tm(.258);u=t/.225
    y=nb(t,1478,666)*.44+nb(t,4100,1942)*.16+nb(t,312,124)*.18
    y+=.163*tone(878*t+96*t*t+nb(t,14,9)*.026)
    y*=ramp(u*10)*ramp((1-u)*7)*(.86+.14*tone(52*t))
    put(st,y,db,p+.17*(u-.5))
# First period, teacher and login
bell(.018,-5.45,16,-.18)
leaf(3.43,-12.1,1,.325)
thump(3.49,-10.65)
tap(5.52,-10.7,.18)
whoosh(6,-14,1)
for t in [6.91,7.,7.07,7.17,7.31,7.39,7.46,7.58,7.66,7.76,7.84,8.06,8.13,8.24,8.36,8.47,8.53,8.68]:
    tap(t,rng.uniform(-22,-17),rng.uniform(-.24,.24),True)
tap(9.46,-10.4,.28)
whoosh(9.995,-13,-1,.38)
for k in range(3):
    st=10.14+.15*k
    leaf(st,-13.1,(1 if k!=1 else -1),.18)
    thump(st,-15,k*.32-.32)
    ding(st,[76,79,83][k],-18.2,k*.32-.32)
whoosh(14,-15,-1)
tap(15.58,-10.9,.26)
ding(15.62,79,-19.2,.15)
tap(18.42,-10.5,.14)
ding(18.45,88,-16.3,.16)
leaf(18.99,-13.9,1,.32)
bell(19.007,-10.5,9,.2)
leaf(20.96,-13,-1,.25)
whoosh(21,-16,-1,.38)
tap(22.62,-10,.17)
whoosh(23,-15,1,.211)
for t,n,p in [(24.36,76,-.15),(25.24,79,.16)]:
    marker(t-.108,-13.2,p)
    ding(t+.063,n,-18,p)
whoosh(26,-15,-1,.2)
tap(27.8,-10.5,.14)
ding(27.827,83,-16,.13)
whoosh(29,-15,1,.21)
tap(30.42,-10.8,-.05)
tap(30.57,-13.7,.03)
tap(31.52,-10.5,.12)
ding(31.6,79,-17.9,.04)
ding(31.715,83,-18.7,.11)
whoosh(32,-12.7,-1,.29)
tap(36.3,-10.65,.21)
ding(36.34,83,-17,-.1)
ding(36.46,88,-16,.15)
leaf(37,-14.2,1,.291)
whoosh(37,-13,1,.46)
thump(37,-10.8)
assert max(np.abs(out).ravel())<.99999
with wave.open(str(Path(__file__).with_suffix('.wav')),'wb') as w:
    w.setparams((2,2,R,0,'NONE',''))
    w.writeframes((out*32767).astype('<i2').tobytes())
for label,s,e in [('BELL',0,2),('SFX',2,40)]:
    x=out[int(s*R):int(e*R)]
    print(label,'peak %.1f rms %.1f'%(20*np.log10(abs(x).max()),20*np.log10(np.sqrt(np.mean(x*x)))))
