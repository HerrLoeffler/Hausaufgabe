"""Small tests run entirely in a unique temporary directory inside post/."""
import tempfile, types, wave, threading, time, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from master import encode, verify_pair, read_frame, FPS, SR, MASTER, WEB
from av import open as av_open


def run_test():
    with tempfile.TemporaryDirectory(dir=Path(__file__).parent) as tmp:
        base=Path(tmp)
        cfg = types.SimpleNamespace(output=base,frames=base,audio=base/'music.wav',
            pattern=None, timeout=5., replace=False, preset='fast', threads=10)
        size=(3840,2160) if '--4k' in sys.argv or '--full' in sys.argv else (640,360)
        count=1200 if '--full' in sys.argv else 30 if '--4k' in sys.argv else 105
        with wave.open(str(cfg.audio),'wb') as sound:
            sound.setparams((2,2,SR,0,'NONE',''))
            t=np.arange(count*SR//FPS)/SR
            y=(np.sin(t*440*np.pi*2)*9500).astype('<i2')
            sound.writeframes(np.stack([y,y],axis=-1).tobytes())
        if '--audio' in sys.argv:
            cfg.audio=Path(sys.argv[sys.argv.index('--audio')+1])
        def produce():
            for n in range(1,count+1):
                im=Image.new('RGB',size,'#203c84')
                d=ImageDraw.Draw(im)
                d.rectangle([0,0,size[0]//4,size[1]//4], fill='white')
                d.rectangle([size[0]//2,0,size[0],size[1]//4], fill='black')
                x=(n*12)%(size[0]-20)
                d.ellipse([x,size[1]//2,x+20,size[1]//2+20],fill='orange')
                ext = 'png' if n % 6 == 2 else 'jpg'
                path = base/f"GC-{n:04}.{ext}"
                if n==2:
                    path.write_bytes(b'\x00'*100)
                    time.sleep(.15)
                im.save(path, quality=98)
        producer=threading.Thread(target=produce)
        producer.start()
        encode(cfg,size=size,count=count)
        producer.join()
        if count==1200:
            verify_pair(base,size=size,count=count)
        else:
            verify_pair(base,size=size,count=count,shots=[x/20 for x in range(12)])
        with av_open(str(base/MASTER)) as film:
            print(film.streams.video[0].profile)
            for n,frame in enumerate(film.decode(video=0)):
                pix=frame.reformat(format='rgb24',src_colorspace='ITU709',src_color_range='MPEG').to_ndarray().astype(float)
                assert np.abs(pix[10,10]-255).max() < 5
                assert np.abs(pix[10,-10]).max() < 5
                print(n,pix[10,10],pix[10,-10],pix[-10,-10])
                assert np.abs(pix[-10,-10]-[32,60,132]).max() <= 8
                if n>=2:
                    break
        assert (base/'qc'/'verification.json').is_file()
        assert len(list((base/'qc').glob('thumb*.jpg')))==12
        try:
            encode(cfg,size=size,count=count)
            raise AssertionError('Did not detect output conflict')
        except ValueError as e:
            assert 'exists' in str(e)
        try:
            read_frame(base,None,count+1,0.02,size)
            raise AssertionError('Missing frame not detected')
        except TimeoutError:
            pass
        try:
            read_frame(base,None,0,0.02,(123,456))
            raise AssertionError('Wrong dimensions not detected')
        except ValueError as e:
            assert 'expected' in str(e)
        from fractions import Fraction
        from remix import remix
        remix(base/WEB, base/'music.wav', base/'remixed.mp4', duration=Fraction(count,FPS))
        from master import verify
        verify(base/'remixed.mp4',tuple(n//2 for n in size),count=count)
        if count==1200:
            assert (base/'qc'/'cuts.jpg').is_file()
            assert (base/'qc'/'contact.jpg').is_file()
            import json
            report=json.loads((base/'qc'/'verification.json').read_text())
            assert [k['frame'] for k in report['stills']] == [61,148,270,346,531,609,661,768,856,936,1069,1173]
            print('Verified all twelve preview indices')
        print('All checks passed')

if __name__=='__main__':
    run_test()
