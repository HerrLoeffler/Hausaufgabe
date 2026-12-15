"""Reine Abbildung eines GradeCrew-Pose/1-Schnappschusses auf src/ensemble.py.

    from uebernehmen import uebernehmen
    plan = uebernehmen(json_text, layout_dir)  # alternativ ein JSON-Dictionary

Es werden ausschließlich die zugehörigen lokalen Layoutdaten gelesen. Die Funktion
liefert Python-Daten. Sie startet kein Blender, verändert keine Szene und speichert
nichts. 'joints' ist nach Gelenknamen, 'parts' nach ganzzahligem Layoutindex
geordnet. Die Einträge enthalten die lokalen Objektkanäle für Blender (XYZ in
Radiant), die vollständige matrix_parent_inverse und den Namen aus ensemble.py.
Matrizen sind zeilenweise angegeben und wirken auf Spaltenvektoren.

Der Auftritt und die Hochachse des Films bleiben außerhalb der Abbildung.
'world' bezeichnet den Figurenraum unterhalb der Hochachse, mit Z nach oben.
Die Kamera aus 'view' ist nur Metadatum. Bei abweichendem Wimpern-Elternobjekt
gleicht matrix_parent_inverse die Hierarchie für genau diese Einzelpose aus.
Kein automatisches Keyframing und keine Änderung bestehender Animationen.
"""
import json
from pathlib import Path
from math import cos, sin, sqrt, isfinite
import numpy as np

_CAST = ('coco', 'remy', 'emmi', 'wilma')


def _number(value, lo, hi):
    if type(value) not in (int, float) or not lo <= value <= hi or not isfinite(value):
        raise ValueError(f'Erwartet wurde eine endliche Zahl in [{lo}, {hi}].')
    return float(value)


def _vec(value, n=3, limit=360):
    if not isinstance(value, (tuple, list)) or len(value) != n:
        raise ValueError(f'Erwartet wurde ein Vektor mit {n} Werten.')
    return np.array([_number(x, -limit, limit) for x in value], dtype=float)


def _t(p):
    m = np.eye(4)
    m[:3, 3] = p
    return m


def _basis(p, angles, scale):
    x, y, z = np.deg2rad(angles)
    a, b, c = cos(x), cos(y), cos(z)
    i, j, k = sin(x), sin(y), sin(z)
    m = _t(p)
    m[:3, :3] = np.array([
        (b*c, i*j*c-a*k, a*j*c+i*k),
        (b*k, i*j*k+a*c, a*j*k-i*c),
        (-j,  i*b,       a*b)
    ]) * np.asarray(scale)
    return m


def _channels(name, parent, p, angles, scale, correction, world, hidden=False):
    return dict(object=name, parent=parent, location=list(map(float, p)),
                rotation_mode='XYZ', rotation_euler=np.deg2rad(angles).tolist(),
                scale=list(map(float, scale)), hidden=bool(hidden),
                matrix_parent_inverse=correction.tolist(), world=world.tolist())


def _drive(name, actor, angles, blink, look, talk, mouth):
    delta = np.zeros(3)
    scale = np.ones(3)
    hidden = False
    if name in ('Blick.L', 'Blick.R'):
        angles += [-look[1], 0, look[0]]
    if name.startswith(('Auge.', 'Lid.')):
        v = blink[0 if name.endswith('.L') else 1]
        if name.startswith('Auge.'):
            scale[2] = max(.008, 1-v)
        elif v < .687:
            hidden = True
            scale[:] = .00001
        else:
            t = min(1., max(0., (v-.686)/.30))
            scale[:] = t*t*(3-2*t)
    if not mouth and name == 'Kiefer':
        angles[0] += dict(coco=15.5, remy=5.4, emmi=8.9, wilma=24)[actor]*talk
        delta[:] = [0, -.004*talk, -.014*talk]
    if mouth and name in ('Kiefer', 'Sprechmund', 'Zunge'):
        u = talk**(.81 if actor == 'emmi' else .76)
        a = max(.00001, u)
        if actor == 'emmi':
            if name == 'Kiefer':
                angles += [8.1*u, 0, -2.17*u]
                scale[:] = [1-.16*u, 1+.032*u, 1]
            elif name == 'Sprechmund':
                angles[1] += 15
                scale[:] = [(.81+.19*sqrt(a))*min(1, a*25), min(1, a*4), a]
            else:
                scale[:] = [.73+.27*u, 1, .68+.32*u]
        elif actor == 'remy':
            if name == 'Sprechmund':
                angles[1] += 15*(1-sqrt(a))
                scale[:] = [sqrt(a), a**1.25, a]
            elif name == 'Zunge':
                scale[2] = .84+.16*u
    return delta, scale, hidden


