"""GradeCrew 03.2. CPU export for a Blender JPEG render (900 frames), two WAVs.
Run with sh encode/run.sh from schnitt. Requires Python 3.11+, PyAV 16, NumPy, Pillow.
"""
from __future__ import annotations
from collections import deque
from concurrent.futures import ThreadPoolExecutor
from contextlib import ExitStack
from fractions import Fraction
import argparse, hashlib, io, json, math, os, struct, tempfile, time, threading, wave
from pathlib import Path
import av
from av.video.reformatter import VideoReformatter
import numpy as np
from PIL import Image, ImageDraw, ImageFont

BASE = Path(__file__).resolve().parents[1]
FPS, SR, COUNT = 30, 48_000, 900
CLOCK = Fraction(1, FPS)
SIZE = (3840, 2160)
MASTER, MUSIC, WEB = 'GradeCrew-Pitch-30s-4K.mp4', 'GradeCrew-Pitch-30s-Musik-4K.mp4', 'Web.mp4'
CUTS = (85, 196, 307, 439, 583, 697, 829)
SHOTS = (42, 168, 255, 410, 566, 679, 801, 877)
NAMES = ('Coco', 'Remy', 'Aufgabengalerie', 'Emmi', 'Wortarten', 'Koordinaten', 'Wilma', 'GradeCrew')

def require(ok, msg):
    if not ok:
        raise ValueError(msg)

def digest(path):
    with path.open('rb') as f:
        return hashlib.file_digest(f, 'sha256').hexdigest()

def wait_until(read, path, timeout, cancel=None):
    start = time.monotonic()
    report = start + 30
    while True:
        if cancel is not None and cancel.is_set():
            raise InterruptedError('Export stopped')
        try:
            answer = read(path)
            if answer is not None:
                return answer
        except FileNotFoundError:
            pass
        now = time.monotonic()
        if now-start >= timeout:
            raise TimeoutError(f'No complete file within {timeout:g}s: {path}')
        if now >= report:
            print(f'Waiting for {path.name} ({now-start:.0f} s)', flush=True)
            report = now + 30
        time.sleep(.09)

def check_wav(path, count, timeout):
    expected = count * SR // FPS
    def read(p):
        if p.stat().st_size < 44 + 4*expected:
            return None
        with wave.open(str(p), 'rb') as w:
            fmt = (w.getframerate(), w.getnchannels(), w.getsampwidth(), w.getnframes())
            require(fmt == (SR, 2, 2, expected), f'{p} expected PCM16 stereo, {SR}Hz, {expected} samples, got {fmt}')
            w.setpos(expected-1)
            require(len(w.readframes(1)) == 4, f'Truncated WAV: {p}')
        return digest(p)
    return wait_until(read, path, timeout)

def jpeg(p):
    with p.open('rb') as f:
        if f.seek(0, os.SEEK_END) < 32:
            return None
        f.seek(-2, os.SEEK_END)
        if f.read() != b'\xff\xd9':
            return None
        f.seek(0)
        return f.read()

