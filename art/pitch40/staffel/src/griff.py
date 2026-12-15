"""GC-DESIGN-05. Hand contact in tablet space. 1 BU = 100 UI points.
Origin of a hand is the aluminium rim. Local +u points away from the screen.
The opposite hand is reflected at construction, without a negative scale.
All parts are modelled as 3-D lofts. Their soft key, fill and edge lights
are baked into the studio atlas, like the machined edges of the device.
"""

def griff(tab,n,side,F):
    assert side in (-1,1) and n in ('remy','coco','emmi','klasse','wilma')
    nm={'klasse':'Klasse','remy':'Remy','emmi':'Emmi','wilma':'Wilma','coco':'Coco'}[n]
    role='Geben' if side<0 else 'Nehmen'
    origin=(side*5.241,{'coco':-1.11,'remy':-1.07,'emmi':-1.19,'wilma':-.99,'klasse':-1.22}[n],0.)
    hand=group(nm+' / '+role,tab)
    hand['Doppelgriff ab Bild']=F+17
    hand['Doppelgriff bis Bild']=F+29
    # Approach laterally with an open grasp. During load transfer the carrier
    # is completely locked to its bezel, right down to subframe interpolation.
    approach=[(0,7.3,-1.7,-9),(6,3.8,-.52,-4.5),(10,1.66,-.16,2.4),
              (14,.37,.025,.75),(16,.066,.007,0),(17,0,0,0),
              (29,0,0,0),(44,0,0,0)]
    release=[(0,0,0,0),(17,0,0,0),(29,0,0,0),(30,.045,-.007,0),
             (32,.28,-.056,-.5),(36,1.52,-.32,-3.3),(40,3.88,-1.12,-6.5),(44,7.25,-2.14,-11)]
    for dt,dx,dy,angle in (approach if side>0 else release):
        if n!='klasse':
            dy=min(.38,dx*.095);dx=min(2.24,dx*.47);angle=angle*.65
        k(hand,F+dt,(origin[0]+side*dx,origin[1]+dy,0),(0,0,side*angle))

    def control(name,pivot,lift=18,fan=4,delay=0):
        # A separate hinge for each digit. All pads finish closing together.
        t=group(nm+' / '+name,hand,(pivot[0]*side,pivot[1],pivot[2]))
        e=group('Achse / '+name,t,(-side*pivot[0],-pivot[1],-pivot[2]))
        times=[(0,.84),(8,1),(12+delay,.69),(15+delay,.22),(17,0),(44,0)] if side>0 else [
            (0,0),(29,0),(31+delay,.38),(34+delay,1),(39,.78),(44,.39)]
        for dt,u in times:k(t,F+dt,rot=(0,side*u*lift,-side*u*fan))
        return e

    def unit(v):
        return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1.e-10)
    def tube(parent,title,path,color,N=24,S=3,gloss=.055,ao=.95,rib=0):
        # Control rings are (u, y, depth, width in profile, thickness,
        # ambient term). The XY cross section follows the centreline.
        a=np.array([list(ring)+([1] if len(ring)==5 else []) for ring in path],float)
        d=np.gradient(a,axis=0)
        t=(np.arange(S,dtype=float)/S)[None,:,None]
        cat=(a[:-1,None]+(a[1:,None]-a[:-1,None])*(t*t*(3-2*t))
             +d[:-1,None]*t*(1-t)**2-d[1:,None]*t*t*(1-t))
        p=np.concatenate((cat.reshape((-1,6)),a[-1:]))
        p[:,3:5]=np.maximum(.0005,p[:,3:5])
        slope=unit(np.gradient(p[:,:2],axis=0))
        vertical=np.stack((-slope[:,1],slope[:,0]),axis=-1)
        theta=np.arange(N)*2*pi/N
        ribbed=1.+rib*np.cos(theta*16)
        pts=np.broadcast_to(p[:,None,:3],(len(p),N,3)).copy()
        pts[:,:,:2]+=p[:,None,3:4]*vertical[:,None,:]*(np.cos(theta)*ribbed)[None,:,None]
        pts[:,:,2]+=p[:,None,4]*np.sin(theta)*ribbed
        normals=unit(np.cross(np.roll(pts,-1,1)-np.roll(pts,1,1),np.gradient(pts,axis=0)))
        pts[:,:,0]*=side
        normals[:,:,0]*=side
        def lit(vec):
            return np.maximum(0,(normals@unit(np.array(vec,dtype=float))))[:,:,None]
        # Broad upper softbox, cool back light, bounce from the blue studio.
        keylight=lit((-.45,.85,.85)); fill=lit((.8,.1,.7))
        front=lit((0,0,1)); rim=lit((.52,1,-.38)); bounce=lit((-.4,-1,.1))
        base=np.array(rgb(color))
        sc=.56+.415*keylight+.085*fill+.075*front+.07*rim
        spec=gloss*lit((-.24,.41,1))**14
        cold=(rim**3*.17+bounce**4*.059+(1-front)**4*.046)*np.array([.56,.75,1.])
        c=(base*sc+spec+cold)*p[:,None,5:6]*ao
        indices=np.arange(len(p)*N).reshape(len(p),N)
        this=indices[:-1];adj=np.roll(this,-1,axis=1)
        faces=np.stack((this,adj,adj+N,this+N),axis=-1).reshape((-1,4))
        if side<0:faces=faces[:,::-1]
        return mesh(nm+' / '+title,pts.reshape((-1,3)).tolist(),faces.tolist(),color,parent,
                    colors=np.clip(c.reshape((-1,3)),0.,1.))

    def oval(parent,name,center,rad,angle,col,N=20,gloss=.055,ao=.99):
        h,w,b=rad
        v=np.array([cos(radians(angle)),sin(radians(angle)),0])
        path=[]
        for a in np.linspace(-pi/2,pi/2,15):
            point=np.array(center)+v*(h*sin(a))
            path.append((*point,w*cos(a),b*cos(a),.91+.1*cos(a)))
        return tube(parent,name,path,col,N=N,S=1,gloss=gloss,ao=ao)

    # Palm joins the forearm outside the rim. The forearm swings from a wrist
    # joint, with a small delayed return at the moment of the weight change.
    arm=group(nm+' / Handgelenk',hand,(side*.91,-.38,-.1))
    sh=group('Unterarm',arm,(-side*.91,.38,.1))
    for dt,angle in ([(0,-9),(8,-5.5),(15,1),(20,-1.4),(26,-2.1),(34,1),(44,4)] if side>0 else
                     [(0,-2),(10,1.4),(17,2.1),(25,-1.6),(32,-.8),(39,-5),(44,-8)]):
        k(arm,F+dt,rot=(0,0,angle*side))

    flipper=n=='coco'
    pupil=n=='klasse'
    brown=n=='emmi'
    bird=n=='wilma'
    elephant=n=='remy'
    coat={'emmi':'#F86315','coco':'#214993','wilma':'#A75B43','remy':'#92BCFA','klasse':'#4672D9'}[n]
    palm={'emmi':'#6B392C','coco':'#183875','wilma':'#915038','remy':'#87AFED','klasse':'#E3A076'}[n]
    thickness={'klasse':.64,'emmi':.81,'wilma':.91,'coco':.88,'remy':.87}[n]
    if pupil:
        # A bare wrist narrowing before the ribbed cotton cuff.
        tube(hand,'Handwurzel',[(.23,-.16,-.13,.02,.02),(.58,-.28,-.09,.49,.35),
            (1.05,-.46,-.08,.56,.4),(1.44,-.64,-.09,.51,.36),
            (2,-.91,-.1,.56,.37),(2.42,-1.1,-.1,.1,.1)],'#E5A37C',32,4)
        tube(sh,'Strickbündchen',[(1.36,-.63,-.09,.48,.33,.79),
            (1.39,-.64,-.09,.59,.45),(1.5,-.69,-.09,.635,.48),
            (1.91,-.87,-.1,.65,.49),(2.02,-.92,-.1,.62,.48,.87),
            (2.12,-.97,-.1,.54,.39,.8)],'#294A9E',N=80,S=3,rib=.013)
        tube(sh,'Webkante',[(1.52,-.7,-.09,.635,.484),(1.55,-.713,-.09,.65,.493),
            (1.60,-.736,-.09,.65,.495),(1.62,-.745,-.09,.643,.49)],'#8EBDFF',N=80,S=2,rib=.013)
        pieces=[(1.86,.51,.76),(1.96,.68,.94),(2.13,.79,1),(2.31,.815,1),(2.53,.783,.95),(2.95,.86,1)]
    else:
        pieces=[(.45,.17,.72),(.78,thickness*.63,.78),(1.07,thickness*.88,.87),
                (1.48,thickness,.985),(2.07,thickness*1.07,1),(2.89,thickness*1.13,1)]
    pieces.extend([(4.2,thickness*1.25,1),(6.1,thickness*1.34,.92),
                   (8.5,thickness*1.4,.86),(11,thickness*1.46,.8),(15,thickness*1.6,.8),
                   (17,.05,.79)])
    if pupil:tube(sh,'Ärmel' if pupil else 'Arm',[(u,-.08-.43*u,-.122-.052*u,r,.84*r,z)
              for u,r,z in pieces],coat,36,3,gloss=.034)

    # Rear fingertips contact the back at z=-.223. They peel off the device
    # in a slightly staggered fan before the hand travels out of frame.
    if not flipper:
        for i in range(4 if pupil else 3):
            off=[.48,.085,-.29,-.61][i] if pupil else [.46,-.02,-.46][i]
            length=[1.11,1.24,1.07,.75][i] if pupil else [.69,.78,.62][i]
            r=[.196,.203,.19,.162][i] if pupil else .246
            ctrl=control('Rückgriff %d'%(i+1),(.48,off-.22,-.43),-16-i*2,(1.6-i)*4,i%2)
            tube(ctrl,'Halt %d'%(i+1),[(-length,off,-.429,.005,.005,.81),
                (-length+.063,off,-.42,r*.7,.138,.89),
                (-length+.2,off-.012,-.416,r,.189,.98),
                (-length*.52,off-.049,-.413,r*.95,.186,.99),
                (-.07,off-.117,-.433,r,.201,.82),
                (.26,off-.202,-.37,r*1.1,.195,.84),
                (.48,off-.273,-.24,r,.15,.86),(.79,off-.38,-.2,.01,.01,.81)],palm,20,3)
    else:
        back=control('Flosse hinten',(.4,-.14,-.38),-14,-3)
        oval(back,'Flossenunterseite',(.10,-.18,-.494),(.76,.55,.27),-22,palm,28)

    palmwidth=.65 if pupil else (.81 if bird else .756)
    tube(group('Handballen / Sitz',hand,(.068*side,0,0)),'Handballen',[(.03,-.12,-.092,.002,.001,.63),(.092,-.143,-.09,palmwidth*.61,.18,.80),
         (.23,-.18,-.08,palmwidth*.89,.33,.93),(.43,-.225,-.065,palmwidth,.43,.965),
         (.74,-.31,-.07,palmwidth*1.008,.48,1),(.99,-.421,-.106,palmwidth*.97,.46,1),
         (1.24,-.56,-.11,palmwidth*.81,.38,.93),(1.55,-.68,-.1,.085,.081,.92)],
         palm,36,4,gloss=.032)
    if pupil:
        thumb=control('Daumen / Opposition',(.58,-.15,.22),22,12)
        tube(thumb,'Daumen',[
           (-.791,.396,.211,.003,.001,.9),(-.733,.375,.214,.164,.143,1),
           (-.606,.33,.224,.239,.211,1),(-.439,.26,.23,.262,.225,1),
           (-.19,.137,.234,.239,.218,.975),(-.075,.072,.237,.244,.21,.97),
           (.06,-.008,.24,.271,.221,1),(.27,-.157,.214,.334,.244,.998),
           (.58,-.368,.116,.405,.302,.99),(.91,-.51,.021,.373,.31,.98),
           (1.16,-.55,-.036,.32,.222,.94),(1.41,-.6,-.086,.072,.041,.88)],
            '#ECAA81',36,4,gloss=.047)
        oval(thumb,'Nagelbett',(-.484,.284,.426),(.218,.155,.037),-26,'#D3846C',28,.062)
        oval(thumb,'Daumennagel',(-.497,.289,.436),(.203,.149,.044),-26,'#FFCEB6',28,.106)
    elif flipper:
        front=control('Flossenspitze',(.71,-.25,.25),12,7)
        tube(front,'Flosse / Vorderkante',[
            (-.81,.323,.196,.006,.003,.91),(-.797,.318,.196,.10,.054,.97),(-.743,.298,.197,.208,.119,.99),
            (-.55,.238,.224,.383,.198,1),(-.28,.135,.251,.495,.247,1),
            (.11,-.014,.271,.627,.245,1),(.52,-.196,.198,.718,.325,.996),
            (.86,-.334,.134,.775,.389,1),(1.25,-.53,.039,.77,.397,.99),
            (1.59,-.76,-.069,.58,.302,.95),(1.88,-.931,-.139,.11,.08,.91)],
            '#21448C',44,5,gloss=.051)
    else:
        # Remy's three ivory nails, Emmi's marker paw and Wilma's overlapping
        # primary feathers have separate pivots. Keys are not baked transforms.
        for i in range(3):
            fit=([.66,.745,.594] if elephant else [.67,.769,.58] if brown else [.65,.79,.59])[i]
            y=[.458,-.007,-.455][i]
            r=.273 if elephant else (.244 if brown else .28)
            pt=control(('Feder ' if bird else 'Pfote ')+str(i+1),(.64,y-.229,.183),
                       15+i*2,(1.3-i)*5.5,i%2)
            z=.262
            col=('#A9CBFF' if elephant else '#724234' if brown else ['#C77B59','#B66B4A','#AF6446'][i])
            tube(pt,'Spitze %d'%(i+1),[
             (-fit,y,z,.004,.004,.86),(-fit+.053,y-.012,z,.57*r,.146,.96),
             (-fit+.17,y-.04,z,.918*r,.225,1),(-fit+.35,y-.077,z,r,.258,1),
             (-.094,y-.139,z+.008,r*.984,.246,.995),(.19,y-.226,.246,r*1.029,.251,.969),
             (.454,y-.31,.175,r*1.089,.26,.917),(.71,y-.4,.075,.15,.128,.85),
             (.79,y-.42,-.038,.003,.003,.8)],col,26,3,gloss=.056)
            if elephant:
                oval(pt,'Nagelsaum %d'%(i+1),(-fit+.3,y-.066,.48),(.225,.179,.061),-11,'#7494C3')
                oval(pt,'Elfenbein %d'%(i+1),(-fit+.296,y-.061,.495),(.209,.162,.076),-11,'#FFF1C8',24,.085)
        if bird:
            for j in range(2):
                for i in range(4):
                    x=.74+j*.465+.032*i
                    y=-.114-x*.427+.653-i*(.443+.025*j)
                    shade=['#B56245','#BE6F50','#CB7853','#BB6F51','#A95C46'][j]
                    z=[.419,.367,.61,.651,.68][j]-(.116 if i in (0,3) else 0)
                    oval(sh,'Deckfeder %02d'%(j*4+i+1),(x,y,z),
                         (.401,.244,.145),-9-i*6,shade,20,.034,1.02-.037*i)
    return hand
