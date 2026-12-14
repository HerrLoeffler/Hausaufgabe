import av,numpy as np,sys
out=av.open('silent.mp4','w',options={'movflags':'+faststart'})
s=out.add_stream('libx264',rate=24)
s.width=3840;s.height=2160;s.pix_fmt='yuv420p';s.options={'preset':'ultrafast','crf':'15','threads':'8','g':'48'}
for i in range(480):
 b=sys.stdin.buffer.read(3840*2160*4)
 if len(b)!=3840*2160*4:raise RuntimeError(i)
 f=av.VideoFrame.from_ndarray(np.frombuffer(b,dtype=np.uint8).reshape((2160,3840,4)),format='bgra')
 f.pts=i
 for p in s.encode(f):out.mux(p)
for p in s.encode():out.mux(p)
out.close()
