"""Verifies the read-only transfer against the actual atelier renderer.

Run from this directory with python3 -B transfer_test.py. Requires Node,
NumPy, the layout files and pose.js. No Blender, browser or output files.
"""
import copy
import json
import subprocess
import unittest
from pathlib import Path
import numpy as np
from uebernehmen import uebernehmen

HERE = Path(__file__).resolve().parent
LAYOUT = HERE.parent/'layout'
ACTORS = ('coco', 'remy', 'emmi', 'wilma')


def translate(v):
    t = np.eye(4)
    t[:3, 3] = v
    return t


def local(ch):
    """Reconstruct XYZ Blender channels independently of the transfer code."""
    m = translate(ch['location'])
    for axis in (2, 1, 0):
        i, j = (axis+1) % 3, (axis+2) % 3
        v = ch['rotation_euler'][axis]
        r = np.eye(4)
        r[i, i] = r[j, j] = np.cos(v)
        r[i, j] = -np.sin(v)
        r[j, i] = np.sin(v)
        m = m @ r
    return np.asarray(ch['matrix_parent_inverse']) @ m @ np.diag(ch['scale']+[1.])


def pose(actor, data, mode):
    rng = np.random.default_rng(mode+303)
    neutral = mode == 0
    details = {}
    if not neutral:
        for i, row in enumerate(data['part']):
            details[str(i)] = dict(name=row[0], rotation=rng.uniform(-21, 21, 3).tolist(),
                                   shift=rng.uniform(-.02, .02, 3).tolist())
    fingers = {k: ([0, 0, 0] if neutral else rng.uniform(-12, 12, 3).tolist()) for k in data['p']}
    return dict(format='GradeCrew-Pose/1', rotation='XYZ-deg', actor=actor, bones=fingers,
                talk=[0, .48, .98, .003][mode], blink=[[0,0],[1,.44],[.71,.96],[.686,.687]][mode],
                look=[0, 0] if neutral else [7, -3], details=details,
                view=dict(yaw=25, up=8, zoom=1, pan=[0, 0]))


def js_reference(model, poses):
    # Execute just the app's mathematical code. No DOM, WebGL or Blender.
    js = (HERE/'pose.js').read_text(encoding='utf-8')
    def block(start, end):
        a = js.index(start)
        return js[a:js.index(end, a)]
    body = '\n'.join((
        block('const D=Math.PI', 'function raw('),
        block('const actors=', 'const cv='),
        block('const limit=', 'const mk='),
        block('function scaled(', 'function framePose('),
        block('function draw(t)', 'let prev='),
    ))
    setup = '''
    const {model,poses}=JSON.parse(require('node:fs').readFileSync(0,'utf8'));
    const actor=poses[0].actor,crew={[actor]:model};
    let parts,effective,fixture,view,dirty,gl=false;
    const framePose=()=>fixture,resize=()=>{},camera=()=>unit(),ground=()=>{},raster=()=>{};
    '''
    run = '''
    const frames=poses.map(p=>{
      fixture=p;
      draw(0);
      return Object.fromEntries(Object.entries(parts).map(([k,v])=>[k,Array.from(v)]));
    });
    process.stdout.write(JSON.stringify(frames));
    '''
    result = subprocess.run(['node', '-e', setup+body+run], input=json.dumps(dict(model=model, poses=poses)),
                            text=True, capture_output=True, check=True, timeout=15)
    return [{k: np.array(m).reshape((4,4), order='F') for k,m in frame.items()}
            for frame in json.loads(result.stdout)]


class Transfer(unittest.TestCase):
    def test_world(self):
        peak = 0.
        count = joints = 0
        for actor in ACTORS:
            data = json.loads((LAYOUT/f'{actor}.json').read_text())
            with np.load(LAYOUT/f'{actor}.npz', allow_pickle=False) as kit:
                v = kit['v']
            centres, rounded = [], []
            for _, _, start, n, *_ in data['part']:
                pts = v[start:start+n]
                centres.append(((pts.min(axis=0)+pts.max(axis=0))*.5).astype(float))
                q = np.rint(pts*10000).astype(float)*.0001
                rounded.append(((q.min(axis=0)+q.max(axis=0))*.5).tolist())
            fixtures = [pose(actor, data, i) for i in range(4)]
            ref = js_reference(dict(p=data['p'], part=data['part'], centres=rounded), fixtures)
            for original, web in zip(fixtures, ref):
                before = copy.deepcopy(original)
                plan = uebernehmen(original)
                self.assertEqual(original, before)
                self.assertEqual(plan, uebernehmen(json.dumps(original), LAYOUT))
                worlds = {None: np.eye(4)}
                for key, ch in plan['joints'].items():
                    world = worlds[ch['parent']] @ local(ch)
                    worlds[key] = world
                    self.assertLess(np.abs(world-ch['world']).max(), 1.e-10)
                    self.assertEqual(ch['hidden'], key not in web)
                    if key in web:
                        expected = web[key] @ translate(data['p'][key][0])
                        peak = max(peak, np.abs(world-expected).max())
                    joints += 1
                for i, ch in plan['parts'].items():
                    self.assertEqual(ch['object'], actor.title()+' • '+data['part'][i][0])
                    world = worlds[ch['parent']] @ local(ch)
                    self.assertLess(np.abs(world-ch['world']).max(), 1.e-10)
                    source = data['part'][i][1]
                    self.assertEqual(ch['hidden'], source not in web)
                    if not ch['hidden']:
                        expected = web.get('#'+str(i), web[source]) @ translate(centres[i])
                        peak = max(peak, np.abs(world-expected).max())
                    count += 1
        self.assertLess(peak, 2.e-6)
        print(f'{joints} joint and {count} part transforms verified. Peak matrix difference {peak:.3g}.')

    def test_invalid(self):
        data = json.loads((LAYOUT/'coco.json').read_text())
        good = pose('coco', data, 1)
        for key, value in [('format','other'), ('actor','../../other'), ('talk',1.2),
                           ('talk',True), ('blink',[0,-1]), ('look',[float('nan'), 0]),
                           ('details',{'0':{'name':'foreign'}}), ('details',{'-1':{}}), ('bones',{})]:
            with self.subTest(key=key):
                with self.assertRaises(ValueError):
                    uebernehmen({**good, key:value})


if __name__ == '__main__':
    unittest.main()
