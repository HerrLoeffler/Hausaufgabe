"""Write a second soundtrack without touching or re-encoding the original video."""
from pathlib import Path
import os, hashlib
import av


def remix(source, audio, output, rate=48000, duration=40, bitrate=256000):
    output = Path(output)
    if output.exists():
        raise FileExistsError(output)
    temp = output.with_name(f".{output.stem}-{os.getpid()}.part.mp4")
    packets = hashlib.sha256()
    check = hashlib.sha256()
    try:
        with av.open(str(source)) as primary, av.open(str(audio)) as sound, av.open(
                str(temp), 'w', format='mp4', options={'movflags':'+faststart'}) as out:
            video = primary.streams.video[0]
            a = sound.streams.audio[0]
            if not (a.rate == rate and a.channels == 2 and a.duration*a.time_base ==
                    video.duration*video.time_base == duration):
                raise ValueError(f'Expected {duration} s MP4 and matching stereo WAV at {rate} Hz')
            out.metadata.update(title='GradeCrew', artist='GradeCrew')
            vout = out.add_stream_from_template(video)
            aout = out.add_stream('aac', rate=rate)
            aout.layout = 'stereo'
            aout.bit_rate = bitrate
            samples = iter(sound.decode(audio=0))
            current = next(samples)
            for packet in primary.demux(video):
                if packet.dts is None:
                    continue
                while current is not None and current.time < packet.dts*packet.time_base + 0.04:
                    for part in aout.encode(current):
                        out.mux(part)
                    current = next(samples,None)
                packets.update(bytes(packet))
                packet.stream = vout
                out.mux(packet)
            while current is not None:
                for part in aout.encode(current):
                    out.mux(part)
                current = next(samples, None)
            for part in aout.encode(None):
                out.mux(part)
        with av.open(str(temp)) as film:
            for packet in film.demux(video=0):
                if packet.dts is not None:
                    check.update(bytes(packet))
        if check.digest() != packets.digest():
            raise ValueError('H.264 packet payload changed')
        print(f'{output.name} · unchanged H.264 payload SHA256 {check.hexdigest()}')
        temp.replace(output)
    finally:
        temp.unlink(missing_ok=True)
