from PIL import Image,ImageFont,ImageDraw
from pathlib import Path
import math,sys
D=Path(__file__).resolve().parents[1]
folder=D/'proof'
token=sys.argv[1]
files=sorted(folder.glob(token+'[0-9][0-9][0-9][0-9].jpg'))
print(len(files))
if len(files):
 for n in range(0,len(files),12):
  frames=files[n:n+12]
  width=544;h=306
  sheet=Image.new('RGB',(3*width,math.ceil(len(frames)/3)*(h+18)),(7,15,37))
  for j,p in enumerate(frames):
   x=j%3*width;y=j//3*(h+18)
   sheet.paste(Image.open(p).resize((width,h),Image.Resampling.LANCZOS),(x,y))
   ImageDraw.Draw(sheet).text((x+12,y+h+1),p.stem,(255,255,255))
  sheet.save(folder/f'check{token}{n}.jpg',quality=96)
