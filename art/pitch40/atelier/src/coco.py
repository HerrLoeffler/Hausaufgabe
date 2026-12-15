"""Coco – haubenloser Pinguin mit frei drehbaren Flossen und flach belasteten Zehen.

Blickrichtung −Y, Z nach oben, Standfläche Z=0. Das L/R-Schema entspricht
der Frontansicht. Die Körpermaße bleiben vom Blickwinkel unabhängig.
"""
from math import cos, sin, pi, sqrt, exp

def grid(name, m, parent, kind, color, rows, pivot):
    """Geschlossene, paarweise verbundene Querschnitte mit konsistenter Außenrichtung."""
    n=len(rows[0]); total=len(rows)*n
    verts=[tuple(x-a for x,a in zip(v,pivot)) for row in rows for v in row]
    faces=[tuple(range(n-1,-1,-1))]
    for i in range(len(rows)-1):
        for j in range(n):
            l=i*n+j;r=i*n+(j+1)%n
            faces.append((l,r,r+n,l+n))
    faces.append(tuple(range(total-n,total)))
    m.form(name,pivot,verts,faces,color,parent,kind)

def build(m):
    marine='#113577';indigo='#163D84';nacht='#0D2E68'
    elfenbein='#FFF9F1';milch='#FFF5E7'
    bernstein='#FF9D11';honig='#FFB11D'
    m.joint('Brust',(0,.028,.324))
    m.joint('Kopf',(0,-.013,1.189),'Brust')
    m.joint('Kiefer',(0,-.494,1.444),'Kopf')

    # Durchgehendes Becken über den beiden belasteten Sprunggelenken.
    m.loft('Frack',[(0,.04,.176,.01,.01),(0,.037,.199,.208,.18),
        (0,.036,.258,.334,.291),(0,.039,.384,.442,.384),
        (0,.041,.556,.501,.447),(0,.038,.727,.503,.447),
        (0,.021,.929,.445,.397),(0,.001,1.105,.365,.327),
        (0,-.013,1.239,.239,.23),(0,-.014,1.311,.038,.04)],
        marine,'Brust',sides=74)
    m.loft('Latz',[(0,-.103,.220,.008,.01),(0,-.155,.248,.121,.095),
        (0,-.212,.327,.247,.157),(0,-.238,.495,.346,.214),
        (0,-.233,.683,.373,.229),(0,-.221,.855,.352,.209),
        (0,-.19,1.028,.304,.191),(0,-.17,1.193,.226,.138),
        (0,-.128,1.286,.065,.089)],milch,'Brust',sides=70)
    m.loft('Schwanz',[(0,.234,.285,.032,.011),(0,.344,.339,.133,.051),
        (0,.483,.383,.132,.068),(0,.557,.384,.090,.042),
        (0,.635,.395,.005,.004)],nacht,'Brust',axis='Y',sides=42)

    # Kopf und Maske teilen sich dieselbe Konturgleichung. Die Nähkante folgt
    # der Stirn und legt keinen zweiten Ball auf das Gesicht.
    def silhouette(t):
        g=max(1e-8,1-t*t)**.47
        return (.636*g*(1-.151*t+.040*t*t),.532*g*(1-.117*t+.035*t*t),-.011+.013*t)
    def front(x,z):
        a,b,y=silhouette((z-1.64)/.51)
        return y-b*sqrt(max(.001,1-(x/a)**2))
    def skin(x,z):
        # Gleicher Abstand zum Schädel, volle Wangen im unteren Gesichtsdrittel.
        return front(x,z)-.009-.027*exp(-((abs(x)-.299)/.235)**2-((z-1.355)/.18)**2)
    rings=[]
    for i in range(55):
        t=sin((i/54-.5)*(pi-.0006))
        a,b,y=silhouette(t)
        rings.append((0,y,1.64+.51*t,a,b))
    m.loft('Kopfgefieder',rings,marine,'Kopf',steps=1,sides=102)
    rows=[]
    for i in range(93):
        v=sin((i/92-.5)*(pi-.018));g=sqrt(1-v*v)
        x=.511*v
        top=1.402+g**1.25*(.480+.080*abs(v)-.294*exp(-v*v*24.4))
        bottom=1.402-.265*g
        row=[]
        # Y-Z-Querschnitt von unten vorn nach oben hinten bei +X-Achse.
        for j in range(64):
            a=2*pi*j/64
            z=(top+bottom)*.5+(top-bottom)*.5*sin(a)
            y=skin(x,z)+.006+.007*cos(a)
            row.append((x,y,z))
        rows.append(row)
    grid('Herzmaske',m,'Kopf','fur',elfenbein,rows,(0,-.434,1.492))

    for f,s in [(-1,'L'),(1,'R')]:
        # Flosse mit breitem, fest im Rumpf liegendem Ansatz und runder Spitze.
        m.joint('Arm.'+s,(f*.321,-.048,1.057),'Brust')
        m.loft('Flosse.'+s,[(f*.665,-.116,.494,.005,.005),
            (f*.673,-.116,.508,.065,.048),(f*.674,-.116,.545,.114,.082),
            (f*.655,-.115,.616,.151,.117),(f*.609,-.102,.708,.165,.135),
            (f*.531,-.086,.837,.17,.126),(f*.455,-.062,.974,.158,.115),
            (f*.366,-.043,1.087,.133,.101),(f*.281,-.026,1.151,.080,.072),
            (f*.25,-.016,1.169,.007,.006)],indigo,'Arm.'+s,sides=60)

        # Zwei voneinander getrennte Beine. Zehen und Mittelfuß liegen horizontal;
        # Ruheposition und Drehpunkt können um die Sohlenmitte schwenken.
        m.joint('Fuß.'+s,(f*.240,-.049,.101))
        m.loft('Bein.'+s,[(f*.239,.007,.081,.088,.087),(f*.238,.013,.126,.112,.12),
            (f*.233,.02,.219,.123,.119),(f*.217,.026,.29,.145,.143),
            (f*.201,.029,.357,.132,.135)],'#F08813','Fuß.'+s,kind='satin',sides=52)
        m.ell('Ferse.'+s,(f*.241,.009,.085),(.154,.17,.116),
              '#F79411','Fuß.'+s,flat=0,kind='satin',exp=.92)
        m.ell('Sohle.'+s,(f*.25,-.108,.079),(.208,.229,.103),bernstein,
              'Fuß.'+s,rot=(0,0,f*8),flat=0,kind='satin',exp=.88)
        for k,(x,y,rx,ry,z,r,alpha) in enumerate([
            (.138,-.231,.082,.162,.078,.098,-6),
            (.272,-.254,.087,.179,.087,.103,7),
            (.401,-.209,.080,.153,.075,.091,21)]):
            toe='Zehenbasis.'+s+str(k)
            m.joint(toe,(f*x*.95,y+.118,.053),'Fuß.'+s)
            m.ell('Zehe.'+s+str(k),(f*x,y,z),(rx,ry,r), '#FFA213',toe,
                  rot=(0,0,f*alpha),flat=0,kind='satin',exp=1.04,segments=46)

        # Mandelförmiges Weiß. Iris, Blick und Wimper sind voneinander unabhängig.
        px,pz=f*.217,1.561
        py=skin(px,pz)+.018
        center=(px,py,pz)
        eye=m.joint('Auge.'+s,center,'Kopf')
        gaze=m.joint('Blick.'+s,center,eye)
        lid=m.joint('Lid.'+s,center,'Kopf')
        m.j[lid].scale=(.0001,)*3
        w=.116;h=.112
        def cornea(u,v):
            x=px+w*u
            z=pz+h*v
            return skin(x,z)-.048*sqrt(max(.0001,1.05-u*u-v*v))-.002
        # Dünnes weißes Volumen, unter dem unteren Lid abgeflacht.
        rows=[]
        for i in range(33):
            u=sin((i/32-.5)*(pi-.02))
            r=sqrt(1-u*u)
            row=[]
            for j in range(36):
                a=2*pi*j/36
                v=r*sin(a)
                if v<0:v*=.753+.235*u*u
                x=px+w*u;z=pz+h*v
                y=cornea(u,v)+.035*r*(1+cos(a))
                row.append((x,y,z))
            rows.append(row)
        grid('Augenweiß.'+s,m,eye,'ivory','#FFFEFC',rows,center)
        for name,offset,rad,ht,col,depth in [
            ('Rand',.016,.078,.084,'#24151A',.016),
            ('Iris',.016,.073,.080,'#68331C',.021),
            ('Pupille',.016,.059,.067,'#100B0F',.029)]:
            dx=px-f*offset
            z=pz+.003
            m.ell(name+'.'+s,(dx,cornea(-f*offset/w,0)+.002,z),
                (rad,depth,ht),col,gaze,rot=(0,0,f*17),kind='eye',segments=50)
        # Beide Hauptlichter liegen auf derselben Seite des Augapfels.
        for name,dx,dz,rad,col in [('Licht',-.020,.039,.0133,'#FFFFFF'),('Reflex',.028,-.010,.0045,'#FFF5E4')]:
            gx=px-f*.016+dx
            m.ell(name+'.'+s,(gx,cornea(-f*.016/w,0)-.026+f*dx*.287,pz+dz),
                (rad,rad*.655,rad),col,gaze,kind='glint',segments=24)
        points=[];radii=[]
        for j in range(21):
            t=(j/20*1.22-.108)*pi
            u=.992*cos(t);v=.992*sin(t)
            points.append((px+w*u,cornea(u,v)-.003,pz+h*v))
            radii.append(.001+.008*sin(j/20*pi)**.56)
        m.tube('Lidbogen.'+s,points,radii,'#23141A',eye,kind='ink',sides=16,steps=2)
        points=[]
        for u in (-1,-.8,-.4,0,.4,.8,1):
            z=pz+h*(.178*u*u-.086);x=px+w*u
            points.append((x,skin(x,z)-.014,z))
        m.tube('Lidschluss.'+s,points,[.001,.005,.009,.009,.009,.005,.001],
               '#24161F',lid,kind='ink',sides=16)
        m.joint('Braue.'+s,(f*.228,skin(f*.228,1.743),1.743),'Kopf')
        path=[]
        for bx,bz in [(.166,1.748),(.182,1.760),(.219,1.763),(.252,1.750),(.277,1.726),(.286,1.705)]:
            path.append((f*bx,skin(f*bx,bz)-.009,bz))
        m.tube('Bogen.'+s,path,[.004,.014,.015,.012,.007,.002],nacht,'Braue.'+s,sides=20)

    # Die beiden Schnabelhälften teilen die geschwungene Mittelfuge.
    for upper in (True,False):
        rows=[]
        for i in range(45):
            u=sin((i/44-.5)*(pi-.009))
            r=sqrt(max(0,1-u*u))
            x=(.162 if upper else .153)*u
            seam=1.431+.039*u*u
            height=r*(.022+.127*exp(-u*u*3.2)) if upper else -.088*r
            row=[]
            for j in range(44):
                a=2*pi*j/44
                h=sin(a)*.5+.5
                d=cos(a)
                reach=(.182 if upper else .166)*r
                y=-.529-reach*(.466-.406*h+.58*d)
                z=seam+height*(h**1.91)+(.002 if upper else -.003)
                row.append((x,y,z))
            if upper:row.reverse()
            rows.append(row)
        grid('Schnabel oben' if upper else 'Schnabel unten',m,'Kopf' if upper else 'Kiefer',
             'satin',honig if upper else '#F6910C',rows,(0,-.585,1.438))
    # Nach außen hochgezogene Mundwinkel. Der Gaumen sitzt unter beiden
    # Schnabelhälften und die Zunge bleibt beim Öffnen im Unterkiefer.
    rows=[]
    for i in range(41):
        u=sin((i/40-.5)*(pi-.009))
        r=sqrt(1-u*u)
        seam=1.431+.039*u*u
        row=[]
        for j in range(24):
            a=2*pi*j/24
            row.append((.150*u,-.528+r*(.046*cos(a)-.033),seam+r*(.037*sin(a)-.019)))
        rows.append(row)
    grid('Gaumen',m,'Kopf','ink','#63232A',rows,(0,-.565,1.426))
    m.ell('Zunge',(0,-.610,1.425),(.073,.051,.021),'#FF8D79','Kiefer',kind='satin')
    groove=[]
    for j in range(21):
        u=(j-10)/10
        groove.append((.156*u,-.537-.165*sqrt(max(0,1-u*u)),1.43+.040*u*u))
    m.tube('Lächeln',groove,[.001+.005*sin(j/20*pi)**.7 for j in range(21)],
           '#863410','Kopf',kind='ink',steps=2,sides=14)
