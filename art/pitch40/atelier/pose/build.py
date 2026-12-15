"""Pack only the current film rigs and soundtrack into an offline 3-D pose editor."""
import base64, json, io, wave
from pathlib import Path
import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
BASE = HERE.parent
OUTPUT = BASE/'output'/'GradeCrew-Figurenatelier.html'
OUTPUT.parent.mkdir(exist_ok=True)
def b64(data):
    return base64.b64encode(data).decode('ascii')

def model(name):
    with np.load(BASE/'layout'/(name+'.npz'), allow_pickle=False) as g:
        v, f, uv = g['v'],g['f'],g['uv']
    info=json.loads((BASE/'layout'/(name+'.json')).read_text())
    p=info['p']
    assert np.isfinite(v).all() and np.abs(v).max()<3.2
    assert np.isfinite(uv).all() and len(f)==len(uv)
    assert sum(x[3] for x in info['part'])==len(v)
    assert sum(x[5] for x in info['part'])==len(f)
    for label,parent,start,n,a,b,*_ in info['part']:
        assert parent in p and n>0 and b>0
        assert np.all((f[a:a+b]>=start)&(f[a:a+b]<start+n)), label
    with Image.open(BASE/'graphics'/(name+'-licht.png')) as img:
        c=np.asarray(img.convert('RGB'))
    # Read each corner of each padded quad tile in Blender's UV space.
    rgb=c[np.clip(((1-uv[:,:,1])*len(c)).astype(int),0,len(c)-1),
          np.clip((uv[:,:,0]*c.shape[1]).astype(int),0,c.shape[1]-1)]
    accum=np.zeros_like(v)
    np.add.at(accum, f, rgb)
    col=np.rint(accum/np.maximum(np.bincount(f.ravel(),minlength=len(v))[:,None],1))
    vbytes=np.rint(v*10000).astype('<i2').tobytes()
    ibytes=f[:,[0,1,2,0,2,3]].astype('<u4').tobytes()
    print(name,len(v),'vertices,',len(f),'quads,',len(p),'controls,',len(info['part']),'parts')
    return dict(p=p,part=[row[:6] for row in info['part']],v=b64(vbytes),i=b64(ibytes),
                rgb=b64(col.astype('u1').tobytes()))

def voices():
    script=json.loads((BASE/'voices/dialog.json').read_text())['lines']
    with wave.open(str(BASE/'voices/dialog.wav'),'rb') as src:
        rate=src.getframerate()
        assert src.getnchannels()==2 and src.getsampwidth()==2 and rate==48000
        track=np.frombuffer(src.readframes(src.getnframes()),dtype='<i2').reshape(-1,2)[:,0]
    clips=[]
    for l in script:
        a=l['start']
        b=l['start']+l['source_to']-l['source_from']
        wav=io.BytesIO()
        with wave.open(wav,'wb') as out:
            out.setparams((1,2,rate,0,'NONE','NONE'))
            out.writeframes(track[round(a*rate):round(b*rate)].tobytes())
        clips.append(dict(speaker=l['speaker'],text=l['text'],start=a,duration=round(b-a,5),wav=b64(wav.getvalue())))
    return dict(clips=clips,lip=json.loads((BASE/'voices/mouth.json').read_text()))

data=dict(crew={name:model(name) for name in ('coco','remy','emmi','wilma')},**voices())
logo=io.BytesIO()
with Image.open(BASE/'graphics/mark.png') as im:
    im.thumbnail((180,180), Image.Resampling.LANCZOS)
    im.save(logo,format='PNG')
page=(HERE/'atelier.html').read_text().replace('##MARK##',b64(logo.getvalue())).replace('##CODE##',(HERE/'pose.js').read_text())
page=page.replace('##DATA##',json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('</','<\\/'))
assert '##' not in page
temp=OUTPUT.with_suffix('.tmp')
temp.write_text(page)
temp.replace(OUTPUT)
print(OUTPUT, '%.1f MB'%(OUTPUT.stat().st_size/1e6))
