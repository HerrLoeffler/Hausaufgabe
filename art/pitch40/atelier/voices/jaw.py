"""Kieferöffnung für die 1 200 gerenderten Bilder, pro Tier und pro Bild.
Die Spektralkurve wird aus den tatsächlichen Takes abgeleitet. Unstimmhafte
Laute erhalten weniger Öffnung als Vokale. Mundschluss bei b und m von Hand.
"""
from pathlib import Path
import numpy as np
import json,wave
OUT=Path(__file__).resolve().parent
FPS=30
SR=48000
with wave.open(str(OUT/'dialog.wav')) as w:
    assert (w.getframerate(), w.getnchannels(), w.getsampwidth(), w.getnframes())==(SR,2,2,SR*40)
    v=np.frombuffer(w.readframes(-1),'<i2').astype('f8').reshape(-1,2)/32768
    assert (v[:,0]==v[:,1]).all()
x=v[:,0]
cues=json.loads((OUT/'dialog.json').read_text())['lines']

def spec(x,sr):
    # 42 ms Hann analysis with 5 ms spacing
    n=2016;d=240
    tx=np.arange(0,len(x),d)/sr
    split=np.lib.stride_tricks.sliding_window_view(np.pad(x,(n//2,n//2),'constant'),n)[::d][:len(tx)]
    A=np.empty((len(tx),5))
    bins=np.fft.rfftfreq(n,1/sr)
    for i in range(0,len(tx),256):
        y=abs(np.fft.rfft(split[i:i+256]*np.hanning(n),axis=1))**2
        for j,(f,g) in enumerate([(65,300),(300,680),(680,1190),(1190,3350),(3350,11900)]):
            A[i:i+256,j]=np.sqrt(y[:,(bins>=f)&(bins<g)].sum(axis=1))*2/n
    return tx,A
T,A=spec(x,SR)
time=(np.arange(1200)+.5)/FPS
def show():
    for line in cues:
        print(line['line'],line['text'])
        i=round(line['say_from']*30);j=round(line['say_to']*30)
        st=A[np.round(time*200).astype('i')][i:j]
        bars=np.maximum(0,np.minimum(9,np.rint((20*np.log10(st+1e-8)+50)/4))).astype('i')
        print(str(i).rjust(5),''.join(str((k//10)%10) for k in range(i,j)))
        print('     ',''.join(str(k%10) for k in range(i,j)))
        for k,b in enumerate(bars.T):print('    '+str(k),''.join(' .:-=+*#%@'[v] for v in b))
# 0-based frame offsets from a syllable audition. The closest two frames touch
# for a lip consonant. A beak follows the same rhythm at its own reduced angle.
closure={
 1:[(30,31,'bin')], 2:[(77,78,'Remy'),(116,117,'mitten'),(138,139,'Arbeit')],
 3:[], 4:[(204,205,'mir'),(218,219,'Thema')],5:[(330,331,'mal')],6:[(427,428,'machen')],
 7:[],8:[(954,955,'behalte'),(984,985,'Ergebnisse'),(997,998,'im Blick')],
 9:[(1154,1155,'Martin')]}
def art():
    names=['coco','remy','emmi','wilma']
    v={n:np.zeros(len(time)) for n in names}
    def sat(x):
        y=np.clip(x,0,1)
        return y*y*(3-2*y)
    def db(x):return 20*np.log10(x+1e-8)
    def blur(x,std):
        k=np.arange(-24,25)
        b=np.exp(-.5*(k/std)**2)
        return np.convolve(x,b/b.sum(),mode='same')
    for cue in cues:
        i=cue['line'];n=cue['speaker'];lo=cue['say_from'];hi=cue['say_to']
        use=(T>=lo-.04)&(T<=hi+.02)
        # Open vowels favor the first two oral formants. Consonants tend to
        # be dominated by nasal hum below 300 Hz or by high sibilant noise.
        low,mid,high,form,air=A[use].T
        p=np.sqrt(.09*low**2+.6*mid**2+1.15*high**2+.61*form**2)
        norm=np.percentile(p,92)
        vote=sat((db(p/norm)+28)/30)
        breath=sat((db(air/norm)+32)/23)
        vowel=(.42*high+.16*mid+.18*form)/(.03*norm+low+mid+high+form+air)
        vshape=np.clip(.39+1.78*vowel,.45,.98)
        opening=vote*vshape+.17*breath*(1-vote)
        opening=blur(opening,2.4)
        opening=opening/np.percentile(opening,98)*(.90 if i in (3,4) else .83)
        out=np.interp(time+.012,T[use],opening,left=0,right=0)
        # Preserve readable maxima within the frame window. Gently move into
        # a vowel and release to neutral without chattering between vowels.
        out=np.convolve(out,[.14,.72,.14],'same')
        out[time<lo-.045]=0
        out[time>hi+.02]=0
        for a,b,nm in closure[i]:
            for j in range(a,b+1):out[j]=0
            out[a-1]*=.53;out[b+1]*=.69
        out[out<.045]=0
        out=np.minimum(1,out)
        v[n]=np.maximum(v[n],out)
        print('%s #%d'%(n,i),''.join(' .:-=+*#%@'[round(9*q)] for q in out[(time>=lo-.05)&(time<=hi)]))
        assert np.max(out)>.55
    assert (np.sum(np.stack(list(v.values()))>0,axis=0)<=1).all()
    for n,q in v.items():
        assert q.shape==(1200,) and np.all(q>=0) and np.all(q<=1)
        assert np.max(q[450:868])==0
        print(n,int(np.sum(q>0)),round(np.max(q),3))
    data={n:[round(float(x),4) for x in v[n]] for n in names}
    (OUT/'mouth.json').write_text(json.dumps(data,separators=(',',':'))+'\n')
if __name__=='__main__':art()
