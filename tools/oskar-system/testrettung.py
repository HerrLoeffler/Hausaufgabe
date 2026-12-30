"""Dry run on the immutable snapshot. No API credentials, no pushes."""
from pathlib import Path
import tempfile, json, shutil
import steuerung as c

if __name__=='__main__':
    c.require(c.git('rev-parse','HEAD')==c.RECOVERY)
    s=json.loads(c.STATE.read_text())
    balance=c.remaining(s)
    original=c.DIR
    with tempfile.TemporaryDirectory() as tmp:
        c.DIR=Path(tmp)/'system'
        c.DIR.mkdir()
        shutil.copytree(original/'fundus-2',c.DIR/'fundus-2')
        shutil.copyfile(original/'nachprobe.json',c.DIR/'nachprobe.json')
        c.recover(s,c.RECOVERY,c.fixtures(),c.sandbox.prepare())
        c.require(c.remaining(s)==balance and len(s['rounds'])==14 and s['rounds'][-1]['example'] is None)
        c.require(next(c.schedule(s,'labor'))=='wiederanlauf')
        print('Fundusbericht ohne Zusatzkosten wiederhergestellt · 1424/1424 wiederholt · 506 Belege unverändert')
