"""Wilma im Schulgarten. Geometrie in Metern, Z oben, Front in -Y.

Alle Deckfedern und Schwungfedern behalten ihre Verankerung am jeweiligen
Flügel. Der Satz Stift und Prüfbogen ist eine optionale, abnehmbare Requisite.
"""
from math import cos, sin, radians, pi, sqrt, exp


def _add(a,b):return tuple(x+y for x,y in zip(a,b))
def _mul(a,k):return tuple(v*k for v in a)
def _diff(a,b):return tuple(x-y for x,y in zip(a,b))
def _cross(a,b):return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def _unit(a):return _mul(a,1/sqrt(sum(x*x for x in a)))
def _lerp(a,b,t):return _add(a,_mul(_diff(b,a),t))


def _skin(m,label,rings,color,joint,kind="fur"):
    # Geschlossene Stirnflächen. Alle Ringe laufen in derselben Richtung.
    r,n=len(rings),len(rings[0])
    faces=[tuple(reversed(range(n)))]
    for i in range(r-1):
        for j in range(n):
            k=i*n+j;l=i*n+((j+1)%n)
            faces.append((k,l,l+n,k+n))
    faces.append(tuple(range((r-1)*n,r*n)))
    p=rings[r//2][0]
    return m.form(label,p,[_diff(a,p) for row in rings for a in row],
                  faces,color,joint,kind)


def _feather(m,label,a,b,width,color,parent,normal=(0,-1,0),bow=.018,twist=0,
             taper=.12,thickness=.033,light=False):
    """Federblatt mit gewölbtem Kiel und abgerundeter freier Spitze."""
    v=_unit(_diff(b,a))
    across=_unit(_cross(normal,v))
    out=_unit(_cross(v,across))
    rings=[]
    count=8 if light else 12
    steps=7 if light else 10
    for i in range(steps+1):
        t=.5-.4997*cos(pi*i/steps)
        C=_add(_lerp(a,b,t),_mul(out,4*bow*t*(1-t)))
        bulb=2*sqrt(t*(1-t))*(1+taper*(2*t-1))
        ring=[]
        for j in range(count):
            angle=2*pi*j/count
            u,w=cos(angle),sin(angle)
            # Ein leicht schräg aufliegendes Blatt vermeidet eine kugelige Silhouette.
            ridge=out
            splay=width*bulb*(u+twist*.1*(1-t)*t)
            rise=bulb*(thickness*(w-.2*u*u)+twist*u*.012)
            ring.append(_add(C,_add(_mul(across,splay),_mul(ridge,rise))))
        rings.append(ring)
    _skin(m,label,rings,color,parent)


def build(m,props=False):
    body=m.joint('Brust',(0,0,.34))
    head=m.joint('Kopf',(0,-.015,1.018),body)
    left=m.joint('Arm.L',(-.426,-.177,.94),body)
    right=m.joint('Arm.R',(.426,-.177,.906),body)
    pencil=m.joint('Stift',(-.32,-.55,.973),left)
    sheet=m.joint('Prüfbogen',(.476,-.563,.68),right)
    cocoa='#915139'
    tan='#AB654A'
    gold='#FFA319'
    cream='#FFF1DF'
    keratin='#281715'
    for sign,side in ((-1,'L'),(1,'R')):
        foot=m.joint("Fuß."+side,(.233*sign,-.02,.148))
        m.ell('Fessel.'+side,(.213*sign,.027,.175),(.092,.091,.119),
              '#E1810F',foot,segments=32)
        m.ell('Ballen.'+side,(.231*sign,-.041,.097),(.151,.164,.102),
              '#EB8407',foot,flat=0,kind='satin',segments=32)
        for i in range(3):
            y=.163-.013*i
            a=radians(14)
            z=sqrt((.092*cos(a))**2+(y*sin(a))**2)-.003
            m.ell('Zehe.'+side+'.'+str(i+1),(sign*(.155+.099*i),-.176+.026*i,z),
                  (.068,y,.092),gold,foot,rot=(14,0,sign*(-3+17*i)),kind='satin',flat=0,segments=36)
    m.ell('Rumpf',(0,.016,.663),(.547,.414,.52),cocoa,body,exp=.95,segments=72)
    m.ell('Brustlatz',(0,-.207,.647),(.421,.243,.473),'#F1C99F',body,segments=64)
    def breast(x,z):
        return -.207-.243*sqrt(max(.02,1-(x/.421)**2-((z-.647)/.473)**2))
    for j,(z,n) in enumerate(((.309,4),(.397,5),(.48,6),(.563,7),(.649,6),(.733,7),(.817,6),(.903,5),(.984,4))):
        for i in range(n):
            x=(i-(n-1)*.5)*.11
            zz=z+abs(x)*.159
            y=breast(x,zz)
            a=(x*.94,breast(.94*x,zz+.081)+.011,zz+.081)
            b=(x*1.03,breast(x*1.03,zz-.088)-.007,zz-.088)
            _feather(m,f'Brustfeder.{j}.{i}',a,b,.066,('#F8DAB8','#F9DEBF','#FFE2C4',
                '#FFE6CA','#FFE9D0','#FFEBD3','#FFEBD3','#FFEEDF',cream)[j],body,
                (x*2.35,-1,(zz-.64)*1.7),.009,.12,taper=.14,thickness=.014,light=True)

    # Fischgrätenlinien aus Primärschwingen, großen und kleinen Deckfedern.
    # Die langen Schwingen gehen unter die kurzen Deckfedern. Ein durchgehender
    # gefiederter Bogen schließt die Lücke unter der Schulter bei der Drehung.
    for sign,side,arm in ((-1,'L',left),(1,'R',right)):
        dz=.027 if sign<0 else -.009
        wrist=m.joint('Schwinge.'+side,(sign*.529,-.306,.729+dz),arm)
        m.ell('Schulter.'+side,(.501*sign,-.241,.771+dz),(.188,.231,.235),
              '#904D37',arm,rot=(8,-sign*18,0),segments=44)
        m.ell('Flügeldecke.'+side,(.513*sign,-.315,.676+dz),(.176,.153,.245),
              '#84462F',arm,rot=(3,sign*13,0),segments=36)
        def pl(label,index,root,tip,width,tint,layer=0):
            a,b=[(sign*x,y,z+dz) for x,y,z in (root,tip)]
            _feather(m,f'{label}.{side}.{index}',a,b,width,tint,arm if layer>0 else wrist,
                     (sign*(.24 if tip[0]>.64 else .01),-1,0),.018,
                     twist=sign*.71,taper=.15,thickness=width*.51)
        long=[((.578,-.193,.823),(.721,-.22,.584)),((.568,-.249,.778),(.683,-.305,.476)),
              ((.531,-.278,.757),(.611,-.362,.397)),((.514,-.321,.736),(.53,-.417,.356)),
              ((.508,-.35,.719),(.445,-.444,.328)),((.483,-.334,.7),(.359,-.447,.346)),
              ((.475,-.312,.71),(.296,-.417,.395))]
        for i,(a,b) in enumerate(long):
            pl('Schwungfeder',i,a,b,.065 if i<2 else .072,('#89452F','#8B4A34','#95533C')[i%3])
        mid=[((.572,-.30,.892),(.732,-.365,.663)),((.56,-.368,.883),(.686,-.409,.564)),
             ((.548,-.408,.862),(.613,-.475,.495)),((.542,-.411,.812),(.524,-.498,.435)),
             ((.529,-.418,.8),(.405,-.511,.413)),((.516,-.417,.792),(.303,-.499,.46)),
             ((.492,-.404,.8),(.24,-.464,.551)),((.47,-.397,.825),(.23,-.431,.657))]
        for i,(a,b) in enumerate(mid):
            pl('Große Deckfeder',i,a,b,.074,('#A65D43','#A85F45','#A25B41')[i%3],1)
        small=[((.49,-.246,.971),(.689,-.349,.776)),((.52,-.365,.949),(.645,-.453,.656)),
               ((.521,-.418,.932),(.558,-.504,.588)),((.519,-.424,.92),(.441,-.541,.543)),
               ((.494,-.449,.898),(.338,-.519,.598)),((.495,-.411,.888),(.281,-.479,.681)),
               ((.525,-.375,.897),(.296,-.433,.788))]
        for i,(a,b) in enumerate(small):
            pl('Mittlere Deckfeder',i,a,b,.069,('#B2694A','#AA6046','#B86F51')[i%3],2)
        for i,(x,y,z) in enumerate(((.645,-.407,.816),(.586,-.485,.733),(.515,-.531,.709),(.414,-.516,.721),(.351,-.473,.804))):
            pl('Schulterfeder',i,(.471,-.342,.975),(x,y,z),.059,('#BE7758','#B66B4D')[i%2],3)
        for i,(a,b) in enumerate(long[1:6]):
            _feather(m,f'Unterflügel.{side}.{i}',(.523*sign,-.145,.747+dz),
                     (b[0]*sign,b[1]+.105,b[2]+.043+dz),.075,'#A55E43',wrist,(0,1,0),
                     taper=.12,light=True)

        for j in range(2):
            for i in range(6):
                a=-.2+.302*i
                def mantle(z,t):
                    return (sign*(.497+.207*cos(z)*cos(t)),
                            -.241+.242*cos(z)*sin(t),.777+dz+.236*sin(z))
                _feather(m,f'Randfeder.{side}.{j}.{i}',mantle(1.11-j*.62,a),mantle(-.04-j*.62,a+.19),.061,
                         ('#AA6448','#AC6244','#A05941')[i%3],arm,(sign*cos(a),sin(a),.3),
                         .027,sign*.36,taper=.13,thickness=.024,light=True)

    tail=m.joint('Steuerfedern',(0,.301,.515),body)
    for i in range(-3,4):
        _feather(m,'Steuerfeder.'+str(i+3),(.056*i,.236,.61),
                (.085*i,.511-.011*i*i,.196+.01*i*i),.08,
                ('#93513B','#99573B','#8B4931')[i%3],tail,(0,1,.29),
                bow=.029,twist=.4*i,taper=.13,thickness=.039,light=True)

    if props:
        _props(m,pencil,sheet)
    tilt=11.8
    alpha=radians(tilt);ct,st=cos(alpha),sin(alpha)
    def h(x,y,z):
        return (.012+x*ct+z*st,y,1.393+z*ct-x*st)
    def oval(label,xyz,rad,col,angle=0,parent=head,kind="fur",power=1,segments=40):
        m.ell(label,h(*xyz),rad,col,parent,rot=(0,angle+tilt,0),kind=kind,exp=power,segments=segments)
    def line(label,points,radii,col,parent=head,kind="fur",steps=4,sides=16):
        m.tube(label,[h(*p) for p in points],radii,col,parent,kind=kind,steps=steps,sides=sides)
    jaw=m.joint('Kiefer',h(0,-.48,-.17),head)
    oval('Kopfflaum',(0,.002,0),(.635,.451,.463),tan,power=.94,segments=84)
    plumes=['#AB644A','#AD674B','#B36D50','#A76145','#B26B50']
    # Schmale Dachziegel vom Hinterkopf über den Scheitel bis zu den Schläfen.
    def scalp(a,t):
        x=.633*sin(a)*cos(t)
        y=-.45*cos(a)*cos(t)
        z=.465*sin(t)
        return (x,y,z)
    for j,(theta,n) in enumerate(((1.46,6),(1.307,10),(1.139,14),(.957,18),(.764,21),(.569,22),(.375,23),(.178,24),(-.019,24),(-.217,23),(-.41,22),(-.603,19),(-.8,16))):
        for i in range(n):
            a=pi*(i/(n-1)-.5)*1.47
            if abs(a)<.89 and theta<.315:continue
            if abs(a)<.84 and theta<.53 and abs(a)>.24:continue
            w=(.027+abs(a)*.021)*(.5+abs(cos(theta))*.54)
            f=1 if a>=0 else -1
            r=scalp(a-f*.139,theta+.151);t=scalp(a+f*.132,theta-.213)
            norm=scalp(a,theta)
            _feather(m,f'Kopffeder.{j}.{i}',h(*r),h(*t),max(.051,w+.021),
                     plumes[(i+2*j)%5],head,_diff(h(*norm),h(0,0,0)),.023,
                     f*.32,taper=-.14,thickness=.018,light=True)
    # Locker fallende Federn an Hinterkopf und Rücken bei seitlichen Ansichten.
    for j,(theta,n) in enumerate(((1.46,3),(1.307,4),(1.139,5),(.957,6),(.764,7),(.569,8),
                                   (.375,8),(.178,9),(-.019,9),(-.217,9),(-.41,8),(-.603,7),(-.8,6))):
        for i in range(n):
            a=pi+((i+.5)/n-.5)*1.67
            f=1 if a<pi else -1
            r=scalp(a-f*.107,theta+.145);t=scalp(a+f*.092,theta-.213)
            norm=scalp(a,theta)
            _feather(m,f'Nackenfeder.{j}.{i}',h(*r),h(*t),.066+.023*cos(theta),
                     plumes[(i+2*j)%5],head,_diff(h(*norm),h(0,0,0)),.023,
                     f*.32,taper=-.14,thickness=.018,light=True)
    for j,theta in enumerate((.598,.34,.082,-.176,-.434,-.692)):
        n=14 if j<5 else 12
        for i in range(n):
            a=((i+.5*(j%2))/(n-1)-.5)*3.56
            def coat(t):
                return (.55*sin(a)*cos(t),.016+.418*cos(a)*cos(t),.663+.523*sin(t))
            _feather(m,f'Rückenfeder.{j}.{i}',coat(theta+.23),coat(theta-.241),.092,
                     ('#965439','#93523A','#8E5039')[(j+i)%3],body,
                     _diff(coat(theta),(0,.016,.663)),.017,0,taper=.13,thickness=.017,light=True)
    for sign,side in ((-1,'L'),(1,'R')):
        tuft=m.joint('Federohren.'+side,h(sign*.4,-.062,.319),head)
        for i,(x1,z1,x2,z2,w) in enumerate(((.294,.309,.526,.521,.048),(.283,.334,.564,.424,.048),(.294,.355,.546,.336,.046),
             (.261,.327,.457,.441,.041),(.278,.309,.48,.367,.041),(.223,.362,.412,.426,.04))):
            _feather(m,'Ohrfeder.'+side+'.'+str(i),h(sign*x1,-.04-.029*i,z1),
                     h(sign*x2,-.067-.028*i,z2),w,plumes[i%5],tuft,(0,-1,0),.024,
                     sign*.52,taper=-.21,thickness=.033)
    # Durchgehender, herzförmiger Gesichtsschleier mit sanft gerundetem Kinn.
    profile=[(0,.068),(.072,.18),(.156,.241),(.241,.247),(.343,.21),
             (.433,.143),(.501,.045),(.525,-.061),(.519,-.137),(.491,-.21),(.416,-.279),
             (.299,-.325),(.141,-.351),(0,-.36)]
    profile += [(-x,z) for x,z in profile[-2:0:-1]]
    def curve(i,t):
        a,b,c,d=[profile[(i+j)%len(profile)] for j in (-1,0,1,2)]
        return tuple(v+.5*t*((w-u)+t*(2*u-5*v+4*w-j+t*(-u+3*v-3*w+j))) for u,v,w,j in zip(a,b,c,d))
    profile2=[curve(i,k/5) for i in range(len(profile)) for k in range(5)]
    mask=[]
    for j in range(26):
        beta=(pi-.001)*(j/25-.5)
        row=[]
        for x,z in profile2:
            xx=x*cos(beta);zz=-.057+(z+.057)*cos(beta)
            yy=-.356-.178*sin(beta)+xx*xx*.327+zz*zz*.17
            row.append(h(xx,yy,zz))
        mask.append(row)
    _skin(m,'Gesichtsschleier',mask,cream,head)
    # Geschichtete Stirnlinien über dem Brillenrand mit eigenen Achsen für Ausdruck.
    for sign,side in ((-1,'L'),(1,'R')):
        brow=m.joint('Braue.'+side,h(.218*sign,-.397,.23),head)
        for i,(xi,zi,xo,zo) in enumerate(((.042,.078,.115,.243),(.065,.118,.19,.295),(.089,.155,.267,.289),
                                      (.118,.207,.335,.279),(.168,.218,.38,.236))):
            a=h(xi*sign,-.448+xi*xi*.48,zi)
            b=h(xo*sign,-.4+xo*xo*.31,zo)
            _feather(m,'Stirnfeder.'+side+'.'+str(i),a,b,.041,('#E78337','#E98B3C','#F19945','#F7A34B','#DF7932')[i],
                     brow,(0,-1,0),bow=.018,twist=.4*sign,taper=-.39,thickness=.022)
        x=.243*sign
        center=h(x,-.51,-.059)
        eye=m.joint('Auge.'+side,center,head)
        look=m.joint('Blick.'+side,center,eye)
        lid=m.joint('Lid.'+side,center,head)
        oval('Augenweiß.'+side,(x,-.51,-.059),(.142,.099,.136),'#FFF9F2',
             parent=eye,kind='ivory',segments=56)
        xx=x-.032*sign
        oval('Rand.'+side,(xx,-.579,-.071),(.089,.045,.099),'#24130D',parent=look,kind='eye',segments=52)
        oval('Iris.'+side,(xx,-.587,-.073),(.083,.041,.093),'#723314',parent=look,kind='eye',segments=52)
        oval('Bernstein.'+side,(xx,-.591,-.086),(.074,.038,.077),'#964314',parent=look,kind='eye',segments=42)
        oval('Pupille.'+side,(xx,-.608,-.077),(.059,.029,.068),'#0E0708',parent=look,kind='eye',segments=46)
        oval('Licht.'+side,(xx+.021,-.63,-.03),(.017,.01,.017),'#FFFFFF',parent=look,kind='glint',segments=30)
        oval('Reflex.'+side,(xx-.036,-.627,-.114),(.006,.004,.006),'#FFF4EB',parent=look,kind='glint',segments=20)
        arc=[]
        for j in range(17):
            a=radians(-22+202*j/16)
            arc.append((x+sign*.136*cos(a),-.544-.002*sin(a),.132*sin(a)-.059))
        line('Lidbogen.'+side,arc,[.001,.002,.003,.004,.006,.007,.008,.009,.01,.01,.009,.008,
                                      .006,.005,.004,.003,.001],keratin,parent=eye,kind="ink",steps=2)
        for k in range(2):
            a=radians(39+11*k)
            u,v=.136*cos(a),.131*sin(a)-.059
            line(f'Wimper.{side}.{k}',[(x+sign*(u+dx),-.547,v+dz) for dx,dz in
                                  ((-.007,-.004),(.006,.005),(.021,.009),(.032,.023))],
                 [.006,.009,.005,.001],keratin,parent=eye,kind='ink')
        line('Lidschluss.'+side,[(x+u*.125,-.537+.028*abs(u),-.077+.028*u*u)
             for u in (-1,-.66,0,.66,1)],[.001,.006,.009,.006,.001],keratin,parent=lid,kind='ink')
        for k in range(2):
            line(f'Lidfeder.{side}.{k}',[(x+sign*(.095+dx-.012*k),-.52-.01*k,-.063+dz-.006*k)
                    for dx,dz in ((0,0),(.018,.012),(.021,.024))],[.004,.005,.001],keratin,parent=lid,kind='ink')
        m.j[lid].scale=(.0001,)*3

    frame=m.joint('Brille',h(0,-.637,-.036),head)
    rim='#502112'
    for sign,side in ((-1,'L'),(1,'R')):
        def ringpoint(a,y,off=0):
            return (.256*sign+(.195+off)*cos(a),y+.016*sign*cos(a),-.048+(.177+off)*sin(a))
        ring=[ringpoint(j*pi/24,-.641) for j in range(49)]
        line('Fassung.'+side,ring,[.0167]*len(ring),rim,parent=frame,kind='satin',steps=2,sides=22)
        glint=[ringpoint(radians(36+j*7),-.655,.0068) for j in range(16)]
        line('Lackglanz.'+side,glint,[.0007]+[.0024]*14+[.0007],'#BB7654',parent=frame,kind='satin',steps=2,sides=12)
        line('Bügel.'+side,[(sign*x,y,z) for x,y,z in
                 ((.444,-.629,-.035),(.47,-.619,-.034),(.5,-.478,-.021),(.548,-.306,-.026),(.54,-.205,-.05))],
             [.021,.022,.015,.013,.008],rim,parent=frame,kind='satin')
        m.box('Scharnier.'+side,h(.461*sign,-.631,-.035),(.045,.033,.049),rim,frame,
              rot=(0,tilt,0),bevel=.012,kind='satin')
    line('Brillensteg',[(-.062,-.66,-.034),(-.034,-.663,-.019),(0,-.666,-.014),
                           (.034,-.663,-.019),(.062,-.66,-.034)],[.016]*5,rim,parent=frame,kind='satin')
    # Die Oberkante bleibt stehen. Der Unterschnabel dreht mit der Zunge
    # um den Ansatz am Schädel, die dunkle Mundhöhle wird beim Öffnen sichtbar.
    def bill(name,width,rootY,top,bottom,depth,parent,color):
        rows=[]
        for j in range(33):
            t=sin((j/32-.5)*(pi-.01))
            q=sqrt(1-t*t)
            hi=top(t,q);lo=bottom(t,q)
            zz=(hi+lo)/2
            row=[]
            for k in range(28):
                phi=2*pi*k/28
                y=rootY(t,q)+q*depth*cos(phi)
                z=zz+(hi-lo)*.5*sin(phi)
                row.append(h(t*width,y,z))
            rows.append(row)
        _skin(m,name,rows,color,parent,'satin')
    def edge(t,q):return -.19-.017*q-.021*exp(-20*t*t)
    bill('Oberschnabel',.113,lambda t,q:-.553-.053*q,
         lambda t,q:-.19+.078*q**3,edge,.077,head,'#FFAC13')
    oval('Schnabelhöhle',(0,-.563,-.216),(.076,.064,.053),'#562518',
         parent=head,kind='ink')
    bill('Unterschnabel',.105,lambda t,q:-.55-.041*q,
         lambda t,q:edge(t,q)+.012*q,lambda t,q:-.19-.108*q*q,.068,jaw,'#F68A0C')
    line('Schnabelkante',[(.111*t,-.552-.103*sqrt(1-t*t),edge(t,sqrt(1-t*t))+.012)
                         for t in (-1,-.86,-.66,-.5,-.31,-.17,0,.17,.31,.5,.66,.86,1)],
         [.001]+[.005]*11+[.001],'#BE5A0B',parent=head,kind='satin',steps=3)
    oval('Zunge',(0,-.607,-.206),(.048,.038,.019),'#CD6060',parent=jaw,kind='velvet')


def _props(m,pencil,sheet):
    # Alle Elemente des Bogens liegen auf einer gemeinsamen, gedrehten Ebene.
    def paper(u,v,depth=0):
        c,s = cos(radians(13)),sin(radians(13))
        return (.225+c*u+s*v, -.561-depth, .737-s*u+c*v)

    m.box("Prüfliste", paper(0,0), (.434,.012,.59), "#FFFBF4", sheet,
          rot=(0,13,0), bevel=.005, kind="paper")
    for i in range(4):
        v=.15-i*.103
        m.box(f"Antwortzeile.{i}",paper(.031,v,.0075),(.212,.004,.018),"#BCB1AA",
              sheet,rot=(0,13,0),bevel=.0018,kind="paper")
        corners=[(-.159,v+.031),(-.097,v+.031),(-.097,v-.031),(-.159,v-.031),(-.159,v+.031)]
        path=[]
        for j in range(4):
            a,b=corners[j],corners[j+1]
            for t in (0,.12,.88):
                path.append(paper(a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),.008))
        path.append(paper(*corners[0],.008))
        m.tube(f"Kästchen.{i}",path,[.004]*len(path),"#B9AFA8",sheet,kind="ink",steps=2,sides=10)
    m.tube("Prüfhaken",[paper(u,v,.013) for u,v in
                       [(-.166,.177),(-.161,.171),(-.134,.14),(-.128,.134),
                        (-.122,.144),(-.09,.205),(-.084,.214)]],
           [.002,.011,.011,.011,.011,.011,.002],"#009844",sheet,kind="ink")

    # Rot lackierter Stift mit Metallzwinge, Radierer und farbiger Mine.
    start,end=(-.421,-.518,1.14),paper(-.209,-.03,.01)
    def rod(t):
        return tuple(a+(b-a)*t for a,b in zip(start,end))
    def part(label,t0,t1,r0,r1,color,finish):
        m.tube(label,[rod(t0),rod(t1)],[r0,r1],color,pencil,kind=finish,steps=2,sides=30)
    part("Radierer",0,.111,.035,.037,"#F43643","satin")
    m.ell("Kappe",rod(0),(.035,.035,.035),"#F43643",pencil,kind="satin")
    part("Zwinge",.082,.203,.039,.039,"#D3CCCB","metal")
    for i,t in enumerate((.094,.139,.185)):
        part(f"Rille.{i}",t,t+.009,.04,.04,"#A5958E","metal")
    part("Rotlack",.202,.829,.036,.036,"#ED1427","satin")
    part("Zedernholz",.828,.941,.036,.014,"#FBC67C","wood")
    part("Grüne Mine",.94,1,.014,.002,"#008243","satin")

