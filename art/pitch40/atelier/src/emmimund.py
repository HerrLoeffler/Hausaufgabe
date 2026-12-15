"""Emmi | Mundraum zwischen Schnauze und beweglicher Unterlippe.

add(m) einmal nach emmi.build(m). Bei der Lichtberechnung 'Sprechmund'
und 'Zunge' aus den Verschattungsgeometrien nehmen. Im Animationslauf
animate(models['emmi'],k,f+1,v) ersetzt die bisherige Kieferkurve.
"""
from math import cos,sin,pi,sqrt,radians


def _head(x,y,z):
    a=radians(15)
    return -.005+cos(a)*x+sin(a)*z,y,1.362-sin(a)*x+cos(a)*z


# Das Scharnier liegt fest in der Gesichtsebene. Die Kindgeometrie trägt
# dadurch auch auf dem geneigten Kopf eine genau mittige Zunge.
_PIVOT=_head(0.,-.429,-.182)


def pose(v):
    """Gelenkname → (lokale XYZ-Winkel in Grad, lokale XYZ-Skalierung)."""
    u=max(0.,min(float(v),1.))**.81
    a=max(.00001,u)
    scale=(.81+.19*sqrt(a))*min(1.,a*25.)
    return {
        'Kiefer': ((8.1*u,0.,-2.17*u),(1.-.16*u,1.+.032*u,1.)),
        'Sprechmund': ((0.,15.,0.),(scale,min(1.,a*4),a)),
        'Zunge': ((0.,0.,0.),(.73+.27*u,1.,.68+.32*u))}


def animate(rig,k,f,v):
    for name,(angle,scale) in pose(v).items():
        k(rig[name],f,rot=angle,size=scale)


def _low(t):
    return -.182-.074*max(0.,1.-t*t)**.77


def _surface(m,label,pivot,joint,w,outline,y0,ry,col,finish):
    points=[]
    faces=[]
    sides=24
    count=36
    for i in range(count+1):
        t=sin((i/count-.5)*(pi-.005))
        q=sqrt(1.-t*t)
        bottom,top=outline(t)
        for j in range(sides):
            a=2*pi*j/sides
            z=(top+bottom)*.5+(top-bottom)*.5*sin(a)
            y=y0+.009*t*t+.004*((z+.186)/.073)**2+ry*q*cos(a)
            points.append((_PIVOT[0]+t*w-pivot[0],y-pivot[1],_PIVOT[2]+z+.182-pivot[2]))
            if i:
                l=(i-1)*sides+j
                r=(i-1)*sides+(j+1)%sides
                faces.append((l,r,r+sides,l+sides))
    faces.append(tuple(reversed(range(sides))))
    faces.append(tuple(range(count*sides,(count+1)*sides)))
    m.form(label,pivot,points,faces,col,joint,finish)


def add(m):
    """Ergänzt das alte Lächeln um einen durchgehenden, geschlossenen Mundinnenraum."""
    inner=m.joint('Sprechmund',_PIVOT,'Kopf')
    anchor=(_PIVOT[0],-.435,_PIVOT[2]-.064)
    tongue=m.joint('Zunge',anchor,inner)
    def opening(t):return _low(t),-.182+.005*(1.-t*t)
    def top(t):
        z=_low(.58*t)+.006
        return z,z+.030*(1.-t*t)**.93
    _surface(m,'Sprechöffnung',_PIVOT,inner,.099,opening,-.421,.015,'#341724','ink')
    _surface(m,'Zungenspitze',anchor,tongue,.057,top,-.436,.004,'#FA7984','velvet')
    for name,(angle,scale) in pose(0).items():
        m.j[name].scale=scale
        m.j[name].rotation_euler=tuple(map(radians,angle))
