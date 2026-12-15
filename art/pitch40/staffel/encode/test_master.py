"""Self-contained tests in a unique temporary directory inside encode/."""
import tempfile, time, wave, threading, json, io
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from master import read_frame, pipeline, SR, FPS, MASTER, WEB, COUNT, SHOTS, NAMES
import av

def run_test(args):
    with tempfile.TemporaryDirectory(dir=Path(__file__).parent) as tmp:
        base=Path(tmp)
        frames,sound=base/'frames',base/'sound'
        frames.mkdir()
        sound.mkdir()
        size=(3840,2160) if args.test_4k else (320,180)
        count=30 if args.test_4k else COUNT
        with wave.open(str(sound/'mix.wav'),'wb') as out:
            out.setparams((2,2,SR,0,'NONE',''))
            x=np.arange(count*SR//FPS)/SR
            y=(np.sin(x*440*np.pi*2)*9600).astype('<i2')
            out.writeframes(np.stack([y,y],axis=-1).tobytes())
        def produce():
            for n in range(1,count+1):
                im=Image.new('RGB',size,'#203c84')
                d=ImageDraw.Draw(im)
                d.rectangle([0,0,size[0]//4,size[1]//4],fill='white')
                d.rectangle([size[0]//2,0,size[0],size[1]//4],fill='black')
                x=(n*12)%(size[0]-20)
                d.ellipse([x,size[1]//2,x+20,size[1]//2+20],fill='orange')
                buf=io.BytesIO()
                im.save(buf,format='JPEG',quality=98)
                path=frames/f'GC-{n:04}.jpg'
                with path.open('wb') as writer:
                    data=buf.getvalue()
                    if n==2:
                        writer.write(data[:-2])
                        writer.flush()
                        time.sleep(.25)
                        writer.write(data[-2:])
                    else:
                        writer.write(data)
        producer=threading.Thread(target=produce)
        producer.start()
        args.wait=5.
        args.verify_only=args.replace=False
        pipeline(args,base,size,count)
        producer.join()
        dest=base/'output'
        qc=base/'proof'/'qc'
        report=json.loads((qc/'verification.json').read_text())
        assert [d['name'] for d in report['files']]==[MASTER,WEB]
        assert list(dest.glob('*.mp4'))==[dest/MASTER]
        assert [d['resolution'] for d in report['files']]==[list(size),[n//2 for n in size]]
        assert all(d['duration_s']==count/FPS for d in report['files'])
        assert report['files'][0]['sha256']!=report['files'][1]['sha256']
        assert all(r['frames']==count and r['samples_per_channel']==count*1600 for r in report['files'])
        with av.open(str(dest/MASTER)) as film:
            frame=next(film.decode(video=0))
            pix=frame.reformat(format='rgb24',src_colorspace='ITU709',src_color_range='MPEG').to_ndarray().astype(float)
            assert np.abs(pix[10,10]-255).max()<5 and np.abs(pix[10,-10]).max()<5
            assert np.abs(pix[-10,-10]-[32,60,132]).max()<=8
        if count==COUNT:
            assert count==1200 and count/FPS==40
            assert len(report['stills'])==12 and (qc/'cuts.jpg').is_file()
            assert [s['frame'] for s in report['stills']]==list(SHOTS)
            assert [s['label'] for s in report['stills']]==list(NAMES)
            assert all((qc/f'thumb{i}.jpg').is_file() for i in range(len(SHOTS)))
        try:
            pipeline(args,base,size,count)
            raise AssertionError('File conflict not detected')
        except ValueError as ex:assert 'exists' in str(ex)
        try:
            read_frame(frames,count,.02,size,None)
            raise AssertionError('Missing frame not detected')
        except TimeoutError:pass
        try:
            read_frame(frames,0,.02,(123,456),None)
            raise AssertionError('Wrong dimensions not detected')
        except ValueError as ex:assert 'expected' in str(ex)
        print('Tests OK')
