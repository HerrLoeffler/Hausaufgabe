"""Remy | Die offene Mundform folgt der Rundung der linken Wange.

Nach remy.build(m) genau einmal add(m) aufrufen. In modelle.py Sprechmund
und Zunge beim Backen der Schatten genauso ausblenden wie Auge und Blick.
In ensemble.speak anstelle der Kieferbewegung für Remy pro Stützstelle
animate(models['remy'], k, f+1, v) aufrufen. Kiefer bleibt in der Ruhepose.
Die unveränderte Lächeln-Kurve gibt dann den Bogen der Oberlippe vor.
"""
from math import cos, sin, sqrt, pi

# Stützpunkte aus Remys Kopfprofil, in z-Richtung aufgelöst.
_FACE=((.922,.012,-.041,.012,.014),(.938,.022,-.043,.168,.188),
       (.991,.036,-.052,.336,.313),(1.074,.049,-.061,.454,.398),
       (1.2,.058,-.068,.51,.444),(1.353,.054,-.057,.493,.444))
_SMILE=((-.052,1.164),(-.027,1.162),(.008,1.129),(.079,1.096),
        (.155,1.099),(.213,1.116))
_ORIGIN=(.062,-.4811,1.101)


def pose(v):
    """Gelenkname → (lokale XYZ-Winkel in Grad, lokale XYZ-Skalierung)."""
    u=max(0.,min(float(v),1.))**.76
    a=max(.00001,u)
    stretch=sqrt(a)
    return {
        'Sprechmund': ((0.,15.*(1.-stretch),0.),(stretch,a**1.25,a)),
        'Zunge': ((0.,0.,0.),(1.,1.,.84+.16*u))}


def animate(rig,k,f,v):
    """Setzt exakt zwei Transformationsschlüssel mit der bestehenden k-Funktion."""
    for name,(angle,scale) in pose(v).items():
        k(rig[name],f,rot=angle,size=scale)


def _sample(profile,u):
    """Wertet die gleiche kubische Interpolation wie teile.spline aus."""
    i=next(i for i in range(len(profile)-1) if profile[i][0]<=u<=profile[i+1][0])
    rows=tuple(zip(*profile[i-1:i+3]))
    def curve(t,col):
        a,b,c,d=col
        return b+.5*t*((c-a)+t*((2*a-5*b+4*c-d)+t*((3*b-a)-(3*c-d))))
    l,h=0.,1.
    for _ in range(18):
        t=(l+h)*.5
        if curve(t,rows[0])<u:l=t
        else:h=t
    return tuple(curve((l+h)*.5,col) for col in rows[1:])


def _surface(x,z):
    cx,cy,rx,ry=_sample(_FACE,z)
    return cy-ry*sqrt(1-((x-cx)/rx)**2)


def _bottom(x):
    t=(x-.062)/.088
    return _sample(_SMILE,x)[0]-.089*(max(0.,1.-t*t)**.69)*(1.+.117*t)


def _shell(m,name,joint,center,x0,width,heights,pad,rise,col,kind):
    # Die gekrümmte Schale bleibt über die ganze Breite der Wange hautnah.
    slices=42
    sides=24
    points=[]
    faces=[tuple(reversed(range(sides)))]
    for i in range(slices+1):
        t=sin((i/slices-.5)*(pi-.004))
        x=x0+t*width
        low,high=heights(x,t)
        for j in range(sides):
            a=2*pi*j/sides
            z=(low+high)*.5+(high-low)*.5*sin(a)
            y=_surface(x,z)-pad+rise*sqrt(1-t*t)*cos(a)
            points.append((x-center[0],y-center[1],z-center[2]))
            if i:
                a=(i-1)*sides+j
                b=(i-1)*sides+(j+1)%sides
                faces.append((a,b,b+sides,a+sides))
    faces.append(tuple(range(slices*sides,(slices+1)*sides)))
    m.form(name,center,points,faces,col,joint,kind)


def add(m):
    """Kinder des Kiefers mit eigenen Scharnieren. Das alte Lächeln bleibt erhalten."""
    mouth=m.joint('Sprechmund',_ORIGIN,'Kiefer')
    root=(.072,-.412,1.017)
    tongue=m.joint('Zunge',root,mouth)
    def opening(x,t):
        return _bottom(x),_sample(_SMILE,x)[0]-.0014*sqrt(1.-t*t)
    def tip(x,t):
        bot=_bottom(x)+.0055
        return bot,bot+.035*(1.-t*t)**1.08
    _shell(m,'Innenseite der Lippe',mouth,_ORIGIN,.062,.088,opening,.0035,.0035,'#32152A','ink')
    _shell(m,'Zungenspitze',tongue,root,.072,.047,tip,.0085,.0035,'#F67A83','velvet')
    # Leicht auslaufender Rand verbindet beide Mundwinkel mit dem alten Lächeln.
    lip=[]
    widths=[]
    for i in range(25):
        t=sin((i/24-.5)*(pi-.08))
        x=.062+.088*t
        z=_bottom(x)
        lip.append((x,_surface(x,z)-.0037,z))
        widths.append(.0036*(1.-t*t)**.34)
    m.tube('Kontur der Unterlippe',lip,widths,'#302136',mouth,kind='ink',steps=2,sides=12)
    for name,(_,scale) in pose(0).items():
        m.j[name].scale=scale
