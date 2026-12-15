"""Re-anchor the individual Foley actions to the new shot starts (one-based frame convention)."""
import json
from pathlib import Path
src=(Path(__file__).parent/'../../boden/music/cues.json')
old=[1,121,271,421,601,781,931,1111,1201]
new=[1,85,196,307,439,583,697,829,901]
def recut(f):
    i=max(i for i,s in enumerate(old) if f>=s)
    return int(.5+new[i]+(f-old[i])*(new[i+1]-new[i])/(old[i+1]-old[i]))
if __name__=='__main__':
    data=json.loads(src.read_text())
    for cue in data['fx']:
        cue['old']=cue['start']
        cue['start']=recut(cue['start'])
        cue['end']=recut(cue['end'])
        print(cue['old'], cue['start'],cue['end'],cue['name'])
    Path('cues.json').write_text(json.dumps({'fx':data['fx']},indent=2,ensure_ascii=False))
