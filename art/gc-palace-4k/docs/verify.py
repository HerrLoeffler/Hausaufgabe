"""Decode the complete 20-second GradeCrew film and check timing and format."""
from pathlib import Path
import hashlib
import sys
import av

path = Path(sys.argv[1])
with av.open(str(path)) as clip:
    assert len(clip.streams.video) == len(clip.streams.audio) == 1
    v, a = clip.streams.video[0], clip.streams.audio[0]
    assert (v.width, v.height, v.average_rate) == (3840, 2160, 24)
    assert v.time_base * v.duration == 20
    assert a.time_base * a.duration == 20 and a.rate == 48_000 and a.channels == 2
    v.thread_type = 'AUTO'
    v.thread_count = 6
    count, samples = 0, 0
    for frame in clip.decode(video=0, audio=0):
        if isinstance(frame, av.VideoFrame):
            assert (frame.width, frame.height) == (3840, 2160)
            assert frame.pts * frame.time_base * 24 == count
            count += 1
        else:
            samples += frame.samples
    assert count == 480
    assert 960000 <= samples < 961024 # last AAC packet may include padding
    print(v.codec_context.name, v.width, v.height, v.average_rate, count, 'frames')
    print(a.codec_context.name, a.rate, a.channels, samples, 'decoded samples per channel')
    print('Duration 20 s for both streams')
digest = hashlib.sha256()
with path.open('rb') as film:
    for block in iter(lambda: film.read(1024 * 1024), b''):
        digest.update(block)
print('SHA256', digest.hexdigest())
