"""GradeCrew Schulgarten – standalone interactive review, video and offline tasks."""
import argparse
import base64
from fractions import Fraction
import hashlib
from io import BytesIO
import json
from pathlib import Path
import re
import subprocess
from tempfile import TemporaryDirectory
import av
from PIL import Image

HERE = Path(__file__).resolve().parent
PROJECT = HERE.parent
NAME = 'GradeCrew-Mitmachstudio.html'
LOGO = PROJECT.parent / 'assets' / 'mark.png'
STARTS = (1, 51, 132, 168, 304, 348, 481, 523, 691, 811, 906, 955, 1111)
SHOTS = (30, 104, 150, 274, 326, 448, 502, 673, 791, 890, 934, 1092, 1172)
FPS = 30
FRAMES = 1200
assert all(lo <= f < hi for lo, f, hi in zip(STARTS, SHOTS, (*STARTS[1:], FRAMES+1)))


def uri(content, mime):
    if not content:
        raise ValueError(f'Leere Datei für {mime}')
    return 'data:' + mime + ';base64,' + base64.b64encode(content).decode('ascii')


def stamp(value):
    parts = value.replace(',', '.').split(':')
    if len(parts) == 2:
        parts.insert(0,'0')
    h,m,s = parts
    return int(h)*3600 + int(m)*60 + float(s)


def subtitles(path):
    if not path.is_file():
        return []
    entries = []
    for block in re.split(r'\n[ \t]*\n',path.read_text(encoding='utf-8-sig').strip()):
        lines = block.splitlines()
        if not lines or lines[0].startswith(('NOTE','STYLE','REGION')):
            continue
        row = next((i for i,line in enumerate(lines) if '-->' in line),None)
        if row is None:
            continue
        left,right = [p.strip().split()[0] for p in lines[row].split('-->')]
        start,end = stamp(left),stamp(right)
        text = '\n'.join(lines[row+1:]).strip()
        if not (0 <= start < end <= 40.001 and text):
            raise ValueError(f'Ungültiger Untertitel in {path.name} – {lines[row]}')
        entries.append([start,min(end,40),text])
    if not entries:
        raise ValueError(f'Keine Untertitel in {path.name}')
    return entries


