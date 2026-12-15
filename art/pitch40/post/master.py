"""GradeCrew 40 s pitch. Encode Blender JPEG/PNG sequences and verify the MP4s.
Requires Python 3.11+, PyAV 16.1, NumPy and Pillow. No network or GPU needed.
"""
from __future__ import annotations
import argparse, hashlib, io, json, math, os, sys, time, threading
from collections import deque
from concurrent.futures import ThreadPoolExecutor
from contextlib import ExitStack
from fractions import Fraction
from pathlib import Path
import av
from av.video.reformatter import VideoReformatter
import numpy as np
from PIL import Image, ImageDraw, ImageFont

FPS, SR = 30, 48_000
CLOCK = Fraction(1, FPS)
MASTER, WEB = "GradeCrew-Pitch-40s-4K.mp4", "GradeCrew-Web.mp4"
NAMES = ['Schulglocke','Anmeldung','Remy','Aufgaben','Emmi','Klassenraum','Secure','Verben','Koordinaten','Rabatt','Wilma','GradeCrew']
CUTS = (3.5, 6, 10, 14, 19, 21, 23, 26, 29, 32, 37)
SHOTS = [2, 4.9, 8.95, 11.5, 17.68, 20.25, 22, 25.55, 28.5, 31.18, 35.6, 39.05]
COUNT = FPS * 40


def still_frame(time_s):
    # Match the studio's Math.round when a cue is exactly halfway between frames.
    return math.floor(time_s * FPS + 0.5)


def require(test, message):
    if not test:
        raise ValueError(message)


def digest(path):
    with path.open('rb') as src:
        return hashlib.file_digest(src, 'sha256').hexdigest()


def read_frame(directory, pattern, index, timeout, size, cancel=None):
    """Wait for the actual image trailer, including on the final frame."""
    candidates = ([directory / (pattern % (index + 1))] if pattern else
                  [directory / f"GC-{index+1:04d}.{ext}" for ext in ("jpg", "png", "jpeg")])
    start = time.monotonic()
    report = start + 30
    while True:
        if cancel is not None and cancel.is_set():
            raise InterruptedError("Sequence processing interrupted")
        for path in candidates:
            try:
                if path.stat().st_size < 32:
                    continue
                with path.open('rb') as f:
                    f.seek(-8, os.SEEK_END)
                    if not f.read().endswith((b'\xff\xd9', b'IEND\xaeB\x60\x82')):
                        continue
                    f.seek(0)
                    data = f.read()
            except FileNotFoundError:
                continue
            with av.open(io.BytesIO(data), 'r') as image:
                raw = next(image.decode(video=0))
                require(not raw.is_corrupt, f"Corrupt frame {path}")
                require((raw.width, raw.height) == size, f"{path} expected {size}, got {raw.width}x{raw.height}")
                if raw.format.name in ("rgba", "bgra", "rgba64be", "rgba64le"):
                    # Refuse to hide accidental transparent renders.
                    require(raw.to_ndarray(format='rgba')[:, :, 3].min() == 255, f"Transparent PNG {path}")
                # Blender JPEG and RGB PNG use full-range levels. Convert once
                # to limited-range HDTV and mark the resulting pixels explicitly.
                if raw.format.name.startswith('yuv'):
                    # An RGB intermediate prevents double rounding when
                    # libswscale converts JPEG 601 into video-range 709.
                    raw = raw.reformat(format='rgb24', src_colorspace='ITU601', src_color_range='JPEG')
                yuv = VideoReformatter().reformat(raw, format='yuv420p',
                       src_colorspace='ITU601', dst_colorspace='ITU709',
                       src_color_range='JPEG', dst_color_range='MPEG')
                yuv.color_range = 1
                yuv.colorspace = 1
                half = VideoReformatter().reformat(yuv, width=size[0]//2, height=size[1]//2,
                       format='yuv420p', interpolation='LANCZOS',
                       src_colorspace='ITU709', dst_colorspace='ITU709',
                       src_color_range='MPEG', dst_color_range='MPEG')
                for frame in (yuv, half):
                    frame.color_range = frame.colorspace = 1
                    frame.time_base = CLOCK
                    frame.pts = index
                    frame.pict_type = 0  # JPEG stills are marked I frames
                return yuv, half
        now = time.monotonic()
        if now - start > timeout:
            raise TimeoutError(f"No complete image after {timeout} s: {candidates}")
        if now >= report:
            print(f"Waiting for frame {index+1} ({now-start:.0f} s)", flush=True)
            report += 30
        time.sleep(0.10)


