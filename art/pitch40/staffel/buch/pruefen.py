"""Visuelle und semantische Prüfung des neuen Regiebuchs."""
from pathlib import Path
import subprocess,shutil
import pypdfium2 as pdfium
from PIL import Image,ImageDraw
here=Path(__file__).resolve().parent
pdf=here.parent/'output'/'GradeCrew-Regiebuch-40s.pdf'
out=here/'tmp'/'pdfs';out.mkdir(exist_ok=True,parents=True)
poppler=shutil.which('pdftoppm') or str(Path.home()/'.cache/codex-runtimes/codex-primary-runtime/dependencies/bin/override/pdftoppm')
reader=pdfium.PdfDocument(pdf);assert len(reader)==20
subprocess.run([poppler,'-r','72','-png',pdf,out/'blatt'],check=True)
montage=Image.new('RGB',(1740,2080),'#AAC4E7')
for ix in range(20):
 page=reader[ix];text=page.get_textpage().get_text_range()
 if ix in range(6,14):
  for sec in range(5*(ix-6),5*(ix-5)):assert ('%02d–%02d s'%(sec,sec+1)) in text
 if ix in range(1,20):assert 'GC-DESIGN-05' in text
 if ix==2:
  for line in ['Hi, ich bin Coco.','Das sind Remy, Emmi und Wilma.','Ich entwerfe den Test.','Wie wär’s mit einer Aufgabe zum Klassenfest?','Jetzt ist deine Klasse dran.','Sieben stimmt. Die Begründung fehlt.','Du entscheidest.','Zurück zu dir, Martin.']:assert line in text,line
 im=Image.open(out/('blatt-%02d.png'%(ix+1)));assert im.size==(1120,792)
 montage.paste(im.resize((422,298),Image.Resampling.LANCZOS),(7+ix%4*435,8+ix//4*316))
montage.crop((0,0,1740,1580)).save(out/'kontakt.png')
print('20 Seiten, 40 Zeitfenster und 8 Texte geprüft')