def jpeg(frame,width):
    image = frame.to_image()
    if image.width != width:
        image = image.resize((width,width*9//16),Image.Resampling.LANCZOS)
    buffer = BytesIO()
    image.save(buffer,format='JPEG',quality=90,subsampling=0,optimize=True)
    return uri(buffer.getvalue(),'image/jpeg')


def inspect(film):
    images={}
    with av.open(str(film)) as src:
        video,audio = src.streams.video[0],src.streams.audio[0]
        if (video.width,video.height,video.codec_context.name,audio.codec_context.name)!=(1920,1080,'h264','aac'):
            raise ValueError('Erwartet werden H.264 mit 1920 × 1080 und AAC.')
        if video.average_rate != FPS or abs(float(video.duration*video.time_base)-40)>.0005:
            raise ValueError('Die Vorschau benötigt genau 40,000 Sekunden bei 30 fps.')
        if audio.duration is None or abs(float(audio.duration*audio.time_base)-40)>.05:
            raise ValueError('AAC-Tonspur überprüfen. Die Dauer weicht um mehr als 50 ms ab.')
        video.thread_type='AUTO'
        video.codec_context.thread_count=3
        count=0
        for count,frame in enumerate(src.decode(video=0),1):
            t=frame.pts*frame.time_base
            if abs(t-Fraction(count-1,FPS)) > .0005:
                raise ValueError(f'Bild {count} liegt bei {float(t)} statt {(count-1)/FPS}.')
            if count == 1:
                images['POSTER_DATA']=jpeg(frame,1920)
            if count in SHOTS:
                images['THUMB'+str(SHOTS.index(count))]=jpeg(frame,352)
        if count!=FRAMES:
            raise ValueError(f'Erwartet werden 1200 Bilder. Gelesen wurden {count}.')
    return images


def build(project):
    film=project/'proof'/'Web.mp4'
    captions=subtitles(project/'voices'/'dialog.srt')
    if not captions: raise ValueError('voices/dialog.srt fehlt.')
    page=(HERE/'template.html').read_text(encoding='utf-8')
    for label,filename in (('TASKS','tasks.html'),('STYLE','studio.css'),('LOGIC','player.js'),('GARDEN','garden.js'),('TOUR','tour.js')):
        page=page.replace('__'+label+'__',(HERE/filename).read_text(encoding='utf-8'))
    data=inspect(film)
    with film.open('rb') as src:
        digest=hashlib.file_digest(src,'sha256').hexdigest()
    data.update(BRAND_DATA=uri(LOGO.read_bytes(),'image/png'),CUT_ID=digest[:12],
                WILMA_DATA=uri((PROJECT/'graphics'/'eule.png').read_bytes(),'image/png'),
                CAPTIONS=json.dumps(captions,ensure_ascii=False).replace('<','\\u003c'),
                STARTS=json.dumps(STARTS))
    for k,v in data.items():
        key='__'+k+'__'
        if page.count(key)!=1:
            raise ValueError(f'Fehlender oder mehrfacher Platzhalter {key}')
        page=page.replace(key,v)
    if re.findall(r'__[A-Z][A-Z_0-9]+__',page)!=['__VIDEO_DATA__']:
        raise ValueError('Unbekannter Platzhalter')
    prefix,suffix=page.split('__VIDEO_DATA__')
    destination=project/'output'/NAME
    destination.parent.mkdir(exist_ok=True)
    with TemporaryDirectory(dir=destination.parent) as tmp:
        pending=Path(tmp)/NAME
        with pending.open('wb') as out,film.open('rb') as movie:
            out.write(prefix.encode('utf-8'))
            out.write(b'data:video/mp4;base64,')
            while chunk:=movie.read(3*1024*1024):
                out.write(base64.b64encode(chunk))
            out.write(suffix.encode('utf-8'))
        for test in ('layout.test.cjs','review.test.cjs'):
            subprocess.run(['node',str(HERE/test),str(pending)],cwd=HERE,check=True)
        pending.replace(destination)
    print(destination,destination.stat().st_size,'Bytes · Schnitt',digest[:12],'· 1200 Bilder ·',len(captions),'Untertitel')
    return destination


def dummy(target):
    # A short, low-complexity 1200-frame fixture that exercises the real video decoder.
    with av.open(str(target),'w') as dst:
        v=dst.add_stream('libx264',rate=FPS)
        v.width,v.height=1920,1080
        v.pix_fmt='yuv420p'
        v.options={'preset':'ultrafast','crf':'30','threads':'2'}
        a=dst.add_stream('aac',rate=48000)
        a.layout='stereo'
        for i in range(FRAMES):
            vf=av.VideoFrame(1920,1080,'yuv420p')
            for n,p in enumerate(vf.planes):
                color=(48+13*sum(i+1>=s for s in STARTS),144,130)[n]
                p.update(bytes([color])*p.buffer_size)
            vf.pts=i
            vf.time_base=Fraction(1,FPS)
            dst.mux(v.encode(vf))
            af=av.AudioFrame('fltp','stereo',1600)
            af.pts=i*1600
            af.sample_rate=48000
            af.time_base=Fraction(1,48000)
            for p in af.planes:
                p.update(bytes(p.buffer_size))
            dst.mux(a.encode(af))
        dst.mux(v.encode())
        dst.mux(a.encode())


def test():
    with TemporaryDirectory(prefix='studio-',dir=HERE) as tmp:
        project=Path(tmp)
        proof=project/'proof'
        proof.mkdir()
        dummy(proof/'Web.mp4')
        (project/'voices').mkdir()
        subs=project/'voices'/'dialog.srt'
        subs.write_text('WEBVTT\n\n1\n00:00:00.500 --> 00:00:02.500\nCoco · Willkommen im Schulgarten!\n\n00:00:12.300 --> 00:00:13.600\nEmmi · Wie viel Wasser brauchen die Beete?\n\n00:37.700 --> 00:40.000\nZurück zu Martin.\n',encoding='utf-8')
        assert len(subtitles(subs))==3
        if (PROJECT/'voices'/'dialog.srt').is_file():
            subs.write_bytes((PROJECT/'voices'/'dialog.srt').read_bytes())
        build(project)
        subs.unlink()
        try: build(project)
        except ValueError as e: assert 'dialog.srt' in str(e)
        else: raise AssertionError('Subtitle validation failed.')


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--test',action='store_true',help='Test mit lokal erzeugter H.264/AAC-Attrappe in einem temporären Verzeichnis.')
    if parser.parse_args().test:
        test()
    else:
        build(PROJECT)
