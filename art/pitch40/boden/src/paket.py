"""Packt geprüfte Vorproduktion und Atelier. Quellen werden separat versioniert."""
from pathlib import Path
import zipfile,json,hashlib,shutil,wave,subprocess
from PIL import Image
w=Path(__file__).resolve().parents[1]
P=w/'proof';O=w/'output';src=w/'src';music=w/'music';books=w/'buch'/'output'
def make():
    d=json.loads((P/'auflage-3d.json').read_text())
    assert len(d['frames'])==120 and sum(map(len,d['rigs'].values()))==74
    for name in d['rigs']:
        zones=[x[name]['ground'] for x in d['frames']]
        assert all(z==zones[0] and len(z)>=2 for z in zones)
        assert all(abs(x[name]['minZ'])<.00001 for x in d['frames'])
    with Image.open(O/'GradeCrew-Atelier-4K.jpg') as pic:
        assert pic.size==(3840,2160)
        pic.verify()
    for name in ['score','mix','foley']:
        with wave.open(str(music/(name+'.wav'))) as f:
            assert f.getframerate()==48000 and f.getnchannels()==2 and f.getnframes()==1920000
    shutil.copyfile(books/'GradeCrew-Regiebuch.pdf',O/'GradeCrew-Regiebuch-31.pdf')
    shutil.copyfile(music/'mix.m4a',O/'GradeCrew-Die-Uebergabe.m4a')
    out=O/'GradeCrew-Produktionsdaten-31.zip'
    with zipfile.ZipFile(books/'GradeCrew-Produktionsdaten.zip') as plan,zipfile.ZipFile(out,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=5) as z:
        assert plan.testzip()==None and len(plan.namelist())==50
        for p in plan.namelist():z.writestr('Liesmich-Regie.txt' if p=='Liesmich.txt' else p,plan.read(p))
        z.write(src/'Atelier.md','Start-hier.md')
        for p in ('score.wav','foley.wav','mix.wav','Musik.md','cues.json','checks.json'):z.write(music/p,'Ton/'+p)
        for p in ('GradeCrew-Atelier-31.blend','GradeCrew-Atelier-4K.jpg','GradeCrew-Bewegungsprobe.mp4'):z.write(O/p,'Atelier/'+p)
        z.write(w/'stage'/'Atelier.html','Atelier/Figuren.html')
        for p in ('auflage-3d.json','kopie.json','video.json'):z.write(P/p,'Prüfungen/'+p)
    with zipfile.ZipFile(out) as z:
        assert z.testzip()==None
        print(len(z.namelist()),'Dateien getestet')
    result={p.name:{'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'bytes':p.stat().st_size} for p in sorted(O.iterdir()) if not p.name.startswith('.')}
    print(result)
    (src/'abnahme.json').write_text(json.dumps(result,indent=2))
if __name__=='__main__':make()
