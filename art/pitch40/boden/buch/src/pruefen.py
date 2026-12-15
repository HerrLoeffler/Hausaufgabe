from boards import *
import pypdf
p=out/'GradeCrew-Regiebuch.pdf'
doc=pdfium.PdfDocument(p);rd=pypdf.PdfReader(str(p))
assert len(doc)==len(rd.pages)==124
toc=json.loads((work/'toc.json').read_text())
indexes=[1,2,3,7,11,12,13,14,15,18,25,30,36,41,42,49,56,63,64,67,68,69,70,71,72,73,77,80,81,124,83,84]
ch=Image.new('RGB',(4*405,8*291),'#88AACC')
for i,page in enumerate(doc):
    no=i+1
    a=page.render(scale=.929).to_pil().convert('RGB')
    assert all(max(v)-min(v)>55 for v in a.getextrema()),no
    if no in indexes:
        a.save(ROOT/'proof'/('page_%03d.jpg'%no),quality=91)
        j=indexes.index(no)
        ch.paste(a.resize((399,282),Image.Resampling.LANCZOS),(405*(j%4),291*(j//4)))
    if 'z'==toc[i][1][:1] and toc[i][1][1:].isdigit():
        t=rd.pages[i].extract_text()
        assert ('%04d'%((int(toc[i][1][1:])+1)*30)) in t,(i,toc[i])
    assert len(rd.pages[i]['/Annots'])>0
ch.save(ROOT/'proof'/'uebersicht.jpg',quality=92)
print('Rendered, indexed, checked',len(doc),'pages.',sum(len(p['/Annots']) for p in rd.pages),'links')
