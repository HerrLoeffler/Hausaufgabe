"""Usage: python mux.py silent.mp4 GradeCrew.mp4, with PyAV >= 16 installed."""
from pathlib import Path
from sys import argv
from hashlib import sha256
import av
src,dst=map(Path,argv[1:])
assert src.resolve()!=dst.resolve() and not dst.exists()
digest=sha256()
with av.open(str(src)) as inp, av.open(str(Path(__file__).with_name('score.wav'))) as wav, av.open(str(dst),'w',options={'movflags':'+faststart'}) as out:
    vin=inp.streams.video[0]
    vout=out.add_stream_from_template(vin)
    aout=out.add_stream("aac",rate=48000)
    aout.layout="stereo"
    aout.bit_rate=224000
    out.metadata['title']='GradeCrew'
    audio=iter(wav.decode(audio=0))
    af=next(audio,None)
    total=0
    for pkt in inp.demux(vin):
        if pkt.dts is None:continue
        pos=pkt.dts*pkt.time_base
        while af is not None and af.time<pos+.04:
            for ap in aout.encode(af):out.mux(ap)
            af=next(audio,None)
        digest.update(bytes(pkt))
        pkt.stream=vout
        out.mux(pkt)
        total+=1
    while af is not None:
        for ap in aout.encode(af):out.mux(ap)
        af=next(audio,None)
    for ap in aout.encode(None):out.mux(ap)
with av.open(str(dst)) as final:
    v=final.streams.video[0]
    a=final.streams.audio[0]
    verify=sha256()
    for pkt in final.demux(v):
        if pkt.dts is not None:verify.update(bytes(pkt))
    print(v.width,v.height,v.average_rate,v.frames,'frames',v.duration*v.time_base,'sec',a.codec_context.name,a.duration*a.time_base,'sec','passthrough',verify.digest()==digest.digest())
    assert verify.digest()==digest.digest() and v.frames==total
