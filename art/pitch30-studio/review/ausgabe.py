"""Use the existing footage from the seven-scene Blender shoot. No image re-encoding."""
from pathlib import Path
import av, hashlib, subprocess, sys
from fractions import Fraction
base,dst,track=map(Path,sys.argv[1:])
dst.mkdir(exist_ok=True,parents=True)
def mix(source,output):
    with av.open(str(source)) as src, av.open(str(track)) as wav, av.open(str(output),'w',options={'movflags':'+faststart'}) as out:
        vi=src.streams.video[0]
        vo=out.add_stream_from_template(vi)
        ao=out.add_stream('aac',rate=48000);ao.layout='stereo';ao.bit_rate=288000
        out.metadata.update(title='GradeCrew · Vom Testentwurf zur Bewertung',artist='GradeCrew',comment='Produktdemo mit fiktiven Daten')
        samples=iter(wav.decode(audio=0));a=next(samples,None)
        for packet in src.demux(vi):
            if packet.dts is None:continue
            while a is not None and a.time<packet.dts*packet.time_base+.08:
                for p in ao.encode(a):out.mux(p)
                a=next(samples,None)
            packet.stream=vo
            out.mux(packet)
        while a is not None:
            for p in ao.encode(a):out.mux(p)
            a=next(samples,None)
        for p in ao.encode(None):out.mux(p)
    def digest(p):
        with av.open(str(p)) as f:
            s=f.streams.video[0];snd=f.streams.audio[0]
            assert s.frames==900 and s.average_rate==30 and s.duration*s.time_base==snd.duration*snd.time_base==30
            h=hashlib.sha256()
            for chunk in f.demux(s):h.update(bytes(chunk))
            return h.hexdigest()
    assert digest(source)==digest(output)
    print(output,output.stat().st_size,hashlib.sha256(output.read_bytes()).hexdigest())
mix(base/'film/GradeCrew-Pitch-4K.mp4',dst/'GradeCrew-Deck-4K.mp4')
mix(base/'film/GradeCrew-Web.mp4',dst/'Deck-HD.mp4')
# Write an uncompressed native Blender stream, preserving every byte outside the packed stereo PCM.
original=base/'film/GradeCrew-Pitch.blend'
assert hashlib.sha256(original.read_bytes()).hexdigest()=='bb9991db408633dd69594bb9bdc7d8460d9f95331ae6ae3b47b4a82176bb1d53'
raw=subprocess.check_output(['node','-e',"process.stdout.write(require('node:zlib').zstdDecompressSync(require('node:fs').readFileSync(process.argv[1])))",str(original)])
old=(base/'mix/GradeCrew-Stimmen.wav').read_bytes()
new=track.read_bytes()
assert raw.startswith(b'BLENDER17-01v0502') and raw[-32:-28]==b'ENDB'
assert len(new)==len(old)==5760044 and old[:44]==new[:44] and raw.count(old)==1
p=dst/'GradeCrew-Deck.blend'
p.write_bytes(raw.replace(old,new,1))
check=p.read_bytes()
assert check.count(new)==1 and check.replace(new,old)==raw
print(p.name,len(check),hashlib.sha256(check).hexdigest())
