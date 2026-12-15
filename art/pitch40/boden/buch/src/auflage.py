"""Planauflage. Unveränderte Originale plus getrennte Bodenschicht, kein Umbau der Markenmotive."""
from regie import *
from PIL import Image
import numpy as np
from reportlab.lib.utils import ImageReader
from functools import lru_cache

# Intervalle in Originalpixeln. Leserichtung immer vom Publikum aus.
zones={
 'remy':[('Fuß links',307,536),('Gehäuse hinten',540,584),('Gehäuse vorn',681,769),('Gehäuse rechts',1045,1116),('Fuß rechts',1118,1205)],
 'emmi':[('Pfote links',364,553),('Pfote rechts',665,886)],
 'coco':[('Ferse links',406,607),('Sitzfläche',632,782),('Ferse rechts',808,983)],
 'wilma':[('Fuß links',274,502),('Fuß rechts',600,851)]}
weights={'remy':'Sitzend hinter der Maschine','coco':'Sitzend auf Becken und Fersen','emmi':'Beide Pfoten am Boden','wilma':'Beide Zehenfächer am Boden'}
@lru_cache(None)
def geometry(n):
    with Image.open(assets/(n+'.png')) as im:
        alpha=np.array(im.getchannel('A'))>127
    Y,X=np.nonzero(alpha);h,w=alpha.shape
    # Pixel edges, not centers. Reject transparent bleed texels outside silhouette.
    l,t,right,b=map(int,(X.min(),Y.min(),X.max()+1,Y.max()+1))
    edge=np.where(alpha.any(axis=0),h-np.argmax(alpha[::-1],axis=0),0)
    pts=[]
    for label,a,z in zones[n]:
        y=int(edge[a:z].max());xs=np.flatnonzero(edge[a:z]==y)
        x=int(a+xs[len(xs)//2])
        pts.append((label,a,z,x,y))
    assert max(pt[-1] for pt in pts)==b
    return (w,h,l,t,right,b,edge,pts)
@lru_cache(None)
def shadows(n):
    w,h,l,t,right,b,edge,pts=geometry(n)
    # Independent shadow layer. Broad diffuse return, penumbra, then outline at each pad.
    H=b-t;W=right-l
    left=int(l-H*.37);top=int(b-H*.30)
    width=int(W+H*.80);height=int(H*.51)
    xx=np.arange(width,dtype=np.float32)[None,:]+left
    yy=np.arange(height,dtype=np.float32)[:,None]+top
    def gauss(x0,y0,rx,ry):
        return np.exp(-.5*(((xx-x0)/rx)**2+((yy-y0)/ry)**2))
    alpha=.39*gauss((l+right)/2+.038*H,b-.004*H,W*.282,H*.047)
    def add(a):
        nonlocal alpha
        alpha=1-(1-alpha)*(1-a)
    for label,a,z,x,y in pts:
        add(.54*gauss(.5*(a+z)+H*.008,y-.004*H,.38*(z-a),H*.019))
        # Tactile inset follows the silhouette at the grounding plane, tapered up each side.
        grid=np.arange(a,z)
        outline=np.interp(xx,grid,edge[a:z]).astype('f')
        solid=np.maximum(0,(y-outline)/H)
        rel=np.abs(xx-((a+z)*.4+x*.2))/(.5*(z-a))
        add(.94*np.exp(-.5*((yy-outline+H*.001)/(.0068*H))**2-.5*(solid/.021)**2-.58*rel**6))
    if n=='remy':
        add(.6*gauss(876,1145-(xx-876)*.082,151,12))
    image=np.empty((height,width,4),dtype=np.uint8)
    image[:,:,:3]=(0,5,21)
    image[:,:,3]=np.clip(np.rint(alpha*255),0,255).astype(np.uint8)
    return ImageReader(Image.fromarray(image)),left,top,width,height
@lru_cache(None)
def floor_art():
    # A single cyclorama under the entire cast. No horizon line or separate plinths.
    xx=np.linspace(-1,1,1600,dtype=np.float32)[None,:]
    yy=np.linspace(0,1,400,dtype=np.float32)[:,None]
    rg=np.empty((400,1600,4),np.uint8)
    for i,(l,r) in enumerate([(57,84),(143,107),(173,169)]):rg[:,:,i]=l+(r-l)*(xx+1)*.5
    strength=(.26+.13*np.exp(-.5*((xx+.36)/.72)**2))*np.exp(-.5*((yy-.735)/.182)**2)
    rg[:,:,3]=np.rint(255*strength).astype('uint8')
    return ImageReader(Image.fromarray(rg))
def lineup(f,sc):
    # Centre of visible figure, lowest solid edge, height of visible silhouette.
    # Anchors remain registered during the hold. Panels move in front of the cast.
    if sc==1:return [('coco',960,1916,1540)]
    if sc==2:return [('remy',2964,1915,1368)]
    if sc==4:return [('emmi',3121,1912,1560)]
    if sc==7:return [('wilma',3060,1911,1522)]
    if sc==8:return [('remy',843,1935,793),('emmi',1645,1948,838),('coco',2367,1960,825),('wilma',3090,1935,846)]
    return []
def projected(n,cx,y,H):
    w,h,l,t,right,b,edge,pts=geometry(n)
    scale=H/(b-t);x0=cx-scale*(l+right)*.5;y0=y-scale*b
    box=[x0+scale*l,y-H,scale*(right-l),H]
    contacts=[[n.title(),label,round(x0+scale*(x+.5),2),round(y0+scale*ye,2),round((z-a)*scale,2)] for label,a,z,x,ye in pts]
    return (x0,y0,scale,box,contacts)
def contact_frame(f,sc):
    return [point for args in lineup(f,sc) for point in projected(*args)[4]]
def draw_cast(c,entries,anchor,pic):
    projected_actors=[(n,*projected(n,*args)) for n,*args in entries]
    if c:
        for n,x,y,k,_,_ in projected_actors:
            mask,l,t,w,h=shadows(n)
            c.drawImage(mask,x+l*k,2160-y-(t+h)*k,w*k,h*k,mask='auto')
    for n,x,y,k,box,_ in projected_actors:
        anchor(n.title(),*box)
        if c:
            w,h=geometry(n)[:2]
            pic(c,n,x,y,w*k,h*k)
