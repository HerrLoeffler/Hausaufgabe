"""Glass & Ink. Original instrumental score for a 20-second GradeCrew short."""
from array import array
from math import sin, pi, tau, exp, tanh, sqrt
from random import Random
from functools import lru_cache
from pathlib import Path
import wave
R = 48000
N = 20 * R
rng = Random(13473)
L, D = [0.] * N, [0.] * N

@lru_cache(None)
def timbre(key, typ):
    freq=440*2**((key-69)/12)
    w=tau*freq/R
    if typ=='felt':
        return array('f', ((1-exp(-i/(.004*R)))*exp(-i/(.44*R))*
            (.75*sin(w*i)+.25*sin(1.002*w*i)+
             .34*sin(2.0007*w*i)*exp(-i/(.3*R))+
             .18*sin(3.002*w*i)*exp(-i/(.13*R))+
             .13*sin(5.008*w*i)*exp(-i/(.044*R))) for i in range(3*R)))
    if typ=='glass':
        return array('f', ((1-exp(-i/(.006*R)))*exp(-i/(.8*R))*
            (.7*sin(w*i)+.25*sin(1.001*w*i)+.15*sin(3.002*w*i)*exp(-i/(.44*R))+
            .12*sin(4.012*w*i)*exp(-i/(.09*R))) for i in range(4*R)))
    if typ=='bass':
        return array('f', ((1-exp(-i/(.03*R)))*exp(-i/(1.3*R))*
            (.9*sin(w*i)+.26*sin(2*w*i)+.12*sin(3*w*i))*min(1,(2.2*R-i)/(.35*R)) for i in range(int(2.2*R))))
    return array('f', ((1-exp(-i/(.4*R)))*min(1,(2.75*R-i)/(.95*R))*
        (.43*sin(w*i)+.29*sin(1.003*w*i)+.28*sin(.995*w*i)+
        .20*sin(1.997*w*i)+.08*sin(3.003*w*i)+.046*sin(3.997*w*i)) for i in range(int(2.75*R))))

def note(tm,key,amp,typ='felt',pan=0):
    buf=timbre(key,typ)
    start=round(tm*R)
    l,r=amp*sqrt(1-pan),amp*sqrt(1+pan)
    for j in range(min(len(buf),N-start)):
        y=buf[j]
        L[start+j]+=l*y
        D[start+j]+=r*y

# Six-eight pulse. Harmonic changes every two seconds.
harmony = [(38,[50,57,61,64,66]),(33,[49,57,61,64,71]),(35,[47,54,59,62,69]),
           (31,[47,55,59,62,69]),(38,[50,57,62,64,66]),(42,[49,57,61,66,69]),
           (31,[47,55,59,62,66]),(33,[52,57,59,62,64]),(38,[50,57,61,64,66]),(38,[50,57,62,64,66])]
for k,(bass,voicing) in enumerate(harmony):
    t=k*2
    if k==9:break
    for j,key in enumerate(voicing[:4]):
        note(t+.014*j,key,.092 if k>=2 else .072,'air',(-.57,.48,-.38,.42)[j])
    note(t,bass,.28 if k>0 else .19,'bass')
    idx=[0,1,3,2,4,1] if k%2==0 else [0,2,1,3,2,1]
    if k==0:idx=[0,1,3,2]
    if k==8:idx=[0,1,2,4]
    for j,n in enumerate(idx):
        note(t+j/3+.011*rng.random(),voicing[n],(.20,.12,.17,.14,.12,.11)[j],'felt',-.39+.14*n)
    if 2<=k<=7:
        for j in (1,3,5):
            note(t+j/3+.166,voicing[2]+12,.042,'felt',rng.uniform(-.6,.6))
motif=[(.04,69),(.70,74),(1.38,76),(2.04,73),(3.36,69),
       (4.04,71),(4.70,74),(5.38,78),(6.04,76),(7.04,74),(7.71,71),
       (8.04,69),(8.70,74),(9.38,76),(10.04,78),(10.70,81),(11.38,76),
       (12.04,79),(13.04,78),(13.70,74),(14.04,76),(15.04,73),(15.70,69),
       (16.04,74),(16.70,78),(17.38,81),(18.04,86)]
for t,n in motif:
    note(t,n,.16 if n<80 else .105,'felt',.14)
    note(t+.006,n,.078 if n<80 else .055,'glass',-.11)
for t in (4,8,12,16):
    for j in range(-R,R):
        i=t*R+j
        a=exp(-abs(j)/(.19*R))*.03
        for chan in (L,D):
            chan[i]+=a*(rng.random()-.5)
    note(t+.02,{4:83,8:81,12:83,16:86}[t],.052,'glass',-.33)
note(17.92,50,.12,'felt')
note(17.96,57,.10,'felt')
note(18.0,62,.13,'felt')
# Cross-feed with short early and diffuse long reflections.
for delay,vol in ((.043,.13),(.071,.12),(.119,.095),(.179,.11),(.333,.14),(.506,.105)):
    d=round(delay*R)
    for i in range(d,N):
        L[i]+=D[i-d]*vol
        D[i]+=L[i-d]*vol
peak=max(max(L),max(D),-min(L),-min(D))
out=array('h')
for i in range(N):
    fade=min(1.,i/(R*.015),(N-1-i)/(R*1.35))**1.3
    for chan in (L,D):
        out.append(round(21300*tanh(chan[i]*1.7/peak)*fade))
with wave.open(str(Path(__file__).with_name('score.wav')),'wb') as f:
    f.setparams((2,2,R,N,'NONE','NONE'))
    f.writeframes(out.tobytes())
print('Glass & Ink',N,'samples per channel. peak:',max(map(abs,out)),'rms:',round(sqrt(sum(v*v for v in out)/len(out))))
