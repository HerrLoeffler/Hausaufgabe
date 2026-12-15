"""Re-topologise the lower edges of the original heads around the jaw, omitting fixed hand props."""
from pathlib import Path
import numpy as np
from PIL import Image
w=Path(__file__).parent.parent
cuts={
'coco':[(215,603),(359,593),(471,613),(579,631),(719,639),(822,611),(973,567),(1220,530)],
'remy':[(30,700),(339,735),(462,600),(541,642),(670,663),(765,638),(912,686),(1105,696),(1300,620)],
'emmi':[(65,333),(335,336),(376,517),(441,578),(532,608),(629,642),(706,647),(934,637),(1045,342)],
'wilma':[(0,602),(221,510),(262,561),(315,603),(373,624),(445,650),(542,668),(633,690),(706,694),(783,683),(852,654),(896,612),(943,552),(970,478),(999,401),(1102,440)]}
for actor,cut in cuts.items():
 z=np.load(w/'layout'/(actor+'.npz'))
 V,T,I,C,M=[z[k] for k in ('v','uv','idx','count','meta')]
 u=T[:,0]*M[4]-.5;v=(1-T[:,1])*M[5]-.5
 yy=np.interp(u,*zip(*cut))
 # Smooth head edge uses the original UV surface. No resampling of character art.
 keep=np.minimum.reduceat((v<=yy)[I],np.cumsum(C)-C)
 # Lower contour follows the jaw exactly at the boundary, with sub-pixel rounding.
 top=np.zeros(len(V),dtype=bool)
 top[np.unique(I[np.repeat(keep,C)])]=True
 boundary=np.zeros(len(V),dtype=bool)
 boundary[I[np.repeat(~keep,C)]]=True
 band=top & boundary & (yy-v<11)
 delta=np.maximum(0,(yy-v)[band])
 V[band,1]-=delta/(M[3]-M[1]);T[band,1]-=delta/M[5]
 verts=np.unique(I[np.repeat(keep,C)])
 remap=np.zeros(len(V),dtype='i');remap[verts]=np.arange(len(verts))
 np.savez(w/'layout'/(actor+'-kopf.npz'),v=V[verts],uv=T[verts],idx=remap[I[np.repeat(keep,C)]],count=C[keep],meta=M)
