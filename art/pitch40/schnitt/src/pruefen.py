"""One-to-one details of the rendered textures for inspection. QA only."""
from PIL import Image,ImageDraw
from pathlib import Path
w=Path(__file__).resolve().parents[1]
def contact(cells,id):
 im=Image.new('RGB',(1400,len(cells)*350//2),'#0a1e35')
 for j,(k,x,y) in enumerate(cells):
  with Image.open(w/'frames'/('GC-%04d.jpg'%k)) as a:
   assert a.size==(3840,2160)
   im.paste(a.crop((x-350,y-175,x+350,y+175)),(j%2*700,j//2*350))
 im.save(w/'proof'/('detail'+id+'.jpg'),quality=98)
if __name__=='__main__':
 contact([(42,924,773),(42,951,1780),(135,3146,930),(147,3067,1788),(397,3079,729),(398,3116,1787)],'1')
 if (w/'frames'/'GC-0900.jpg').exists():contact([(561,1430,1223),(677,2812,1368),(764,3111,729),(810,3063,1777),(873,2082,1605),(897,1903,1916)],'2')
