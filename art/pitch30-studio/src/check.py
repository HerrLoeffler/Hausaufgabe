from PIL import Image,ImageDraw
from pathlib import Path
from sys import argv
fs=sorted(Path('proof').glob('test*.jpg')) if len(argv)<2 else [Path('proof')/('test%04d.jpg'%int(i)) for i in argv[1:]]
out=Image.new('RGB',(1440,(((len(fs)+2)//3)*287)),'#080d27')
for i,f in enumerate(fs):
 if not f.exists():continue
 a=Image.open(f);a.thumbnail((480,270));x=i%3*480;y=i//3*287;out.paste(a,(x,y));ImageDraw.Draw(out).text((x+10,y+270),f.stem,fill='white')
out.save('proof/contact.jpg',quality=92)
