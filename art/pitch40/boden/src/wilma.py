"""Wilma · bewegliche Eule mit durchgehender Brillenfassung, Prüfbogen und Stift."""
from math import cos, sin, radians, pi, sqrt


def build(m):
    chest = m.joint("Brust", (0, 0, .34))
    head = m.joint("Kopf", (0, -.015, 1.036), chest)
    left = m.joint("Arm.L", (-.397, -.135, .94), chest)
    right = m.joint("Arm.R", (.397, -.135, .892), chest)
    pencil = m.joint("Stift", (-.32, -.55, .973), left)
    sheet = m.joint("Prüfbogen", (.476, -.563, .68), right)

    brown, shade, cocoa = "#A15D45", "#79402F", "#8B4F38"
    cream, gold = "#FFF0DE", "#FF9F14"
    plumage = ("#A86148", "#AF694E", "#A46047", "#B26D53")
    rim = "#4C1D10"

    # Die tiefen Ballen und alle sechs Vorderzehen liegen auf derselben Ebene.
    for sign, side in ((-1, "L"), (1, "R")):
        m.ell("Ballen." + side, (sign*.236, -.033, .09), (.167, .162, .119),
              "#EA840A", kind="satin", flat=0)
        m.ell("Fessel." + side, (sign*.207, .003, .178), (.092, .096, .116),
              "#E58A16", kind="velvet")
        for i in range(3):
            m.ell(f"Zehe.{side}.{i+1}", (sign*(.155+.095*i), -.182+.025*i, .066),
                  (.068, .168-.012*i, .097), gold, rot=(15, 0, sign*(4+16*i)),
                  kind="satin", flat=0, exp=.94)
    m.ell("Rumpf", (0, .011, .664), (.539, .422, .53), cocoa, chest, exp=.93)
    m.ell("Brustlatz", (0, -.23, .643), (.422, .238, .472), "#F3CCAA", chest)
    # Gebogene, überlappende Reihen folgen der Wölbung des Brustlatzes.
    for row, (z, count) in enumerate(((.309, 4), (.403, 5), (.508, 4), (.614, 5), (.72, 3), (.816, 2))):
        for i in range(count):
            x = (i - (count - 1)/2)*.123
            zz = z+.045*abs(x)/.25
            d = sqrt(1-(x/.422)**2-((zz-.643)/.472)**2)
            y = -.23-.238*d+.013
            m.ell(f"Daune.{row}.{i}", (x,y,zz), (.079,.035,.109),
                  ("#F8DABC", "#FFDFC2", "#FFE6CB", "#FFEAD2", "#FFECD6", "#FFEBDA", cream)[row],
                  chest, rot=(80*(zz-.643), -19*x, 91*x), segments=24)

    # Flügel, Schwingen und greifende Fiedern. Die Federn überdecken den
    # Stiftschaft bzw. die Blattkante, ohne die Häkchen-Spalte zu verdecken.
    m.ell("Schulter.L", (-.446, -.23, .766), (.233, .302, .286), cocoa, left, rot=(1, 21, 0))
    m.ell("Schulter.R", (.491, -.205, .668), (.201, .279, .273), cocoa, right, rot=(-2,-17,0))
    m.ell("Hand.L", (-.431, -.472, .775), (.206,.126,.198), shade, left)
    m.ell("Hand.R", (.51, -.456, .625), (.13,.156,.198), shade, right)
    # Mittelpunkt, Halblänge, Halbbreite und Drehung um Y in Grad.
    schwingen = [
        (-.568,-.367,.633,.175,.064, 3),(-.468,-.445,.616,.167,.069,-21),
        (-.386,-.514,.641,.153,.07,-37),(-.658,-.366,.747,.145,.05,12),
        (-.599,-.464,.761,.161,.064, 19),(-.613,-.36,.898,.145,.059, 44),
        (-.352,-.602,.64,.159,.059,-47),(-.297,-.603,.72,.164,.061,-56),
        (-.273,-.61,.801,.173,.064,-64),(-.279,-.607,.887,.171,.062,-73),
        (-.449,-.616,.693,.132,.068,-16),(-.398,-.642,.779,.128,.071,-39),
        (-.534,-.563,.819,.119,.06,18),(-.583,-.485,.89,.103,.057,41),
        (-.376,-.644,.872,.104,.057,-54),(-.472,-.616,.867,.109,.055,13),
        (-.461,-.62,.94,.068,.04,39)]
    deckfedern = [
        (.581,-.373,.519,.176,.059,31),(.639,-.333,.625,.154,.054,-4),
        (.633,-.299,.774,.131,.054,-42),(.555,-.471,.489,.16,.053,37),
        (.482,-.571,.496,.13,.051,49),(.443,-.614,.572,.124,.057,66),
        (.428,-.636,.662,.137,.059,77),(.47,-.639,.744,.115,.052,83),
        (.593,-.541,.601,.134,.05,17),(.528,-.633,.615,.114,.05,38),
        (.53,-.668,.706,.074,.044,61),(.615,-.552,.722,.096,.043,-22),
        (.577,-.612,.763,.06,.034,-37)]
    for side, wing, plumes in (("L",left,schwingen),("R",right,deckfedern)):
        for i, (x,y,z,a,b,angle) in enumerate(plumes):
            color = cocoa if i<4 else plumage[i%4]
            m.ell(f"Schwinge.{side}.{i:02}", (x,y,z), (b,b*.84,a),
                  color, wing, rot=(0,angle,0), exp=1.09, segments=28)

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

    # Eine leichte Neigung gibt der Neutralpose den Ausdruck der Vorlage.
    tilt=10
    ct,st=cos(radians(tilt)),sin(radians(tilt))
    def h(x,y,z):
        return (x*ct+z*st,y,1.392+z*ct-x*st)
    def oval(label,xyz,rad,col,angle=0,bank=0,parent=head,kind="fur",exp=1):
        m.ell(label,h(*xyz),rad,col,parent,rot=(bank,angle+tilt,0),kind=kind,exp=exp)
    def line(label,points,radii,col,parent=head,kind="fur"):
        m.tube(label,[h(*p) for p in points],radii,col,parent,kind=kind,steps=4,sides=16)

    jaw=m.joint("Kiefer",h(0,-.483,-.115),head)
    oval("Kopfflaum",(0,.006,0),(.631,.454,.466),brown,exp=.92)
    for sign,side in ((-1,"L"),(1,"R")):
        tuft=m.joint("Federohren."+side,h(sign*.412,-.053,.323),head)
        for k,(x,z,size,angle) in enumerate(((.467,.403,.162,49),(.485,.369,.156,65),
                                             (.484,.334,.132,79),(.414,.371,.12,56))):
            oval(f"Ohrfeder.{side}.{k}",(sign*x,-.066-.035*k,z),
                 (.053,.063,size),plumage[k],angle*sign,parent=tuft,exp=1.26)
        # Die beiden hellen Wangen überlappen sich weit unterhalb des Schnabels.
        oval("Gesichtsschleier."+side,(.214*sign,-.321,-.055),(.311,.201,.326),cream,
             -sign*13,exp=.93)
        oval("Wange."+side,(sign*.284,-.463,-.171),(.119,.037,.057),
             "#FFDDC9",sign*-14,kind="velvet")
    oval("Kinn",(0,-.276,-.227),(.304,.166,.154),cream)
    # Die Schuppenfedern kippen von der Stirn zu den Schläfen hin nach außen.
    for row,(y,n,extent) in enumerate(((-.135,15,109),(-.25,11,101))):
        for i in range(n):
            angle=extent*(2*i/(n-1)-1)
            a=radians(angle)
            d=sqrt(1-(y/.46)**2)
            x,z=.628*sin(a)*d,.457*cos(a)*d
            m.ell(f"Scheitel.{row}.{i}", h(x,y,z), (.098 if row else .093,.037,.1),
                  plumage[(i+row)%4],head,rot=(-51+row*14,tilt+angle,0),exp=1.15,segments=24)

    for sign,side in ((-1,"L"),(1,"R")):
        for i,(x,z,a) in enumerate(((.298,.263,79),(.245,.264,65),(.186,.248,49),(.132,.219,37))):
            oval(f"Braue.{side}.{i}",(x*sign,-.366-.012*i,z),(.041,.045,.112-.007*i),
                 ("#D57B38","#E58A40","#EA9041","#DB7D30")[i],a*sign,exp=1.22)
        x=sign*.235
        m.eye(side,h(x,-.515,-.021),.139,.143,iris="#723515",parent=head,gaze=(-.022*sign,-.003))
        lid=[]
        for j in range(11):
            a=radians(-4+177*j/10)
            lid.append((x+sign*.136*cos(a),-.547,.14*sin(a)-.021))
        line("Lidbogen."+side,lid,[.002,.007,.01,.011,.011,.01,.009,.008,.006,.004,.001],
             "#24140E",kind="ink")
        for k in range(2):
            a=radians(27+12*k)
            u,v=.136*cos(a),.14*sin(a)-.021
            line(f"Wimper.{side}.{k}",[(x+sign*(u+dx),-.547,v+dz) for dx,dz in
                                      ((-.005,-.003),(.011,.005),(.027,.009),(.036,.02))],
                 [.006,.009,.005,.001],"#24140E",kind="ink")
        ring=[]
        for j in range(33):
            a=j*pi/16
            ring.append((sign*.254+.197*cos(a),-.644+.017*sign*cos(a),.006+.18*sin(a)))
        line("Fassung."+side,ring,[.0165]*len(ring),rim,kind="satin")
        line("Bügel."+side,[(sign*x,y,z) for x,y,z in
              ((.44,-.627,.026),(.47,-.617,.027),(.499,-.47,.034),(.519,-.299,.032),(.501,-.206,-.025))],
              [.023,.021,.014,.013,.009],rim,kind="satin")
    line("Brillensteg",[(-.062,-.66,.018),(-.034,-.664,.032),(0,-.667,.036),
                       (.034,-.664,.032),(.062,-.66,.018)],[.017]*5,rim,kind="satin")
    oval("Schnabelspalt",(0,-.564,-.133),(.104,.089,.025),"#A03D07",kind="satin")
    oval("Unterschnabel",(0,-.556,-.154),(.099,.102,.069),"#EF860B",
         parent=jaw,kind="satin",exp=1.17)
    oval("Oberschnabel",(0,-.572,-.104),(.11,.119,.079),gold,kind="satin",exp=1.18)
    line("Schnabellippe",[(-.113,-.582,-.114),(-.085,-.636,-.12),(-.043,-.671,-.129),
                          (0,-.684,-.155),(.043,-.671,-.129),(.085,-.636,-.12),(.113,-.582,-.114)],
         [.002,.011,.014,.012,.014,.011,.002],gold,kind="satin")
