"""Offline DOM integration test with dummy media and a deterministic three-cue transcript."""
import hashlib
import json
from pathlib import Path
import subprocess
import tempfile
import build

def test_review():
    base=Path(__file__).resolve().parent
    with tempfile.TemporaryDirectory(dir=base) as tmp:
        previous=build.PROJECT
        build.PROJECT=root=Path(tmp)
        try:
            film=root/'film'
            qc=film/'qc'
            qc.mkdir(parents=True)
            (root/'assets').mkdir()
            (root/'mix').mkdir()
            (root/'mix'/'GradeCrew-Untertitel.vtt').write_text('''WEBVTT

00:00:06.100 --> 00:00:09.200
Remy – Test erstellen

00:00:14.300 --> 00:00:17.400
Emmi – Aufgabe bearbeiten

00:00:32.500 --> 00:00:36.200
Wilma – Lösungen prüfen
''',encoding='utf-8')
            (root/'assets'/'mark.png').write_bytes(b'brand')
            (qc/'scene-01.jpg').write_bytes(b'still')
            for n in range(12):
                (qc/f'thumb{n}.jpg').write_bytes(bytes([n]))
            media=film/'GradeCrew-Web.mp4'
            media.write_bytes(b'video placeholder')
            info=dict(name=media.name,sha256=hashlib.sha256(media.read_bytes()).hexdigest(),frames=1200,fps=30,duration_s=40)
            frames=[61,148,270,346,531,609,661,768,856,936,1069,1173]
            report={'files':[info],'stills':[{'frame':f} for f in frames]}
            (qc/'verification.json').write_text(json.dumps(report))
            out=build.build(film)
            assert out.name=='GradeCrew-Studio-V2.html'
            for test in ('layout.test.cjs','review.test.cjs'):
                subprocess.run(['node',test,str(out)],cwd=base,check=True)
            media.write_bytes(b'wrong version')
            try:
                build.build(film)
            except ValueError as exc:
                assert 'verified web copy' in str(exc)
            else:
                raise AssertionError('Expected rejection of an unverified MP4')
        finally:
            build.PROJECT=previous

if __name__=='__main__':
    test_review()