class Export:
    def __init__(self, stack, filename, wav, size, web, preset, threads):
        self.container = stack.enter_context(av.open(str(filename), 'w', format='mp4', options={'movflags':'+faststart'}))
        self.container.metadata.update(title='GradeCrew', artist='GradeCrew')
        self.video = v = self.container.add_stream('libx264', rate=FPS)
        v.width, v.height = size
        v.pix_fmt = 'yuv420p'
        v.codec_context.color_range = 1
        v.codec_context.colorspace = v.codec_context.color_trc = v.codec_context.color_primaries = 1
        v.options = {'preset':preset, 'crf':'20' if web else '17',
                     'threads':str(max(2, threads//3) if web else threads),
                     'g':str(FPS*2), 'maxrate':'7M' if web else '32M',
                     'bufsize':'12M' if web else '48M', 'profile':'high',
                     'x264-params':'colorprim=bt709:transfer=bt709:colormatrix=bt709:force-cfr=1'}
        self.audio = self.container.add_stream('aac', rate=SR)
        self.audio.layout = 'stereo'
        self.audio.bit_rate = 160000 if web else 256000
        music = stack.enter_context(av.open(str(wav)))
        self.source = iter(music.decode(audio=0))
        self.current = next(self.source)

    def push(self, frame):
        for packet in self.video.encode(frame):
            self.container.mux(packet)
        while self.current is not None and (frame is None or self.current.time < (frame.pts+1)/FPS):
            for packet in self.audio.encode(self.current):
                self.container.mux(packet)
            self.current = next(self.source, None)
        if frame is None:
            for packet in self.audio.encode(None):
                self.container.mux(packet)


def encode(cfg, size=(3840,2160), count=COUNT):
    dest = cfg.output
    require(cfg.frames.is_dir(), f"No frames folder {cfg.frames}")
    with av.open(str(cfg.audio)) as wav:
        a = wav.streams.audio[0]
        require(a.channels==2 and a.rate==SR and a.time_base*a.duration==count*CLOCK,
                f"Expected exactly {float(count*CLOCK)}s stereo {SR}Hz WAV, got {a.channels} ch {a.rate}Hz {a.time_base*a.duration}s")
    outputs = [dest/name for name in (MASTER, WEB)]
    for p in outputs:
        require(cfg.replace or not p.exists(), f"{p} exists. Choose a new output directory or pass --replace")
    tmp = [p.with_name(f".{p.stem}-{os.getpid()}.part.mp4") for p in outputs]
    started = time.monotonic()
    print(f"Source {size[0]}×{size[1]} · {count} frames · {FPS} fps · {cfg.audio.name}")
    print("Audio SHA256", digest(cfg.audio))
    try:
        with ExitStack() as stack:
            full = Export(stack, tmp[0], cfg.audio, size, False, cfg.preset, cfg.threads)
            light = Export(stack, tmp[1], cfg.audio, tuple(n//2 for n in size), True, cfg.preset, cfg.threads)
            # At most three in-flight image pairs. libx264 uses its own worker threads.
            readers = stack.enter_context(ThreadPoolExecutor(max_workers=2))
            web = stack.enter_context(ThreadPoolExecutor(max_workers=1))
            cancel = threading.Event()
            stack.callback(cancel.set)
            queue = deque()
            previous = None
            def prepare(i):
                return read_frame(cfg.frames, cfg.pattern, i, cfg.timeout, size, cancel)
            for i in range(count + 3):
                if i < count:
                    queue.append(readers.submit(prepare, i))
                if i < 3:
                    continue
                big, small = queue.popleft().result()
                if previous is not None:
                    previous.result()
                previous = web.submit(light.push, small)
                full.push(big)
                number = i - 2
                if number == 1 or number % FPS == 0:
                    elapsed = time.monotonic()-started
                    print(f"{number:4d}/{count} submitted · {elapsed:.1f} s · {number/elapsed:.2f} fps", flush=True)
            previous.result()
            web.submit(light.push, None).result()
            full.push(None)
        for part, target in zip(tmp, outputs):
            part.replace(target)
        print(f"Both MP4s encoded in {time.monotonic()-started:.1f} s")
    finally:
        for part in tmp:
            part.unlink(missing_ok=True)


def frame_image(frame, width):
    rgb = VideoReformatter().reformat(frame, width=width, height=width*9//16,
            format='rgb24', src_colorspace='ITU709', src_color_range='MPEG',
            dst_color_range='JPEG', interpolation='LANCZOS')
    return Image.fromarray(rgb.to_ndarray())


def draw_sheet(images, filename, columns=5):
    w, h = 352, 198
    gutter, caption = 8, 24
    rows = math.ceil(len(images)/columns)
    sheet = Image.new("RGB",(columns*(w+gutter)+gutter,rows*(h+caption+gutter)+gutter),(14,20,45))
    draw = ImageDraw.Draw(sheet)
    font = ImageFont.load_default(size=15)
    for i, (frame, img) in enumerate(images):
        x = gutter+(i%columns)*(w+gutter)
        y = gutter+(i//columns)*(h+caption+gutter)
        sheet.paste(img, (x,y))
        draw.text((x+4, y+h+3), f"00:{frame//FPS:02}:{frame%FPS:02}     #{frame+1:03}", fill='white', font=font)
    sheet.save(filename, quality=91, subsampling=0)


def verify(path, size, count=COUNT, shots=SHOTS, cuts=CUTS):
    qc = path.parent / 'qc'
    qc.mkdir(exist_ok=True)
    master = path.name == MASTER
    captures = {still_frame(t):n for n, t in enumerate(shots)}
    picks = {k for k in range(FPS//2, count, FPS)} | {0, count-1}
    edges = {still_frame(t)+d for t in cuts for d in (-4,-1,0,3) if 0<=still_frame(t)+d<count}
    images, changes = [], []
    fno = samples = 0
    peak = energy = 0.
    with av.open(str(path)) as clip:
        require(len(clip.streams.video)==len(clip.streams.audio)==1, "One video, one audio expected")
        v, a = clip.streams.video[0], clip.streams.audio[0]
        require(v.profile=='High' and (v.width,v.height)==size and v.average_rate==FPS and v.frames==count and
                v.codec_context.name=='h264' and v.format.name=='yuv420p', "Bad video stream")
        require((v.codec_context.colorspace,v.codec_context.color_trc,v.codec_context.color_primaries,
                 v.codec_context.color_range)==(1,1,1,1), "BT.709 and limited range required")
        require(a.rate==SR and a.channels==2 and a.codec_context.name=='aac', "Bad audio stream")
        require(a.time_base*a.duration == v.time_base*v.duration == count*CLOCK, "Track lengths differ")
        v.thread_type='AUTO'
        v.thread_count=6 if master else 3
        for frame in clip.decode(video=0, audio=0):
            require(not frame.is_corrupt, f"Corrupt frame in {path.name}")
            if isinstance(frame, av.VideoFrame):
                require((frame.width,frame.height)==size and frame.pts*frame.time_base==fno*CLOCK,
                        f"Invalid size or timestamp at frame {fno+1}")
                if master:
                    if fno in captures:
                        n = captures[fno]
                        img = frame_image(frame, size[0])
                        img.save(qc/f"scene-{n+1:02}.jpg", quality=94, subsampling=0)
                        img.resize((384,216),Image.Resampling.LANCZOS).save(qc/f"thumb{n}.jpg",quality=89)
                    if fno in picks or fno in edges:
                        small = frame_image(frame, 352)
                        if fno in picks:
                            images.append((fno,small))
                        if fno in edges:
                            changes.append((fno,small))
                fno += 1
            else:
                require(frame.pts*frame.time_base*SR == samples, f"Audio discontinuity at {samples}")
                data=frame.to_ndarray()
                peak=max(peak,float(np.abs(data).max()))
                energy+=float(np.sum(data*data,dtype=np.float64))
                samples+=frame.samples
    required=int(count*CLOCK*SR)
    require(fno==count and required<=samples<required+1024,"Incorrect final frame/sample count")
    require(peak>0.0001 and math.isfinite(energy),"Audio is silent or invalid")
    if images:
        draw_sheet(images, qc/'contact.jpg')
    if changes:
        draw_sheet(changes, qc/'cuts.jpg',4)
    result=dict(name=path.name, bytes=path.stat().st_size, sha256=digest(path),
                resolution=list(size), fps=FPS, duration_s=float(count*CLOCK),
                frames=fno, format="H.264 High 4:2:0 BT.709", audio="AAC stereo 48 kHz",
                samples_per_channel=samples, padding_samples=samples-required,
                sample_peak_dbfs=round(20*math.log10(peak),2),
                rms_dbfs=round(10*math.log10(energy/(samples*2)),2))
    print(json.dumps(result,ensure_ascii=False),flush=True)
    if peak>=1:
        print(f"Warning {path.name}: AAC decoded peak at or above 0 dBFS", file=sys.stderr)
    return result


def verify_pair(dest,size=(3840,2160),count=COUNT,shots=SHOTS):
    with ThreadPoolExecutor(max_workers=2) as pool:
        a = pool.submit(verify,dest/MASTER,size,count,shots)
        b = pool.submit(verify,dest/WEB,tuple(n//2 for n in size),count,shots)
        reports = [a.result(),b.result()]
    stills = [dict(scene=n, label=name,frame=still_frame(t)+1) for n,(name,t) in enumerate(zip(NAMES,shots),1)]
    (dest/'qc'/'verification.json').write_text(json.dumps(dict(files=reports,stills=stills),indent=2,ensure_ascii=False)+'\n')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("frames",type=Path)
    parser.add_argument("audio",type=Path)
    parser.add_argument("output",type=Path)
    parser.add_argument("--pattern",help="Example: GC-%%04d.jpg. Automatic .jpg/.png if omitted")
    parser.add_argument("--timeout",type=float,default=1200,help="Seconds to wait for each image")
    parser.add_argument("--preset",default='fast',choices=('veryfast','faster','fast','medium'))
    parser.add_argument("--threads",type=int,default=10)
    parser.add_argument("--replace",action='store_true')
    actions = parser.add_mutually_exclusive_group()
    actions.add_argument("--verify-only",action='store_true')
    actions.add_argument("--remix",action='store_true',help='First argument is a folder with encoded MP4s. Supply a new audio file and new output folder.')
    parser.add_argument("--shots",type=float,nargs=len(SHOTS),default=SHOTS,help='Time in seconds for the twelve scene stills')
    cfg=parser.parse_args()
    require(all(still_frame(start) <= still_frame(t) < still_frame(end)
                for start,t,end in zip((0, *CUTS), cfg.shots, (*CUTS, 40))),
            "Each thumbnail must fall inside its chapter")
    cfg.output.mkdir(exist_ok=True,parents=True)
    if cfg.remix:
        from remix import remix
        for name in (MASTER, WEB):
            require(not (cfg.output/name).exists(), "Use a fresh output directory for --remix")
        for name in (MASTER, WEB):
            remix(cfg.frames/name, cfg.audio, cfg.output/name, bitrate=256000 if name==MASTER else 160000)
    elif not cfg.verify_only:
        encode(cfg)
    verify_pair(cfg.output,shots=cfg.shots)

if __name__=="__main__":
    main()