def uebernehmen(pose, layout_dir=None):
    """Erstellt einen unveränderlich berechneten Transferplan, ohne ihn anzuwenden."""
    if isinstance(pose, (str, bytes)):
        pose = json.loads(pose)
    if (not isinstance(pose, dict) or pose.get('format') != 'GradeCrew-Pose/1'
            or pose.get('rotation') != 'XYZ-deg' or pose.get('actor') not in _CAST):
        raise ValueError('Unbekannte Figur oder ungültiges Posenformat.')
    actor = pose['actor']
    root = Path(layout_dir) if layout_dir is not None else Path(__file__).resolve().parents[1]/'layout'
    layout = json.loads((root/(actor+'.json')).read_text(encoding='utf-8'))
    tree = layout['p']
    bones = pose.get('bones')
    if not isinstance(bones, dict) or set(bones) != set(tree):
        raise ValueError('Gelenke stimmen nicht mit dem Figurenmodell überein.')
    look = _vec(pose.get('look'), 2, 90)
    blink = _vec(pose.get('blink'), 2, 1)
    if min(blink) < 0:
        raise ValueError('Lidschluss darf nicht negativ sein.')
    talk = _number(pose.get('talk'), 0, 1)
    view = pose.get('view')
    if not isinstance(view, dict):
        raise ValueError('Ansicht fehlt.')
    view = dict(yaw=_number(view.get('yaw'), -360, 360), up=_number(view.get('up'), -89, 89),
                zoom=_number(view.get('zoom'), .52, 3.8),
                pan=_vec(view.get('pan', [0, 0]), 2, 1.7).tolist())
    details = pose.get('details', {})
    if not isinstance(details, dict):
        raise ValueError('Ungültige Einzelteile.')
    changes = {}
    for key, entry in details.items():
        if (not isinstance(key, str) or not key.isascii() or not key.isdecimal()
                or len(key) > 8 or str(int(key)) != key or int(key) >= len(layout['part'])
                or not isinstance(entry, dict) or entry.get('name') != layout['part'][int(key)][0]):
            raise ValueError(f'Einzelteil {key} stimmt nicht mit dem Modell überein.')
        changes[int(key)] = (_vec(entry.get('rotation'), 3, 90), _vec(entry.get('shift'), 3, .06001))

    with np.load(root/(actor+'.npz'), allow_pickle=False) as data:
        vertices = data['v']
    if vertices.ndim != 2 or vertices.shape[1] != 3 or not np.isfinite(vertices).all():
        raise ValueError('Ungültige Geometrie.')
    pivots = {name: _vec(info[0]) for name, info in tree.items()}
    worlds, joints, parts = {}, {}, {}
    identity = np.eye(4)
    for name, (_, parent) in tree.items():
        angles = _vec(bones[name])
        delta, scale, hidden = _drive(name, actor, angles, blink, look, talk, 'Sprechmund' in tree)
        offset = pivots[name]-pivots[parent] if parent else np.zeros(3)
        p = offset+delta
        worlds[name] = (worlds[parent] if parent else identity) @ _basis(p, angles, scale)
        joints[name] = _channels(actor.title()+' | '+name, parent, p, angles, scale,
                                 identity, worlds[name], hidden)

    for index, (title, source, start, n, *_) in enumerate(layout['part']):
        parent = source
        if parent == 'Kopf' and title.startswith(('Wimper.', 'Lidbogen.')):
            parent = 'Auge.'+title.split('.')[1][0]
        pts = vertices[start:start+n]
        if n <= 0 or len(pts) != n:
            raise ValueError('Geometrie und Layout passen nicht zusammen.')
        centre = ((pts.min(axis=0)+pts.max(axis=0))*.5).astype(float)
        # HTML uses positions rounded to 1/10000. Correct a rotated mesh's
        # centre so the exported detail is applied to the full-precision mesh.
        q = np.rint(pts*10000).astype(float)*.0001
        web = (q.min(axis=0)+q.max(axis=0))*.5
        angles, shift = changes.get(index, (np.zeros(3), np.zeros(3)))
        scale = np.ones(3)
        rot = _basis(np.zeros(3), angles, scale)[:3, :3]
        p = web-pivots[parent]+shift+rot@(centre-web)
        correction = identity
        if source != parent:
            correction = np.linalg.solve(worlds[parent], worlds[source] @ _t(pivots[parent]-pivots[source]))
        world = worlds[parent] @ correction @ _basis(p, angles, scale)
        parts[index] = _channels(actor.title()+' • '+title, parent, p, angles, scale,
                                 correction, world, joints[source]['hidden'])
    return dict(actor=actor, view=view, joints=joints, parts=parts)