def signature(frame):
    # Check corresponding image content, not only the number of decoded frames.
    p = frame.planes[0]
    y = np.ndarray((frame.height,frame.width), np.uint8, buffer=p, strides=(p.line_size,1))
    stride = max(1, frame.height//180)
    return y[stride//2::stride,stride//2::stride].astype(np.int16)

def read_frame(directory, index, wait, size, cancel):
    path = directory / f'GC-{index+1:04d}.jpg'
    data = wait_until(jpeg, path, wait, cancel)
    with av.open(io.BytesIO(data), 'r', format='mjpeg') as image:
        raw = next(image.decode(video=0))
        require(not raw.is_corrupt, f'Corrupt image: {path}')
        require((raw.width,raw.height) == size, f'{path} expected {size}, got {raw.width}x{raw.height}')
        # Blender renders full range JPEG/601. Explicitly convert to limited-range BT.709.
        rgb = raw.reformat(format='rgb24', src_colorspace='ITU601', src_color_range='JPEG')
        big = VideoReformatter().reformat(rgb, format='yuv420p',
                src_colorspace='ITU601', dst_colorspace='ITU709',
                src_color_range='JPEG', dst_color_range='MPEG')
        big.color_range = big.colorspace = 1
        small = VideoReformatter().reformat(big, width=size[0]//2, height=size[1]//2,
                format='yuv420p', interpolation='LANCZOS',
                src_colorspace='ITU709', dst_colorspace='ITU709',
                src_color_range='MPEG', dst_color_range='MPEG')
        for f in (big,small):
            f.color_range = f.colorspace = 1
            f.time_base, f.pts, f.pict_type = CLOCK, index, 0
        return big, small, hashlib.sha256(data).digest()

class Export:
    def __init__(self, stack, filename, wav, size, web, preset, threads):
        self.container = stack.enter_context(av.open(str(filename), 'w', format='mp4', options={'movflags':'+faststart'}))
        self.container.metadata.update(title='GradeCrew', artist='GradeCrew')
        self.video = v = self.container.add_stream('libx264', rate=FPS)
        v.width, v.height = size
        v.pix_fmt = 'yuv420p'
        v.codec_context.color_range = 1
        v.codec_context.colorspace = v.codec_context.color_trc = v.codec_context.color_primaries = 1
        v.options = {'preset':preset, 'crf':'19' if web else '16',
                     'threads':str(max(2,threads//3) if web else threads),
                     'g':str(FPS*2), 'maxrate':'8M' if web else '43M',
                     'bufsize':'14M' if web else '54M', 'profile':'high',
                     'x264-params':'colorprim=bt709:transfer=bt709:colormatrix=bt709:force-cfr=1'}
        self.audio = self.container.add_stream('aac', rate=SR)
        self.audio.layout = 'stereo'
        self.audio.bit_rate = 160000 if web else 256000
        music = stack.enter_context(av.open(str(wav)))
        self.source = iter(music.decode(audio=0))
        self.current = next(self.source)

    def push(self, frame):
        t = math.inf if frame is None else (frame.pts+1)/FPS
        for packet in self.video.encode(frame):
            self.container.mux(packet)
        while self.current is not None and self.current.time < t:
            for packet in self.audio.encode(self.current):
                self.container.mux(packet)
            self.current = next(self.source, None)
        if frame is None:
            for packet in self.audio.encode(None):
                self.container.mux(packet)

def encode(directory, wav, tmp, size, count, args):
    print(f'{size[0]}×{size[1]} · {count} frames · {FPS} fps · {wav.name}')
    started = time.monotonic()
    src_hash, refs = hashlib.sha256(), ([], [])
    with ExitStack() as stack:
        full = Export(stack, tmp/MASTER, wav, size, False, args.preset, args.threads)
        light = Export(stack, tmp/WEB, wav, tuple(n//2 for n in size), True, args.preset, args.threads)
        readers = stack.enter_context(ThreadPoolExecutor(max_workers=2))
        web = stack.enter_context(ThreadPoolExecutor(max_workers=1))
        cancel = threading.Event()
        stack.callback(cancel.set)
        queue, previous = deque(), None
        for i in range(count+3):
            if i<count:
                queue.append(readers.submit(read_frame, directory, i, args.wait, size, cancel))
            if i<3:
                continue
            big, small, sha = queue.popleft().result()
            src_hash.update(sha)
            refs[0].append(signature(big))
            refs[1].append(signature(small))
            if previous is not None:
                previous.result()
            previous = web.submit(light.push, small)
            full.push(big)
            n = i-2
            if n==1 or n%FPS==0 or n==count:
                elapsed = time.monotonic()-started
                print(f'{n}/{count} submitted · {elapsed:.1f} s · {n/elapsed:.2f} fps', flush=True)
        previous.result()
        web.submit(light.push, None).result()
        full.push(None)
    print(f'Encoded in {time.monotonic()-started:.1f} s')
    return refs, src_hash.hexdigest()

def remix(source, audio, output):
    # A second video encoding would attenuate detail. Copy H.264 unchanged.
    with av.open(str(source)) as primary, av.open(str(audio)) as sound, av.open(
            str(output), 'w', format='mp4', options={'movflags':'+faststart'}) as out:
        video = primary.streams.video[0]
        out.metadata.update(title='GradeCrew', artist='GradeCrew')
        vout = out.add_stream_from_template(video)
        aout = out.add_stream('aac', rate=SR)
        aout.layout, aout.bit_rate = 'stereo', 256000
        samples = iter(sound.decode(audio=0))
        current = next(samples)
        for packet in primary.demux(video):
            if packet.dts is None:
                continue
            while current is not None and current.time < (packet.dts*packet.time_base+2*CLOCK):
                for part in aout.encode(current):
                    out.mux(part)
                current = next(samples,None)
            packet.stream = vout
            out.mux(packet)
        while current is not None:
            for part in aout.encode(current):
                out.mux(part)
            current = next(samples, None)
        for part in aout.encode(None):
            out.mux(part)

def check_faststart(path):
    with path.open('rb') as f:
        while tag:=f.read(8):
            length, box = struct.unpack('>I4s', tag)
            if box==b'moov':
                return True
            if box==b'mdat' or length==0:
                return False
            if length==1:
                length=struct.unpack('>Q',f.read(8))[0]-8
            require(length>=8, f'Invalid atom {box!r}')
            f.seek(length-8,os.SEEK_CUR)
    return False

def frame_image(frame, width):
    rgb = VideoReformatter().reformat(frame,width=width,height=width*9//16,
            format='rgb24',src_colorspace='ITU709',src_color_range='MPEG',
            dst_color_range='JPEG',interpolation='LANCZOS')
    return Image.fromarray(rgb.to_ndarray())

def draw_sheet(images, filename, columns=5):
    w,h,gutter,caption = 352,198,8,24
    rows = math.ceil(len(images)/columns)
    sheet = Image.new("RGB",(columns*(w+gutter)+gutter,rows*(h+caption+gutter)+gutter),(14,20,45))
    draw = ImageDraw.Draw(sheet)
    font = ImageFont.load_default(size=15)
    for i,(frame,img) in enumerate(images):
        x=gutter+(i%columns)*(w+gutter)
        y=gutter+(i//columns)*(h+caption+gutter)
        sheet.paste(img, (x,y))
        draw.text((x+4, y+h+3), f'00:{frame//FPS:02}:{frame%FPS:02}     #{frame+1:03}', fill='white', font=font)
    sheet.save(filename, quality=91, subsampling=0)

def verify(path, size, count, qc, refs=None):
    require(check_faststart(path), f'No faststart: {path}')
    master=path.name==MASTER
    captures={n-1:i+1 for i,n in enumerate(SHOTS) if n<=count}
    picks={k for k in range(FPS//2,count,FPS)} | {0,count-1}
    edges={n-1+d for n in CUTS for d in (-4,-1,0,3) if 0<=n-1+d<count}
    images, changes=[],[]
    fno=samples=packets=0
    peak=energy=worst=0.
    payload=hashlib.sha256()
    with av.open(str(path)) as clip:
        require(len(clip.streams.video)==len(clip.streams.audio)==1, 'Expected one video and one audio stream')
        v,a=clip.streams.video[0],clip.streams.audio[0]
        require(v.profile=='High' and (v.width,v.height)==size and v.average_rate==FPS and v.frames==count and
                v.codec_context.name=='h264' and v.format.name=='yuv420p', f'Bad video stream in {path.name}')
        require((v.codec_context.colorspace,v.codec_context.color_trc,v.codec_context.color_primaries,
                 v.codec_context.color_range)==(1,1,1,1),'BT.709 and limited range required')
        require(a.rate==SR and a.channels==2 and a.codec_context.name=='aac', 'Bad audio stream')
        require(a.time_base*a.duration==v.time_base*v.duration==count*CLOCK, 'Track lengths differ')
        v.thread_type='AUTO'
        v.thread_count=4 if path.name!=WEB else 2
        for packet in clip.demux(v,a):
            if packet.stream.type=='video' and packet.dts is not None:
                payload.update(bytes(packet))
                packets+=1
            for frame in packet.decode():
                require(not frame.is_corrupt, f'Corrupt frame in {path.name}')
                if isinstance(frame, av.VideoFrame):
                    require((frame.width,frame.height)==size and frame.pts*frame.time_base==fno*CLOCK,
                            f'Invalid size or timestamp at frame {fno+1}')
                    if refs:
                        error = float(np.abs(signature(frame)-refs[fno]).mean())
                        require(error<12, f'Image mismatch at frame {fno+1}: {error:.1f}')
                        worst=max(error,worst)
                    if master:
                        if fno in captures:
                            n=captures[fno]
                            img=frame_image(frame,size[0])
                            img.save(qc/f'scene-{n:02}.jpg',quality=95,subsampling=0)
                            img.resize((384,216),Image.Resampling.LANCZOS).save(qc/f'thumb{n-1}.jpg',quality=90)
                        if fno in picks or fno in edges:
                            small=frame_image(frame,352)
                            if fno in picks:images.append((fno,small))
                            if fno in edges:changes.append((fno,small))
                    fno+=1
                else:
                    require(frame.pts*frame.time_base*SR==samples,f'Audio discontinuity at {samples}')
                    data=frame.to_ndarray()
                    peak=max(peak,float(np.abs(data).max()))
                    energy+=float(np.sum(data*data,dtype=np.float64))
                    samples+=frame.samples
    required=int(count*CLOCK*SR)
    require(fno==packets==count and required<=samples<required+1024, 'Incorrect frame or sample count')
    require(0.0001<peak<1 and math.isfinite(energy),f'Audio is silent, invalid or clipping ({peak})')
    if images:draw_sheet(images, qc/'contact.jpg')
    if changes:draw_sheet(changes, qc/'cuts.jpg',4)
    result=dict(name=path.name,bytes=path.stat().st_size,sha256=digest(path),
                resolution=list(size),fps=FPS,duration_s=float(count*CLOCK),
                frames=fno,format='H.264 High 4:2:0 BT.709',audio='AAC stereo 48 kHz',
                h264_sha256=payload.hexdigest(),faststart=True,
                samples_per_channel=required,padding_samples=samples-required,
                sample_peak_dbfs=round(20*math.log10(peak),2),
                rms_dbfs=round(10*math.log10(energy/(samples*2)),2))
    if refs:result['worst_frame_mean_luma_error']=round(worst,3)
    print(json.dumps(result,ensure_ascii=False),flush=True)
    return result

def pipeline(args,base=BASE,size=SIZE,count=COUNT):
    sound,frames,output,proof = [base/d for d in ('sound','frames','output','proof')]
    qc=proof/'qc'
    qc.mkdir(exist_ok=True,parents=True)
    output.mkdir(exist_ok=True,parents=True)
    sources={}
    dest=[output/MASTER,output/MUSIC,proof/WEB]
    dims=[size,size,tuple(n//2 for n in size)]
    refs=[None,None,None]
    with tempfile.TemporaryDirectory(prefix='.grading-',dir=proof) as td:
        tmp=Path(td)
        if not args.verify_only:
            for p in dest:
                require(args.replace or not p.exists(),f'{p.name} exists. Use --replace for a new revision.')
            sources['mix']=check_wav(sound/'mix.wav',count,args.wait)
            (master,web),sources['frames']=encode(frames,sound/'mix.wav',tmp,size,count,args)
            refs=[master,master,web]
            sources['pur']=check_wav(sound/'pur.wav',count,args.wait)
            remix(tmp/MASTER,sound/'pur.wav',tmp/MUSIC)
            clips=[tmp/p.name for p in dest]
        else:
            clips=dest
        with ThreadPoolExecutor(max_workers=3) as pool:
            reports=list(pool.map(lambda p: verify(*p),zip(clips,dims,[count]*3,[qc]*3,refs)))
        require(reports[0]['h264_sha256']==reports[1]['h264_sha256'],'4K video bytes differ')
        if not args.verify_only:
            for part,target in zip(clips,dest):
                require(args.replace or not target.exists(),f'{target.name} appeared during encoding')
                part.replace(target)
        stills=[dict(scene=i,label=name,frame=n) for i,(n,name) in enumerate(zip(SHOTS,NAMES),1) if n<=count]
        out=qc/('recheck.json' if args.verify_only else 'verification.json')
        out.write_text(json.dumps(dict(files=reports,sources=sources,stills=stills),indent=2,ensure_ascii=False)+'\n')
        print('PASS · exactly timed MP4s, identical 4K video bitstreams.',flush=True)

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--wait',type=float,default=300,help='Seconds per input file, 0 for immediate error.')
    parser.add_argument('--preset',default='fast',choices=('veryfast','faster','fast','medium'))
    parser.add_argument('--threads',type=int,default=9)
    parser.add_argument('--replace',action='store_true')
    parser.add_argument('--verify-only',action='store_true')
    parser.add_argument('--test',action='store_true')
    parser.add_argument('--test-4k',action='store_true')
    args=parser.parse_args()
    require(args.threads>0 and args.wait>=0,'Invalid arguments')
    if args.test or args.test_4k:
        from test_master import run_test
        run_test(args)
    else:
        pipeline(args)

if __name__=='__main__':main()
