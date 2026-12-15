"""Remy • Neutralpose, rechts am Blatt vorbei zur Kamera gewandt."""
from math import cos, sin, radians

def build(m):
    blau,hell,flanke,sohle = '#93B9F2','#A3C6FF','#7EA6E6','#94B8EF'
    elfenbein,braue = '#FFF1CC','#283663'
    m.joint("Brust",(-.06,.08,.32))
    m.joint("Kopf",(.012,.01,.974),"Brust")
    m.joint("Kiefer",(.111,-.22,1.128),"Kopf")
    m.joint("Schwanz",(-.35,.31,.334))
    m.joint("Arm.L",(-.277,-.046,.836),"Brust")
    m.joint("Arm.R",(.271,-.012,.826),"Brust")
    m.joint("Ohr.L",(-.301,.043,1.31),"Kopf")
    m.joint("Ohr.R",(.406,.12,1.37),"Kopf")
    m.joint("Rüssel",(.165,-.405,1.228),"Kopf")
    m.joint("Rüsselbogen",(.34,-.688,1.103),"Rüssel")
    m.joint("Rüsselspitze",(.558,-.8,1.078),"Rüsselbogen")
    m.joint("Schreibmaschine",(.299,-.705,0))
    m.joint("Wagen",(.36,-.855,.354),"Schreibmaschine")
    m.joint("Papier",(.36,-.855,.379),"Wagen")

    # Last auf dem breiten Sitz, den Fersen und den beiden Ballen.
    m.ell("Sitz",(-.052,.123,.285),(.468,.42,.338),flanke,flat=0,exp=.91)
    m.loft("Bauch",[(-.035,.112,.12,.267,.26),(-.052,.103,.38,.45,.42),
          (-.035,.092,.654,.386,.362),(-.014,.06,.837,.332,.29),
          (.009,.052,.975,.24,.207),(.015,.05,1.038,.128,.145)],blau,"Brust")
    for s,x,y,angle in [('L',-.455,-.511,-13),('R',.813,-.273,22)]:
        k = 1 if s=='L' else .90
        a=radians(angle)
        m.ell('Schenkel.'+s,(x*.65,y*.43,.235),(.228,.429,.259),flanke,
              rot=(0,0,angle*1.6),flat=0)
        m.ell('Ferse.'+s,(x-.056*sin(a),y+.112,.176),(.224*k,.26,.229*k),blau,
              rot=(0,0,angle),flat=0)
        m.ell('Fuß.'+s,(x,y,.146),(.238*k,.164,.174*k+.011),sohle,
              rot=(0,0,angle),flat=0,exp=.91)
        for i in range(-1,2):
            u=i*.136*k
            v=-(.142 if not i else .117)
            m.ell('Zeh.'+s+str(i+2),(x+u*cos(a)-v*sin(a),y+u*sin(a)+v*cos(a),
                  (.198-.016*abs(i)+i*(-.017 if s=='L' else .015))*k),
                  ((.075-.013*abs(i))*k,.040,(.076-.009*abs(i))*k),elfenbein,
                  rot=(-14,i*10-angle*.76,angle+i*19),kind='ivory',exp=.83,segments=28)

    m.tube("Schwanzbogen",[(-.327,.302,.341),(-.535,.239,.193),(-.642,.174,.198),
           (-.718,.122,.276)],[.061,.049,.043,.039],flanke,'Schwanz')
    for i,(dx,dz) in enumerate([(0,.005),(-.043,-.055),(.045,-.04)]):
        m.tube("Quaste."+str(i),[(-.696,.125,.251),(-.748+dx,.113,.311),
               (-.787+dx,.095,.395+dz),(-.841+dx*.6,.08,.508+dz)],
               [.022,.076,.065,.002],'#243C79','Schwanz')
    # Ohrmuscheln mit weichem Saum. Zum unteren Rand läuft das Blau dünn aus.
    for s,d in [('L',-1),('R',1)]:
        # x, Tiefe, Höhe, halbe Dicke, vertikaler Radius
        sections=[(.254,.064,1.263,.043,.115),(.351,.054,1.262,.124,.297),
                  (.473,.035,1.268,.163,.423),(.628,.022,1.265,.167,.467),
                  (.791,.008,1.263,.142,.416),(.971,.003,1.246,.112,.284),
                  (1.072,.009,1.239,.082,.145),(1.095,.015,1.231,.04,.067),
                  (1.101,.02,1.226,.002,.003)]
        def profile(inner):
            rings=[]
            for x,y,z,t,h in sections:
                f=min(1.,h/.36)
                if inner:
                    x*=.979
                    y-=t*.78
                    z-=.075*f
                    t*=.41
                    h-=.094*f
                rings.append((d*x,y+.092*d,z+.054*d,t,h))
            return rings[::d]
        m.loft("Pavillon."+s,profile(False),blau,'Ohr.'+s,axis='X',sides=48)
        m.loft("Velours rose."+s,profile(True),'#FFA0A8','Ohr.'+s,axis='X',
               kind='velvet',sides=48)

    # Leicht birnenförmiger Kopf, weicher Übergang von Wangen zu Stirn.
    profil=[(.012,-.041,.922,.012,.014),
           (.022,-.043,.938,.168,.188),(.036,-.052,.991,.336,.313),
           (.049,-.061,1.074,.454,.398),(.058,-.068,1.2,.51,.444),
           (.054,-.057,1.353,.493,.444),(.049,-.041,1.526,.437,.405),
           (.043,-.02,1.687,.34,.326),(.038,-.014,1.785,.226,.219),
           (.033,-.006,1.834,.097,.105),(.03,0,1.847,.003,.003)]
    m.loft("Wangen und Stirn",profil,hell,'Kopf',sides=64)
    def gesicht(x,z,abstand=.002):
        # Brauen und Lippen folgen der gekrümmten Oberfläche der Wangen.
        i=next(i for i in range(len(profil)-1) if profil[i][2]<=z<=profil[i+1][2])
        def schnitt(t):
            return [.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+
                       (-a+3*b-3*c+d)*t*t*t) for a,b,c,d in zip(*profil[i-1:i+3])]
        l,h=0,1
        for _ in range(12):
            t=(l+h)*.5
            if schnitt(t)[2] < z: l=t
            else: h=t
        cx,cy,cz,rx,ry=schnitt((l+h)*.5)
        return x,cy-ry*max(0,1-((x-cx)/rx)**2)**.5-abstand,z
    for i,(x,y,z,rx,rz,r) in enumerate([(-.059,.004,1.851,.043,.083,17),
            (.031,.009,1.887,.057,.135,38),(.126,.036,1.863,.057,.151,69),
            (.105,-.095,1.846,.045,.112,79)]):
        m.ell('Haartolle.'+str(i),(x,y,z),(rx,.052,rz),blau,'Kopf',rot=(0,r,0))

    for s,x,y,z,w,h,dx in [('L',-.111,-.462,1.327,.112,.116,.018),
                            ('R',.345,-.390,1.394,.087,.119,-.01)]:
        m.eye(s,(x,y,z),w,h,iris='#1066B3',gaze=(dx,-.008),depth=.093)
        p=[(-.991,-.10),(-.905,.39),(-.54,.833),(0,1.),(.54,.833),(.905,.39),(.991,-.1)]
        m.tube('Lidbogen.'+s,[(x+u*w,y-.014,z+v*h) for u,v in p],
               [.002,.007,.011,.012,.01,.007,.002],'#15192D','Auge.'+s,kind='ink',sides=12)
    m.tube('Braue.L',[gesicht(-.242,1.489),gesicht(-.197,1.544),
           gesicht(-.147,1.577),gesicht(-.106,1.586),gesicht(-.087,1.584)],
           [.002,.012,.017,.017,.002],braue,'Kopf')
    m.tube('Braue.R',[gesicht(.268,1.648),gesicht(.289,1.655),
           gesicht(.33,1.643),gesicht(.365,1.621),gesicht(.391,1.588)],
           [.002,.017,.015,.011,.002],braue,'Kopf')
    m.ell('Rouge.L',gesicht(-.216,1.182,-.006),(.091,.018,.052),'#FFB2B4','Kopf',
          rot=(6,-7,-31),kind='velvet')
    m.ell('Rouge.R',gesicht(.443,1.269,-.010),(.064,.021,.051),'#FFB2B4','Kopf',
          rot=(0,-9,49),kind='velvet')
    m.tube("Lächeln",[gesicht(-.052,1.164),gesicht(-.027,1.162),
           gesicht(.008,1.129),gesicht(.079,1.096),gesicht(.155,1.099),gesicht(.213,1.116)],
           [.002,.008,.008,.009,.006,.001],'#344567','Kiefer',kind='ink')

    # Drei überlappende, unabhängig schwenkbare Rüsselabschnitte.
    m.tube("Rüsselansatz",[(.145,-.393,1.226),(.177,-.49,1.23),
           (.213,-.56,1.198),(.27,-.63,1.148),(.341,-.686,1.103),
           (.384,-.716,1.09),(.405,-.731,1.082)],
           [.129,.144,.139,.129,.117,.103,.071],hell,'Rüssel',sides=40)
    m.tube("Rüsselmitte",[(.274,-.634,1.147),(.309,-.667,1.12),(.341,-.686,1.103),
           (.434,-.747,1.077),(.559,-.8,1.078),(.608,-.817,1.089),(.632,-.83,1.101)],
           [.066,.107,.118,.111,.101,.089,.056],hell,'Rüsselbogen',sides=40)
    m.tube("Rüsselheber",[(.504,-.775,1.073),(.545,-.793,1.076),(.593,-.811,1.087),
           (.661,-.849,1.119),(.71,-.894,1.161),(.74,-.939,1.183)],
           [.062,.099,.098,.091,.088,.074],hell,'Rüsselspitze',sides=40)
    m.ell("Rüsselrand",(.747,-.951,1.187),(.093,.053,.088),hell,'Rüsselspitze',
          rot=(-18,0,23))
    m.ell("Nasenloch",(.767,-.998,1.203),(.037,.009,.039),'#365889','Rüsselspitze',
          rot=(-18,0,23),kind='velvet')
    # Falten am Außenbogen entlang zweier orthogonaler Radien.
    for i,(x,y,z,r,q,t) in enumerate([(.177,-.49,1.23,.143,20,9),
               (.213,-.56,1.198,.138,34,27),(.27,-.63,1.148,.128,45,28),
               (.307,-.66,1.121,.121,52,26)]):
        q,t=radians(q),radians(t)
        falte=[]
        for a,k in [(-59,.952),(-34,.998),(0,1.0),(34,.998),(59,.952)]:
            u,v=sin(radians(a))*r*k,cos(radians(a))*r*k
            falte.append((x+u*cos(q)+v*sin(q)*sin(t),
                          y+u*sin(q)-v*cos(q)*sin(t),z+v*cos(t)))
        m.tube("Rüsselfalte."+str(i),falte,[.001,.004,.005,.004,.001],
               blau,'Rüssel',sides=10)

    m.tube('Unterarm.L',[(-.232,-.014,.792),(-.321,-.136,.737),
           (-.377,-.292,.657),(-.342,-.4,.653),(-.2,-.488,.684)],
           [.146,.151,.146,.138,.119],blau,'Arm.L',sides=36)
    m.tube('Unterarm.R',[(.225,-.021,.778),(.283,-.129,.722),
           (.324,-.25,.693),(.334,-.379,.672)],[.137,.137,.13,.106],blau,'Arm.R',sides=36)
    for s,x,y,z in [('L',-.084,-.523,.669),('R',.345,-.418,.667)]:
        m.ell("Hand."+s,(x,y,z),(.186,.143,.123),blau,"Arm."+s,rot=(0,-12 if s=='L' else 8,0))
        for i in range(3):
            m.ell("Finger."+s+str(i),(x-.062+i*.089,y-.119+.018*abs(i-1),
                  z-.061+(.03*i if s=='L' else .016-.009*i)),(.048,.049,.061),
                  elfenbein,"Arm."+s,rot=(10,-18+i*4,0),kind='ivory',segments=24)
    _machine(m)

