"""Interaktive Regievorschau aus denselben Körperteilen wie in Blender.
Python 3, nur Standardbibliothek. Ausgabe mit absoluten Ruhekoordinaten.
"""
import base64
import json
import runpy
import struct
import sys
from math import cos, sin, sqrt, atan2
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

SRC = Path(__file__).resolve().parent
OUT = SRC.parent / 'stage' / 'netz.json'
DETAIL = .60
CAST = ('Remy', 'Emmi', 'Coco', 'Wilma')


class Vector(tuple):
    """Von teile.py verwendete Vektoroperationen."""
    def __add__(a,b):
        return Vector((a[0]+b[0], a[1]+b[1], a[2]+b[2]))

    def __sub__(a,b):
        return Vector((a[0]-b[0], a[1]-b[1], a[2]-b[2]))

    def __mul__(a,q):
        return Vector((a[0]*q, a[1]*q, a[2]*q))

    def dot(a,b):
        return a[0]*b[0] + a[1]*b[1] + a[2]*b[2]

    def cross(a,b):
        x,y,z = a
        u,v,w = b
        return Vector((y*w-z*v, z*u-x*w, x*v-y*u))

    def normalized(a):
        return a*(1/sqrt(a.dot(a))) if any(a) else a

    def orthogonal(a):
        x,y,z = a
        # Gleiche Wahl einer stabilen Basis wie bei mathutils.Vector.
        if abs(x) > max(abs(y), abs(z)):
            return Vector((-y-z,x,x))
        if abs(y) > abs(z):
            return Vector((y,-x-z,y))
        return Vector((z,z,-x-y))


class Euler(tuple):
    def to_matrix(self):
        return self

    def __matmul__(self,point):
        x,y,z = point
        a,b,c = self
        y,z = cos(a)*y-sin(a)*z, sin(a)*y+cos(a)*z
        z,x = cos(b)*z-sin(b)*x, sin(b)*z+cos(b)*x
        return Vector((cos(c)*x-sin(c)*y, sin(c)*x+cos(c)*y,z))


with patch.dict(sys.modules, {'bpy':SimpleNamespace(),
                              'mathutils':SimpleNamespace(Vector=Vector,Euler=Euler)}):
    Modell = runpy.run_path(str(SRC / 'teile.py'))['Modell']


def umfang(n):
    return max(8, 2*round(n*DETAIL*.5))


def normalnetz(v,faces,hard):
    """Verschweißt zusammenfallende Pole und zerlegt Kappen in Dreiecke.

    Quantisierung vor der Triangulation hält die Indizes im fertigen Puffer
    frei von Nullflächen. Nur bei Quadern sind die sechs Flächen getrennt.
    """
    lookup, positions, triangles = {}, [], []
    def vertex(x):
        if x not in lookup:
            lookup[x] = len(positions)
            positions.append(x)
        return lookup[x]
    def d2(a,b):
        t = positions[a]-positions[b]
        return t.dot(t)
    for face in faces:
        if hard:
            lookup.clear()
        ring = list(dict.fromkeys(vertex(v[j]) for j in face))
        n = len(ring)
        if n < 3:
            continue
        if n > 4:
            center = vertex(Vector(round(sum(axis)/n)
                                    for axis in zip(*(positions[k] for k in ring))))
            triangles.extend((center,ring[i-1],ring[i]) for i in range(n))
        elif n == 4:
            a,b,c,d = ring
            if d2(a,c) < d2(b,d):
                triangles.extend(((a,b,c),(a,c,d)))
            else:
                triangles.extend(((a,b,d),(b,c,d)))
        else:
            triangles.append(tuple(ring))
    # Das Vorzeichen des orientierten Volumens bestimmt außen, auch am
    # gebogenen Rüssel, wo eine Prüfung gegen den Mittelpunkt irreführt.
    volume, valid = 0, []
    normals = [Vector((0,0,0))]*len(positions)
    for t in triangles:
        a,b,c = (positions[i] for i in t)
        n = (b-a).cross(c-a)
        if not any(n):
            continue
        volume += n.dot(a)
        valid.append(t)
        # Winkelgewichtung verhindert, dass große Nachbardreiecke an den
        # engen Rundungen einer Kuppe den Glanz über die gesamte Seite ziehen.
        length = sqrt(n.dot(n))
        unit = n*(1/length)
        for i,p,q,r in zip(t,(a,b,c),(b,c,a),(c,a,b)):
            normals[i] = normals[i]+unit*atan2(length,(q-p).dot(r-p))
    assert volume, 'Körper ohne Volumen'
    sign = 1 if volume>0 else -1
    if sign < 0:
        valid = [(a,c,b) for a,b,c in valid]
    # An extrem engen Knicken, etwa der Innenseite des gebogenen Rüssels,
    # können die benachbarten Flächen zurückfalten. Nur solche Ecken trennen,
    # ohne die Silhouette zu ändern. Keine normalisierte Nullinterpolation.
    for j,t in enumerate(valid):
        a,b,c = (positions[i] for i in t)
        n = (b-a).cross(c-a)*sign
        fixed = list(t)
        for k,i in enumerate(t):
            if n.dot(normals[i]) <= 0:
                fixed[k] = len(positions)
                positions.append(positions[i])
                normals.append(n)
        valid[j] = tuple(fixed)
    used = sorted({i for t in valid for i in t})
    mapping = {i:j for j,i in enumerate(used)}
    packed = []
    for i in used:
        n = normals[i].normalized()
        packed.append((*positions[i], *(round(x*32767*sign) for x in n)))
    return packed, [mapping[i] for t in valid for i in t]


