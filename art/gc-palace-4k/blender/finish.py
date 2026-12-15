"""Render the final colour pass at native resolution. Requires PyAV, NumPy."""
from pathlib import Path
import av,ctypes,sys,numpy as np,time
from fractions import Fraction
root=Path(__file__).parent.resolve()
grade=ctypes.CDLL(str(root/"grade.dylib")).finish
grade.argtypes=[ctypes.c_void_p,ctypes.c_int,ctypes.c_int,ctypes.c_float]
grade.restype=None
def graded(i):
    p=root/'frames'/('GC-%04d.jpg'%i)
    end=time.time()+90
    while not ((root/'frames'/('GC-%04d.jpg'%(i+1))).is_file() or (i==480 and p.is_file())):
        if time.time()>end:raise TimeoutError(p)
        time.sleep(.28)
    if i==480:time.sleep(.4)
    with av.open(str(p)) as image:
        frame=next(image.decode(video=0))
        assert (frame.width,frame.height)==(3840,2160)
        data=frame.to_ndarray(format='rgb24')
    assert data.flags.c_contiguous
    grade(data.ctypes.data,3840,2160,(i-1)/24)
    return av.VideoFrame.from_ndarray(data,format='rgb24')
if len(sys.argv)>1:
    for i in map(int,sys.argv[1:]):
        fr=graded(i)
        with av.open(str(root/f'grade{i}.jpg'),'w',format='image2') as img:
            enc=img.add_stream('mjpeg',rate=1)
            enc.width,enc.height=960,540
            enc.pix_fmt='yuvj420p'
            for packet in enc.encode(fr):img.mux(packet)
            for packet in enc.encode():img.mux(packet)
    quit()
with av.open(str(root/'film-silent.mp4'),'w',options={'movflags':'+faststart'}) as out:
    stream=out.add_stream('libx264',rate=24)
    stream.width=3840
    stream.height=2160
    stream.pix_fmt='yuv420p'
    stream.options={'preset':'fast','crf':'17','threads':'8','g':'48','maxrate':'34M','bufsize':'48M','color_primaries':'bt709','color_trc':'bt709','colorspace':'bt709'}
    for i in range(1,481):
        f=graded(i).reformat(format='yuv420p',dst_colorspace='ITU709')
        f.time_base=Fraction(1,24)
        f.pts=i-1
        for packet in stream.encode(f):out.mux(packet)
        if i%24==0:print('encoded',i,flush=True)
    for packet in stream.encode():out.mux(packet)