def _machine(m):
    """Getrennte Mechanik. Lokale Achsen der nach rechts gedrehten Maschine."""
    angle=20
    a=radians(angle)
    enamel,lip,coal,chrome='#1357A8','#1A66BC','#1D2536','#BCAFA0'
    case,slider='Schreibmaschine','Wagen'
    def p(x,y,z):
        return (.299+x*cos(a)-y*sin(a),-.705+y*cos(a)+x*sin(a),z)
    def plate(name,x,y,z,w,d,h,col,parent=case,bevel=.012,kind='satin',tilt=0):
        m.box(name,p(x,y,z),(w,d,h),col,parent,rot=(tilt,0,angle),bevel=bevel,kind=kind)
    def drum(name,x,y,z,half,r,col,kind='metal'):
        m.ell(name,p(x,y,z),(half,r,r),col,slider,rot=(0,0,angle),
              exp=.43,kind=kind,segments=32)
    for i,x in enumerate((-.335,.335)):
        for j,y in enumerate((-.263,.263)):
            m.ell("Gummifuß."+str(i)+str(j),p(x,y,.014),(.055,.055,.036),
                  coal,case,kind='velvet',exp=.64,flat=0,segments=24)
    plate('Emaillegehäuse',0,0,.196,.802,.655,.32,enamel,bevel=.035)
    plate('Frontblende',0,-.25,.25,.787,.154,.266,lip,bevel=.025)
    plate('Tastenbett',0,.096,.356,.716,.418,.04,coal,bevel=.017,tilt=6)
    for s,k in [('L',-1),('R',1)]:
        plate("Seitenwange."+s,k*.375,.078,.352,.048,.464,.047,lip,bevel=.015,tilt=6)
    # Eng gefasste Messingtasten, je eine Achse pro Taste.
    for j in range(3):
        y=.003+j*.105
        z=.431+j*.039
        for i in range(7):
            x=(i-3)*.097+(j%2)*.018
            n=str(j)+'.'+str(i)
            m.tube("Stößel."+n,[p(x,y,.349),p(x,y,z)],
                   [.016,.016],'#493D32',case,kind='metal',steps=2,sides=12)
            m.ell("Taste."+n,p(x,y,z),(.041,.041,.016),'#E6C894',
                  case,kind='metal',exp=.43,segments=20)
    drum('Schreibwalze',0,-.179,.408,.407,.066,'#212232','velvet')
    drum('Andruckstange',0,-.276,.435,.387,.011,chrome)
    for s,k in [('L',-1),('R',1)]:
        plate('Walzenlager.'+s,k*.381,-.195,.394,.033,.183,.105,chrome,
              slider,.013,'metal')
        drum('Achse.'+s,k*.418,-.179,.408,.042,.03,chrome)
        drum('Blende.'+s,k*.431,-.179,.408,.012,.062,chrome)
        drum('Rändelrad.'+s,k*.461,-.179,.408,.028,.065,'#282936','satin')
        drum('Nabe.'+s,k*.486,-.179,.408,.008,.035,'#353441','metal')
        plate('Blatthalter.'+s,k*.211,-.277,.441,.036,.027,.107,
              chrome,slider,.009,'metal',-12)
    plate('Schreibpapier',0,-.186,.54,.572,.006,.326,'#FFF8EB',
          'Papier',.002,'paper',-23)
    m.tube('Zeilenschalter',[p(.444,-.179,.406),p(.506,-.179,.41),
           p(.543,-.174,.437),p(.59,-.163,.517),p(.608,-.158,.534)],
           [.015,.015,.015,.015,.016],chrome,slider,kind='metal')
    m.ell("Hebelknauf",p(.612,-.157,.535),(.036,.036,.036),chrome,slider,kind='metal')