class WebModell(Modell):
    def __init__(self,name):
        self.name = name
        self.j, self.p, self.joints = {}, {}, {}
        self.parts, self.v, self.i = [], bytearray(), bytearray()
        self.scale = 1
        self.joint('Root',(0,0,0),None)

    def joint(self,name,pivot,parent='Root'):
        assert name not in self.j and (parent in self.j or not parent)
        self.p[name] = Vector(pivot)
        self.j[name] = SimpleNamespace()
        self.joints[name] = [list(pivot),parent]
        return name

    def ell(self,name,center,radii,color,parent='Root',rot=(0,0,0),kind='fur',
            flat=None,exp=1.,segments=40):
        # Das Original erhöht bei großen Körpern die Mindestauflösung auf
        # 64 Segmente. Ähnlichkeitstransformation für den kleineren Web-Puffer.
        self.scale = 8 if max(radii)>.23 else 1
        if self.scale>1:
            segments = max(64,segments)
        try:
            return super().ell(name,center,tuple(r/self.scale for r in radii),
                               color,parent,rot,kind,flat,exp,umfang(segments))
        finally:
            self.scale = 1

    def loft(self,name,rings,color,parent='Root',kind='fur',axis='Z',steps=4,
             sides=40,flat=None):
        return super().loft(name,rings,color,parent,kind,axis,
                            max(1,round(steps*DETAIL)),umfang(sides),flat)

    def tube(self,name,points,radii,color,parent='Root',kind='fur',steps=5,sides=20):
        return super().tube(name,points,radii,color,parent,kind,
                            max(1,round(steps*DETAIL)),umfang(sides))

    def form(self,name,p,v,f,color,parent,kind,flat=None,bevel=None):
        assert parent in self.j
        def xyz(q):
            x,y,z = Vector(p)+Vector(q)*self.scale
            if flat is not None:
                z = max(flat,z)
            return Vector((round(10000*x),round(10000*y),round(10000*z)))
        vertices,indices = normalnetz([xyz(q) for q in v],f,bevel is not None)
        first,base = len(self.i)//4,len(self.v)//12
        self.parts.append([name,parent,color,kind,first,len(indices)])
        self.i.extend(struct.pack('<%dI'%len(indices), *(base+i for i in indices)))
        for v in vertices:
            self.v.extend(struct.pack('<6h',*v))
        return name

    def export(self):
        runpy.run_path(str(SRC / (self.name.lower()+'.py')))['build'](self)
        enc = lambda b:base64.b64encode(b).decode('ascii')
        return dict(name=self.name,joints=self.joints,parts=self.parts,
                    v=enc(self.v),i=enc(self.i))


def check(obj):
    decode = lambda s:base64.b64decode(s,validate=True)
    v = list(struct.iter_unpack('<6h',decode(obj['v'])))
    indices = [p for p, in struct.iter_unpack('<I',decode(obj['i']))]
    assert set(indices)==set(range(len(v)))
    assert all(abs(sqrt(sum(a*a for a in t[3:]))-32767)<1 for t in v)
    total = 0
    for name,parent,color,kind,start,count in obj['parts']:
        assert start==total and count>0 and not count%3
        assert parent in obj['joints'] and color.startswith('#') and len(color)==7
        total += count
    assert total==len(indices)
    z = [t[2] for t in v]
    print(obj['name'],len(obj['parts']),'Teile,',len(v),'Vertices,',
          len(indices)//3,'Dreiecke, Z',min(z)/10000,'bis',max(z)/10000)
    return len(v)


if __name__ == '__main__':
    data = json.dumps([WebModell(n).export() for n in CAST],separators=(',',':'),
                      ensure_ascii=False,allow_nan=False)
    count = sum(check(obj) for obj in json.loads(data))
    print(count,'Vertices,',len(data.encode()),'Bytes')
    assert count <= 160000
    OUT.write_text(data,encoding='utf-8')
