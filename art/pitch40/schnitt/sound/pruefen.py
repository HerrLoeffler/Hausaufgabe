"""AAC-LC round-trip as a preview of the video export, performed in memory."""
import io, av, json
from voices import read, SR, est_peak, loud
from fractions import Fraction
import numpy as np
from pathlib import Path
data={}
for name in ['pur','mix']:
    f=io.BytesIO()
    y=read(Path(name+'.wav'),2).astype('f')
    with av.open(f,'w',format='mp4') as out:
        s=out.add_stream('aac',rate=SR)
        s.layout='stereo';s.bit_rate=224000
        for i in range(0,len(y),1024):
            fr=av.AudioFrame.from_ndarray(np.ascontiguousarray(y[i:i+1024].T),format='fltp',layout='stereo')
            fr.sample_rate=SR;fr.time_base=Fraction(1,SR);fr.pts=i
            for packet in s.encode(fr):out.mux(packet)
        for packet in s.encode(None):out.mux(packet)
    f.seek(0)
    with av.open(f) as inp:
        st=inp.streams.audio[0]
        assert st.time_base*st.duration==30
        a=np.concatenate([f.to_ndarray() for f in inp.decode(st)],axis=1).T
    # Ignore AAC's final padding packet outside the MP4 edit list.
    a=a[:len(y)]
    assert a.shape==y.shape
    p=est_peak(a)
    data[name]={'bitrate':224000,'dBTP':round(p,2),'LUFS':round(loud(a),2),'seconds':len(a)/SR,'tailPeak':float(np.max(abs(a[-3200:])))}
    assert p< -1.0
print(data)
Path('aac-check.json').write_text(json.dumps(data,indent=2))
