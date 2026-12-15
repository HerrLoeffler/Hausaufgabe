"""Pack the GradeCrew pitch review as one offline HTML file. No network or dependencies."""
from pathlib import Path
import base64, hashlib, json, re, sys

HERE = Path(__file__).resolve().parent
PROJECT = HERE.parent

def uri(path, mime):
    contents = path.read_bytes()
    if not contents:
        raise ValueError(f'Empty file: {path.name}')
    return 'data:' + mime + ';base64,' + base64.b64encode(contents).decode('ascii')

def chapters(path):
    def seconds(stamp):
        h,m,s=stamp.split(':')
        return int(h)*3600 + int(m)*60 + float(s)
    result=[]
    for block in path.read_text(encoding='utf-8-sig').strip().split('\n\n'):
        if block == 'WEBVTT':
            continue
        lines=block.splitlines()
        i=next(i for i,line in enumerate(lines) if ' --> ' in line)
        a,b=map(seconds,lines[i].split(' --> '))
        if not (0 <= a < b <= 40) or len(lines) <= i+1:
            raise ValueError('Invalid subtitle timing')
        result.append([a,b,'\n'.join(lines[i+1:])])
    if not result:
        raise ValueError('No subtitles')
    return result

def build(folder):
    folder=folder.resolve()
    qc=folder/'qc'
    film=folder/'GradeCrew-Web.mp4'
    html=(HERE/'template.html').read_text(encoding='utf-8')
    with film.open('rb') as f:
        hashobj=hashlib.sha256()
        for chunk in iter(lambda:f.read(1024*1024),b''):
            hashobj.update(chunk)
        digest=hashobj.hexdigest()
    report=json.loads((qc/'verification.json').read_text(encoding='utf-8'))
    web=next(row for row in report['files'] if row['name']==film.name)
    if web['sha256']!=digest or web['frames']!=1200 or web['fps']!=30 or web['duration_s']!=40:
        raise ValueError('The verified web copy must match this 40-second version')
    frames=[row['frame']-1 for row in report['stills']]
    cuts=[0,105,180,300,420,570,630,690,780,870,960,1110,1200]
    if len(frames)!=12 or not all(type(f) is int and a<=f<b for a,f,b in zip(cuts,frames,cuts[1:])):
        raise ValueError('Each preview image must land in the selected scene')
    data={
        'BRAND_DATA': uri(PROJECT/'assets'/'mark.png','image/png'),
        'POSTER_DATA': uri(qc/'scene-01.jpg','image/jpeg'),
        'CAPTIONS':json.dumps(chapters(PROJECT/'mix'/'GradeCrew-Untertitel.vtt'),ensure_ascii=False).replace('<','\\u003c'),
        'CUT_ID':digest[:12],
        'ANCHORS':json.dumps(frames),
        **{f'THUMB{i}':uri(qc/f'thumb{i}.jpg','image/jpeg') for i in range(12)}
    }
    for k,v in data.items():
        key='__'+k+'__'
        if html.count(key)!=1:
            raise ValueError(f'Missing or repeated token: {key}')
        html=html.replace(key,v)
    if re.findall(r'__[A-Z][A-Z_0-9]+__',html) != ['__VIDEO_DATA__']:
        raise ValueError('Unexpected template tokens')
    prefix,suffix=html.split('__VIDEO_DATA__')
    destination=folder/'GradeCrew-Studio-V2.html'
    pending=destination.with_suffix('.html.part')
    with pending.open('wb') as out, film.open('rb') as movie:
        out.write(prefix.encode('utf-8'))
        out.write(b'data:video/mp4;base64,')
        while True:
            chunk=movie.read(3*1024*1024)
            if not chunk:break
            out.write(base64.b64encode(chunk))
        out.write(suffix.encode('utf-8'))
    pending.replace(destination)
    print(destination, destination.stat().st_size, 'bytes;', 'cut',data['CUT_ID'])
    return destination

if __name__=='__main__':
    if len(sys.argv)!=2:
        raise SystemExit('Usage: python3 build.py /path/to/film-folder')
    build(Path(sys.argv[1]))
