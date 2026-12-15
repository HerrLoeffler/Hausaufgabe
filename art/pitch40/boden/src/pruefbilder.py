"""Prüfansichten für die Begutachtung der 120 Einzelbilder."""
import sys
from pathlib import Path
from PIL import Image
w=Path(__file__).resolve().parents[1]
def plan(ns,out):
    chart=Image.new("RGB",(2*792,222*((len(ns)+1)//2)),(19,38,56))
    for j,k in enumerate(ns):
        p=w/'proof'/'vorschau'/f'bild-{k:04d}.jpg'
        im=Image.open(p)
        assert im.size==(1920,1080)
        chart.paste(im.crop((0,259,1920,837)).resize((776,214),Image.Resampling.LANCZOS),(792*(j%2),222*(j//2)))
    chart.save(w/'proof'/out,quality=95)
if __name__=='__main__':plan([int(i) for i in sys.argv[2:]],sys.argv[1])
