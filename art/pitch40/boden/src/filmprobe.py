"""Einzelbildprüfung, H.264 + exakt vier Sekunden des neu komponierten Stücks."""
from pathlib import Path
from fractions import Fraction
import numpy as np,av,hashlib,wave,json
from PIL import Image
w=Path(__file__).resolve().parent.parent
proof=w/'proof'
def build(test=False):
    p=proof/'schnitt-test.mp4' if test else w/'output'/'GradeCrew-Bewegungsprobe.mp4'
    with wave.open(str(w/'music'/'score.wav'),'rb') as f:
        y=np.frombuffer(f.readframes(192000),dtype='<i2').reshape(-1,2).T.astype('f')/32768
    y[:,-23040:]*=np.cos(np.linspace(0,np.pi/2,23040))**2
    y*=1.24
    assert abs(y).max()<1
    n=0;h=set();diffs=[];prev=None
    with av.open(str(p),'w',format='mp4',options={'movflags':'+faststart'}) as out:
        out.metadata['title']='GradeCrew · Bewegungsprobe 03.1'
        v=out.add_stream('libx264',rate=30)
        v.width=1920;v.height=1080;v.pix_fmt='yuv420p'
        v.options={'crf':'14','preset':'fast','threads':'4','g':'30'}
        a=out.add_stream('aac',rate=48000);a.layout='stereo';a.bit_rate=224000
        for i in range(120):
            source=proof/'vorschau'/('bild-%04d.jpg'%(i%15+1 if test else i+1))
            h.add(hashlib.sha256(source.read_bytes()).digest())
            with Image.open(source) as im:
                assert im.size==(1920,1080)
                c=np.array(im.resize((240,135)),dtype='f')
                if prev is not None:diffs.append(round(float(abs(c-prev).mean()),4))
                prev=c
                fr=av.VideoFrame.from_image(im)
                fr.pts=i;fr.time_base=Fraction(1,30)
                for packet in v.encode(fr):out.mux(packet)
            while n<1600*(i+1):
                fr=av.AudioFrame.from_ndarray(np.ascontiguousarray(y[:,n:n+1024]),format='fltp',layout='stereo')
                fr.sample_rate=48000;fr.pts=n;fr.time_base=Fraction(1,48000)
                n+=fr.samples
                for packet in a.encode(fr):out.mux(packet)
        for st in (v,a):
            for packet in st.encode():out.mux(packet)
    with av.open(str(p)) as inp:
        st=inp.streams.video[0];au=inp.streams.audio[0]
        times=[x.pts*x.time_base for x in inp.decode(st)]
        assert st.width==1920 and st.height==1080 and times==[Fraction(i,30) for i in range(120)] and st.duration*st.time_base==4 and au.duration*au.time_base==4
    with av.open(str(p)) as inp:
        assert sum(fr.samples for fr in inp.decode(audio=0))>=192000
    print(len(times),len(h),min(diffs),max(diffs),p.stat().st_size)
    if not test:
        assert len(h)==120 and max(diffs)<6.
        (proof/'video.json').write_text(json.dumps({'modelFrames':120,'fps':30,'resolution':[1920,1080],'duration':4,'audioHz':48000,'changes':diffs},indent=2))
if __name__=='__main__':
    import sys
    build('--test' in sys.argv)
