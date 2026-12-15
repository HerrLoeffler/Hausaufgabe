"""Emmi – stehende Füchsin. Offene Handachsen, separate Tafelfläche und Stift."""
from math import cos, sin, radians, sqrt


def build(m):
    # Die Bildvorlage hat eine Kopfneigung von 15 Grad. Die Gesichtsmaße sind
    # im ungedrehten Augenraum angegeben, damit die Mimik symmetrisch bleibt.
    a = radians(15)
    c, s = cos(a), sin(a)

    def kopf(x, y, z):
        return (-.005 + c*x + s*z, y, 1.362 - s*x + c*z)

    rot = (0, 15, 0)
    orange, hell, dunkel = '#F4671B', '#FF7927', '#DE5012'
    weiss, creme = '#FFF7EB', '#F8E7D7'
    kastanie, braun, spitze = '#673829', '#542C22', '#48241B'
    tinte, iris = '#2B1514', '#994916'
    m.joint('Brust', (0, .005, .461))
    m.joint('Kopf', (0, -.025, 1.096), 'Brust')
    m.joint('Kiefer', kopf(0, -.322, -.157), 'Kopf')
    m.joint('Schwanz', (-.071, .103, .413))
    for f, seite in [(-1, 'L'), (1, 'R')]:
        m.joint('Ohr.' + seite, kopf(f*.276, .001, .117), 'Kopf')
        m.joint('Arm.' + seite, (f*.168, -.018, .964), 'Brust')
    m.joint('Hand.L', (-.349, -.221, .850), 'Arm.L')
    m.joint('Hand.R', (.383, -.258, .711), 'Arm.R')
    m.joint('Stift', (-.402, -.344, .925), 'Hand.L')
    m.joint('Blatt', (.430, -.361, .691), 'Hand.R')

    # Die Schweifspitze klappt leicht nach unten. Zwei geschachtelte Volumen
    # machen die helle Blesse rundum geschlossen, auch in der Seitenansicht.
    m.loft('Fuchsrute', [
        (-.693,.198,.420,.003,.003), (-.663,.202,.443,.080,.110),
        (-.609,.206,.484,.133,.178), (-.514,.221,.480,.172,.226),
        (-.400,.229,.448,.188,.225), (-.285,.223,.412,.161,.181),
        (-.174,.208,.411,.133,.122), (-.074,.133,.433,.087,.084),
        (-.033,.118,.438,.016,.018)], orange, 'Schwanz', axis='X')
    m.loft('Schweifspitze', [
        (-.790,.178,.527,.003,.002), (-.782,.181,.567,.044,.052),
        (-.752,.190,.611,.100,.092), (-.691,.196,.644,.151,.137),
        (-.619,.204,.633,.175,.182), (-.556,.208,.659,.169,.172),
        (-.492,.217,.696,.147,.132), (-.418,.230,.733,.115,.080),
        (-.362,.231,.742,.051,.035), (-.328,.227,.729,.002,.003)],
        creme, 'Schwanz', axis='X')
    # Zwei kleine Haarspitzen gliedern die Farbkante.
    for i, (x, y, z) in enumerate([(-.593,.054,.542),(-.484,.087,.644)]):
        m.tube('Schweifsträhne.'+str(i), [(x-.068,y+.024,z+.090),
            (x-.012,y+.008,z+.028),(x+.046,y+.006,z-.033)],
            [.036,.027,.001], creme, 'Schwanz')

    for f, seite in [(-1, 'L'), (1, 'R')]:
        m.loft('Stiefel.'+seite, [
            (.257*f,-.028,-.031,.125,.116), (.250*f,-.017,.043,.145,.131),
            (.232*f,.002,.138,.119,.110), (.211*f,.014,.243,.113,.108),
            (.191*f,.008,.330,.106,.096), (.168*f,.006,.374,.043,.040)],
            braun, flat=0)
        m.ell('Ballen.'+seite, (.265*f,-.074,.062), (.162,.161,.093),
              braun, exp=.82, flat=0)
        for i in range(4):
            x = .160+i*.073
            y = [-.189,-.206,-.196,-.170][i]
            m.ell('Zehe.'+seite+str(i+1), (f*x,y,.056),
                  (.060,.081,[.078,.086,.084,.074][i]),
                  kastanie, rot=(0,0,f*10), flat=0, exp=.91)
        m.loft('Hose.'+seite, [
            (.208*f,.002,.205,.032,.036), (.209*f,.002,.225,.112,.105),
            (.207*f,.007,.277,.162,.148), (.200*f,.010,.363,.177,.167),
            (.184*f,.017,.452,.155,.156), (.157*f,.015,.535,.119,.126),
            (.134*f,.016,.591,.055,.064)], orange)
    m.loft('Rumpf', [
        (0,.021,.291,.045,.052), (0,.023,.329,.163,.136),
        (0,.025,.423,.244,.190), (0,.021,.550,.259,.215),
        (0,.008,.753,.229,.200), (0,.000,.915,.240,.191),
        (0,.006,1.039,.212,.165), (0,.011,1.146,.150,.123),
        (0,.015,1.182,.070,.075)], orange, 'Brust')
    m.loft('Brustfell', [
        (0,-.091,.318,.006,.006), (0,-.113,.360,.068,.047),
        (0,-.134,.452,.117,.072), (0,-.150,.596,.116,.071),
        (0,-.145,.764,.111,.075), (0,-.138,.902,.146,.083),
        (0,-.122,1.028,.187,.089), (0,-.096,1.125,.134,.092),
        (0,-.080,1.155,.044,.053)], creme, 'Brust')
    for f, seite in [(-1, 'L'), (1, 'R')]:
        for i in range(3):
            x,z = .115-.013*i, 1.017-.057*i
            m.tube('Kragen.'+seite+str(i), [(f*(x-.033),-.153,z+.036),
                (f*x,-.155,z),(f*(x+.050),-.138,z-.045)],
                [.036,.031,.001], creme, 'Brust')

    # Schädel, seitliche Backen und heller Unterkiefer. Der Querschnitt der
    # Backen wird zum Kinn breiter und läuft zu den Ohren spitz aus.
    m.ell('Stirn', kopf(0,-.050,.019), (.410,.327,.338),
          hell, 'Kopf', rot=rot, segments=64)

    def wange(name, profil, farbe):
        werte = [(-x,y,z,ry,rz) for x,y,z,ry,rz in profil[:0:-1]] + profil
        m.loft(name, [(*kopf(x,y,z),ry,rz) for x,y,z,ry,rz in werte],
               farbe,'Kopf',axis='X',sides=56)
    wange('Backenfell', [
        (0,-.066,-.086,.303,.202), (.154,-.070,-.090,.283,.193),
        (.276,-.068,-.095,.250,.163), (.361,-.052,-.095,.201,.133),
        (.431,-.055,-.095,.134,.090), (.470,-.066,-.086,.066,.048),
        (.487,-.075,-.063,.003,.003)], orange)
    wange('Weisse Wangen', [
        (0,-.204,-.204,.208,.117), (.108,-.199,-.192,.204,.121),
        (.208,-.183,-.179,.191,.126), (.297,-.165,-.161,.165,.112),
        (.371,-.148,-.148,.125,.087), (.420,-.119,-.147,.074,.053),
        (.450,-.095,-.139,.003,.003)], weiss)
    for f, seite in [(-1,'L'), (1,'R')]:
        for i in range(3):
            d = .027*i
            m.tube('Wangensträhne.'+seite+str(i), [
                kopf(f*.346,-.144,-.036-d),kopf(f*.417,-.129,-.069-d),
                kopf(f*(.485-.004*i),-.086,-.043-d)],
                [.049,.043,.002], orange,'Kopf')
        # Ohrbasis, dunkler Saum und cremefarbene innere Muschel. Auf beiden
        # Seiten bleibt der dunkle Rand auch hinter der Muschel geschlossen.
        parent = 'Ohr.'+seite
        def ohr(name, profil, farbe):
            m.loft(name+'.'+seite,[(*kopf(f*x,y,z),rx,ry)
                  for x,y,z,rx,ry in profil],farbe,parent,sides=40)
        ohr('Ohrfell', [
            (.253,.011,.036,.079,.053), (.281,.007,.102,.143,.098),
            (.302,.008,.181,.158,.108), (.325,.016,.269,.145,.094),
            (.355,.020,.356,.112,.076), (.382,.024,.432,.072,.054),
            (.398,.024,.476,.030,.025)], dunkel)
        ohr('Ohrsaum', [
            (.348,.026,.339,.084,.056),(.371,.024,.391,.100,.072),
            (.388,.024,.452,.080,.064),(.406,.023,.515,.054,.042),
            (.416,.023,.548,.032,.029),(.420,.020,.560,.006,.007)],spitze)
        ohr('Ohrmuschel', [
            (.290,-.064,.131,.035,.021),(.301,-.066,.202,.088,.054),
            (.325,-.062,.280,.093,.052),(.352,-.048,.356,.074,.045),
            (.379,-.038,.427,.044,.030),(.401,-.027,.480,.016,.013),
            (.408,-.021,.496,.002,.002)],'#FFDFC9')
        for i in range(3):
            x,z = .281+i*.018, .232+i*.043
            m.tube('Ohrflaum.'+seite+str(i),[kopf(f*(x-.018),-.080,z-.018),
                kopf(f*x,-.101+i*.006,z),kopf(f*(x+.035),-.099+i*.009,z+.035)],
                [.021,.013,.001],creme,parent)
        # Augenbrauen liegen auf der Krümmung der Stirn.
        braue = []
        for x,z in [(.115,.201),(.127,.206),(.160,.205),(.199,.195),(.236,.176),(.264,.148)]:
            y = -.050-.327*sqrt(1-(x/.410)**2-((z-.019)/.338)**2)
            braue.append(kopf(f*x,y-.006,z))
        m.joint('Braue.'+seite,braue[2],'Kopf')
        m.tube('Brauenbogen.'+seite,braue,[.003,.016,.017,.014,.010,.001],
               spitze,'Braue.'+seite,kind='velvet')
        x0,z0 = .177,.009
        m.eye(seite,kopf(f*x0,-.345,z0),.089,.096,iris=iris,depth=.064,
              gaze=(-f*.018,-.008))
        bogen = [(-.079,.024,-.365),(-.060,.064,-.366),(-.022,.091,-.360),
                 (.025,.092,-.356),(.068,.063,-.351),(.088,.020,-.341),
                 (.087,-.018,-.333),(.067,-.057,-.335)]
        m.tube('Lidbogen.'+seite,[kopf(f*(x0+dx),y,z0+dz) for dx,dz,y in bogen],
               [.002,.005,.007,.008,.008,.007,.004,.001],
               tinte,'Kopf',kind='velvet')
        for i in range(2):
            x,z = .248+.010*i,.069-.016*i
            m.tube('Wimper.'+seite+str(i),[kopf(f*x,-.349,z-.007),
                kopf(f*(x+.009),-.347,z-.001),kopf(f*(x+.016),-.345,z+.011)],
                [.004,.003,.0007],tinte,'Kopf',kind='velvet')

    # Schnauze mit eigener Unterlippe und geschwungenen Mundwinkeln.
    m.ell('Kinn',kopf(0,-.368,-.214),(.111,.051,.051),
          weiss,'Kiefer',rot=rot)
    m.ell('Unterlippe',kopf(0,-.399,-.183),(.087,.033,.016),
          tinte,'Kiefer',rot=rot,kind='velvet')
    for f, seite in [(-1,'L'),(1,'R')]:
        m.ell('Schnauze.'+seite,kopf(f*.057,-.394,-.143),
              (.081,.059,.048),weiss,'Kopf',rot=rot)
        m.tube('Lächeln.'+seite,[kopf(f*x,y,z) for x,y,z in [
            (.000,-.432,-.179),(.031,-.429,-.183),(.064,-.423,-.185),
            (.100,-.423,-.178),(.125,-.426,-.151),(.132,-.418,-.140),
            (.137,-.401,-.142)]],[.005,.004,.0035,.0035,.004,.004,.001],
            tinte,'Kopf',kind='velvet')
    m.tube('Nasensteg',[kopf(0,-.449,-.126),kopf(0,-.438,-.152),kopf(0,-.432,-.183)],
           [.004,.003,.004],tinte,'Kopf',kind='velvet')
    m.ell('Nasenkuppe',kopf(0,-.453,-.108),(.062,.041,.041),
          '#422725','Kopf',rot=rot,kind='satin',exp=.91)
    for f, seite in [(-1,'L'),(1,'R')]:
        m.ell('Nasenloch.'+seite,kopf(f*.029,-.488,-.116),(.010,.004,.008),
              '#190F0E','Kopf',rot=rot,kind='velvet')

    # Linker Arm und Marker. Alle Metall- und Farbteile folgen der Stiftachse.
    m.tube('Ärmel.L',[(-.139,-.006,.984),(-.231,-.059,.909),
            (-.303,-.111,.805),(-.347,-.182,.801),(-.358,-.235,.856)],
            [.096,.113,.105,.093,.076],orange,'Arm.L')
    m.ell('Pfote.L',(-.397,-.280,.896),(.104,.086,.125),
          braun,'Hand.L',rot=(0,-24,0))
    def stift(u,v=0,y=-.344):
        return (-.402-.442*u+.897*v, y, .925+.897*u+.442*v)
    def segment(name,anfang,ende,radius,farbe):
        m.tube(name,[stift(anfang),stift((anfang+ende)/2),stift(ende)],
               [radius]*3,farbe,'Stift',kind='satin')
    segment('Markerhülse',-.154,.140,.049,'#FFFAF5')
    segment('Markerkragen',.138,.191,.050,'#FF6400')
    segment('Markerkappe',-.211,-.151,.050,'#FF6400')
    segment('Markerrand',-.214,-.208,.040,'#E65708')
    segment('Schreibspitze',.189,.230,.030,'#FF7606')
    m.ell('Schreibfilz',stift(.229),(.030,.030,.022),
          '#FF7606','Stift',rot=(0,-26,0),kind='velvet')
    m.ell('Daumen.L',stift(.029,.069,-.310),(.044,.045,.061),
          kastanie,'Hand.L',rot=(0,-25,0))
    for i in range(3):
        h=.036-.062*i
        m.tube('Finger.L'+str(i+1),[stift(h-.045,-.076,-.294),
            stift(h-.015,-.088,-.347),stift(h,-.057,-.389),
            stift(h+.003,-.012,-.401),stift(h+.003,.001,-.399)],
            [.035,.039,.037,.032,.017],kastanie,'Hand.L')
        m.ell('Kuppe.L'+str(i+1),stift(h+.003,-.010,-.400),
              (.026,.030,.031),kastanie,'Hand.L',rot=(0,-26,0))

    # Rechte Hand hält ein Blatt am Rand. Die drei leicht geschwungenen
    # Schriftproben brechen am Ende mit einer unregelmäßigen Filzkante ab.
    m.tube('Ärmel.R',[(.152,.008,.981),(.247,-.033,.914),(.316,-.089,.792),
            (.349,-.158,.729),(.386,-.238,.712)],
            [.093,.107,.099,.085,.075],orange,'Arm.R')
    def papier(x,z,y=-.368):
        return (.273+c*x+s*z,y,.747-s*x+c*z)
    m.box('Papier',papier(0,0),(.381,.010,.468),'#FFFAF0','Blatt',
          rot=rot,bevel=.004,kind='paper')
    for i,farbe in enumerate(['#077BF0','#FF8610','#35AF26']):
        for j in range(3):
            x0=-.139+.004*j
            z0=.073-.099*i+.013*j
            m.tube('Farbstrich.'+str(i+1)+'.'+str(j+1), [
                papier(x0+x,z0+z,-.374) for x,z in [
                    (0,.001),(.012,.009),(.080,.041),(.162,.069),
                    (.231,.085),(.246-.002*j,.086)]],
                    [.003,.009,.009,.009,.008,.002],farbe,'Blatt',kind='ink',sides=10)
    m.ell('Pfote.R',papier(.192,-.091,-.302),(.096,.074,.117),
          braun,'Hand.R',rot=rot)
    for i in range(3):
        h=-.030-.061*i
        m.tube('Finger.R'+str(i+1),[papier(.213,h-.006,-.321),
            papier(.240,h-.009,-.364),papier(.216,h,-.396),
            papier(.162,h+.004,-.404),papier(.146,h+.003,-.401)],
            [.036,.035,.036,.032,.018],kastanie,'Hand.R')
        m.ell('Kuppe.R'+str(i+1),papier(.157,h+.004,-.404),
              (.030,.030,.031),kastanie,'Hand.R',rot=rot)
