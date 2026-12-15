"""Small garden for the GradeCrew set. Model coordinates: x right, y up, z to lens.
All props are lofted, individually coloured meshes, no sprites or alpha cards.
Call the five public constructors, then the stage's paint() once at the end.
"""
import numpy as _ng
import math as _mg

def _gvec(x):
    return _ng.asarray(x,dtype=float)

def _gunit(v):
    v=_gvec(v)
    return v/_ng.maximum(_ng.linalg.norm(v,axis=-1,keepdims=True),1.e-12)

def _gdye(s):
    if isinstance(s,str):return _gvec(list(bytes.fromhex(s.lstrip('#'))))/255.
    return _gvec(s)

def _gframe(normal,up=(0,1,0)):
    z=_gunit(normal)
    x=_gunit(_ng.cross(up,z))
    return _ng.stack([x,_ng.cross(z,x),z])

class _Garden:
    """Collect related meshes in a few editable groups, keep wing origins separate."""
    def __init__(self,parent,name):
        self.name=name
        self.root=group(name,parent)
        self.items={}
        self.part('Körper')
    def part(self,name,par=None):
        self.key=name
        self.items.setdefault(name,[par if par is not None else self.root,[],[],[],0])
    def flush(self,normalize=True):
        if normalize:
            v=_ng.concatenate([v for p,vs,fs,cs,n in self.items.values() for v in vs])
            down=v[:,1].min();scale=1/(v[:,1].max()-down)
        for key,(p,vs,fs,cs,n) in self.items.items():
            if not vs:continue
            v=_ng.concatenate(vs)
            if normalize:
                v[:,1]-=down;v*=scale
            mesh(self.name+' · '+key,v.tolist(),_ng.concatenate(fs).tolist(),'#fff3c2',
                 p,colors=_ng.concatenate(cs))
        return self.root
    def grid(self,v,dye,wrap=True,normal=None,gloss=.055,ao=1,mask=None,twoside=False):
        N=_ng
        v=_gvec(v)
        m,n,_=v.shape
        idx=N.arange(m*n).reshape(m,n)[:-1]
        r=N.roll(idx,-1,1)
        f=N.stack((idx,r,r+n,idx+n),-1)
        if not wrap:f=f[:,:-1,:]
        if mask is not None:f=f[mask]
        f=f.reshape((-1,4))
        if normal is None:
            horiz=N.roll(v,-1,1)-N.roll(v,1,1) if wrap else N.gradient(v,axis=1)
            normal=N.cross(horiz,N.gradient(v,axis=0))
        normal=_gunit(normal)
        if twoside:normal=N.where(normal[:,:,2:]<0,-normal,normal)
        def light(vec):return N.clip(normal@_gunit(vec),0,1)[...,None]
        key=light((-.46,.84,.83))
        fill=light((.89,-.12,.62))
        edge=light((.47,1.,-.38))
        cool=light((-.22,-1,.19))
        sky=N.array([.78,.84,1.])
        base=_gdye(dye)
        lum=.54+.48*key+.105*fill+.066*light((0,0,1))
        spec=gloss*light((-.30,.41,1))**22
        c=(lum*base+spec+.091*edge**3*N.array([1.,.89,.59])+.057*cool**3*sky)*ao
        row=self.items[self.key]
        row[1].append(v.reshape((-1,3)))
        row[2].append(f+row[4])
        row[3].append(N.clip(c,0.,1.).reshape((-1,3)))
        row[4]+=m*n
    def egg(self,at,r,dye,count=16,rings=None,B=None,gloss=.055,ao=1):
        N=_ng
        a=N.arange(count)*2*N.pi/count
        phi=N.linspace(-1.57075,1.57075,(rings or max(4,count//2))+1)[:,None]
        q=N.stack(N.broadcast_arrays(N.sin(a)*N.cos(phi),N.sin(phi),N.cos(a)*N.cos(phi)),axis=-1)
        v=q*r
        norm=q/r
        if B is not None:
            v=v@B;norm=norm@B
        self.grid(v+at,dye,normal=norm,gloss=gloss,ao=ao)
    def tube(self,pts,r,dye,N=8,steps=2,gloss=.052):
        A=_ng
        a=_gvec(pts)
        rr=A.broadcast_to(_gvec(r),(len(a),))
        a=A.column_stack((a,rr))
        d=A.gradient(a,axis=0)
        t=(A.arange(steps,dtype=float)/steps)[None,:,None]
        s=(a[:-1,None]+(a[1:,None]-a[:-1,None])*(t*t*(3-2*t))
           +d[:-1,None]*t*(1-t)**2-d[1:,None]*t*t*(1-t))
        p=A.concatenate((s.reshape((-1,4)),a[-1:]))
        w=p[:,:3]
        tangent=_gunit(A.gradient(w,axis=0))
        b=A.eye(3)[A.argmin(A.max(A.abs(tangent),axis=0))]
        right=_gunit(A.cross(tangent,b));up=A.cross(right,tangent)
        h=A.arange(N)*2*A.pi/N
        section=right[:,None,:]*A.sin(h)[None,:,None]+up[:,None,:]*A.cos(h)[None,:,None]
        self.grid(w[:,None,:]+section*A.maximum(.00001,p[:,None,3:]),dye,gloss=gloss)
    def spin(self,profile,n=36,origin=(0,0,0),B=None,gloss=.055,flute=0):
        N=_ng
        a=N.arange(n)*2*N.pi/n
        y,r=_gvec([t[:2] for t in profile]).T
        col=N.asarray([_gdye(t[2]) for t in profile])[:,None,:]
        rad=r[:,None]*(1+flute*N.cos(18*a))
        v=N.stack(N.broadcast_arrays(rad*N.sin(a),y[:,None],rad*N.cos(a)),axis=-1)
        if B is not None:v=v@B
        self.grid(v+origin,col,gloss=gloss)

def biene(parent,start_frame,end_frame):
    """Hovering 3/4 portrait flying to the right, one unit from sting to cheek.
    The two wing groups are independent. Body movement belongs to the director.
    """
    N=_ng;G=_Garden(parent,'Honigbiene')
    cocoa='#462338';gold='#FFB627';choc='#512936'
    G.part('Hinterleib')
    # Contiguous stripes on a single plump, tapering silhouette.
    ang=N.arange(32)*2*N.pi/32
    u=N.unique(N.r_[N.linspace(-1.5707,1.5707,25),[-.93,-.90,-.59,-.56,-.18,-.15,.18,.21,.56,.59,.9,.93]])[:,None]
    t=N.sin(u)
    r=.214*N.cos(u)*(1+.12*t)
    xx=-.161+.307*t
    v=N.stack(N.broadcast_arrays(xx,-.008+.061*t+r*N.sin(ang),-.055+.053*t+r*N.cos(ang)),axis=-1)
    badge=((u>-.92)&(u<-.57))|((u>-.17)&(u<.2))|((u>.575)&(u<.92))
    c=N.where(badge[...,None],_gdye('#492636'),_gdye('#FFB42B'))
    # The section rotates about +x, so flip the order for outward normals.
    G.grid(v[:,::-1],c,gloss=.084,ao=(.95-.16*N.maximum(t,0))[...,None])
    G.tube([(-.4998696,-.096,-.099),(-.467,-.069,-.11),(-.435,-.059,-.11)],[.0002,.028,.03],choc,12,2)
    G.egg((.05,.003,.027),(.194,.2,.205),'#3A2030',22)
    G.part('Füßchen')
    for i,(x,y,z,lean) in enumerate([(-.223,-.153,.016,-.088),(-.077,-.151,.051,-.053),(.11,-.14,.093,.086),
                                    (-.157,-.13,-.102,-.061),(.031,-.145,-.143,-.012),(.222,-.145,-.081,.081)]):
        p=(x+lean,y-.157+.012*(i%3)+.024*(i//3),z+.025)
        G.tube([(x,y,z),(x+lean*.19,y-.068,z+.015),p],[.018,.015,.017],choc,9,3)
        G.egg(p,(.042,.031,.034),cocoa,12)
    G.part('Fühler')
    for side in (-1,1):
        a=(.242+side*.095,.186,.073)
        b=(.231+side*.116,.292,.066)
        c=(.193+side*.145,.377,.071)
        d=(.142+side*.168,.381+.021*side,.091)
        G.tube([a,b,c,d],[.015,.012,.011,.013],choc,10,4)
        G.egg(d,(.034,.037,.034),cocoa,14,gloss=.132)
    G.part('Köpfchen')
    C=N.array([.22,.051,.089]);R=.28
    B=_gframe((.361,.019,.933))
    def face(x,y,z=0):return C+_gvec([x,y,_mg.sqrt(max(0,R**2-x*x-y*y))+z])@B
    G.egg(C,R,gold,48,26,gloss=.065)
    # Tiny asymmetric eye glints, cocoa irises and raised eyebrows.
    for sign in (-1,1):
        G.part('Auge '+('vorn' if sign<0 else 'hinten'))
        x=sign*.111;y=.024
        point=face(x,y,-.021)
        E=_gframe(point-C)
        for d,r,col,gl in [
            ((0,.004,.001),(.081,.098,.035),'#623036',.054),
            ((0,-.002,.007),(.080,.095,.045),'#FFF6E7',.055),
            ((.003,-.007,.032),(.061,.075,.031),'#86402A',.16),
            ((.008,-.003,.042),(.052,.063,.029),'#211221',.099)]:
            G.egg(point+_gvec(d)@E,r,col,20,11,B=E,gloss=gl)
        for dx,dy,z,rad in [(-.012,.025,.069,.0165),(.03,.001,.068,.0074)]:
            G.egg(point+_gvec([dx,dy,z])@E,rad,'#FFFFFF',10,ao=1.38)
        G.tube([face(x+t*.042,.145+.014*(1-t*t)-.003*t*sign,.005)
                for t in (-1,-.5,0,.5,1)],[.001,.008,.01,.008,.001],choc,9,2)
        cheek=face(sign*.165,-.086,-.005)
        G.egg(cheek,(.048,.025,.011),'#FF7F58',18,8,B=_gframe(cheek-C),gloss=.012)
    G.part('Lächeln')
    G.tube([face(x*.075,-.109+.033*x*x,.005) for x in N.linspace(-1,1,11)],
           [.002,.006,.007,.007,.007,.007,.007,.007,.007,.006,.002],choc,9,1)
    for sign in (-1,1):G.egg(face(sign*.073,-.077,.003),.0085,choc,9)
    G.egg(face(.005,-.05,-.001),(.022,.014,.013),'#FF9129',14,B=B)
    # Each wing includes a cambered vein and pearl-blue rim. The near wing
    # rotates opposite the rear wing around their own thoracic attachment.
    for near in (False,True):
        wingname='Flügel nah' if near else 'Flügel fern'
        hinge=group(wingname,G.root,(-.045,.14,.088 if near else -.114))
        G.part(wingname,hinge)
        T=.5+.5*N.sin(N.linspace(-1.57,1.57,27))[:,None]
        A=N.arange(22)*2*N.pi/22
        L=.403 if near else .403
        w=.115*N.sqrt(N.sin(T*N.pi))*(.63+.59*T)
        alpha=(-.57 if near else -.18)
        def pos(t,w,z):
            return N.stack(N.broadcast_arrays(alpha*t+w,.93*t-w*alpha,z+.052*N.sin(t*N.pi/L)),axis=-1)
        points=pos(T*L,w*N.cos(A),.018*N.sin(A)*w/.10)
        gradient=.45+.45*N.sin(A)[None,:]-.22*(1-T)
        col=_gdye('#7ABCD0')+(gradient[...,None])*_gvec([.48,.23,.19])
        G.grid(points[:,::-1],col[:,::-1],gloss=.084)
        G.tube([pos(t*L,-.014*t,.019*N.sin(t*N.pi)**.5) for t in N.linspace(.02,.91,9)],
               N.linspace(.006,.001,9),'#A2D8E9',6,1)
        for j in (1,2):
            G.tube([pos(t*L,.077*(t-.28*j)*2.1,.017*N.sin(t*N.pi)**.5)
                    for t in N.linspace(.28*j,.28*j+.242,4)],[.004,.003,.002,.001],'#ADDDEA',6,1)
        for frame in range(start_frame,end_frame+1):
            t=(frame-start_frame)*2*N.pi/7+.36*near
            k(hinge,frame,rot=((1 if near else -1)*(25+28*_mg.sin(t)),5*_mg.cos(t),
                                 (21 if near else 2)+7*_mg.sin(t-.82)))
    # The origin sits in the middle of the seven-pose flight envelope.
    # Only the root-level coordinates shift. The hinge angles remain local.
    offset=_gvec((0.,.089105,.007655))
    for child,verts,_,_,_ in G.items.values():
        if child is G.root:
            for v in verts:v-=offset
        else:child.location=tuple(_gvec(child.location)-offset)
    return G.flush(False)

def _gblade(G,base,tip,width,tint,bulge=.036,kind='sage',tilt=.12):
    """Folded leaf, petiole to tip. Split leaves have incisions in the
    silhouette and open inner windows. Each half has its own camber."""
    N=_ng
    a,b=_gvec(base),_gvec(tip)
    v=b-a
    l=N.linalg.norm(v)
    e=_gunit(v)
    x=_gunit(N.cross(e,(0.,0.,1.)))
    front=_gunit(N.cross(x,e))
    lateral=x*_mg.cos(tilt)+front*_mg.sin(tilt)
    normal=front*_mg.cos(tilt)-x*_mg.sin(tilt)
    split=kind=='split'
    broad=kind in ['split','heart']
    steps=76 if split else (26 if kind in ('heart','berry') else 12)
    across=9 if split else 4
    def locate(t,u):
        # The two basal lobes roll behind the petiole.
        shape=(N.maximum(.00002,N.sin(t*N.pi))**(.53 if broad else .73))
        shape*=((1.37-.92*t) if broad else (.72+.56*t))
        if split:
            for j,h in enumerate([.219,.425,.605,.765]):
                slot=h+.019*N.sign(u)*(-1)**j+.008*N.cos(j*11+tilt*7)
                notch=(.69-.07*j)*N.exp(-((t-slot)/(.028-.002*j))**2)
                shape*=1.-notch
            shape*=.98+.03*N.sin(t*9*N.pi+2*tilt)*N.sign(u)
        elif kind in ('heart','berry'):
            shape*=1.+(.071 if kind=='berry' else .04)*N.cos(24*N.pi*t)
        pocket=-.247*l*(N.exp(-((t-.155)/.16)**2))*N.abs(u)**1.5 if broad else 0
        rx=u*width*shape
        if split:
            pocket+=l*(.186*t+.032)*N.abs(u)**1.44*shape
            rx+=l*.024*N.sin(1.7*N.pi*t)
            rx*=(1-.063*t)*(1-.59*N.clip((t-.805)/.195,0,1)**1.55)
        ry=t*l+pocket
        rz=bulge*(N.sin(t*N.pi)-.4*t)+width*shape*(.15*N.abs(u)-.32*u*u)
        rz=rz+.019*l*N.sin(4*N.pi*t+u)*u*u
        if split:rz+=.032*l*N.sin(8*N.pi*t-4*tilt)*u+width*.29*t**3
        return a+rx[...,None]*lateral+ry[...,None]*e+rz[...,None]*normal
    col=_gdye(tint)
    for sgn in (-1,1):
        T,U=N.meshgrid(N.linspace(.00001,.99999,steps+1),N.linspace(0,sgn,across+1),indexing='ij')
        p=locate(T,U)
        mask=N.ones((steps,across),dtype=bool)
        if split:
            for y in [21,36,49]:
                j=y+sgn
                mask[j:j+4,2:4]=False
                for di,half in [(0,.031),(1,.092),(2,.112),(3,.091),(4,.031)]:
                    mid=.322+(di-2)*.041
                    p[j+di,2:5]=locate(T[j+di,2:5],sgn*_gvec([mid-half,mid,mid+half]))
        c=col*(.82+.18*T+.052*sgn+.108*N.abs(U))[...,None]
        c=c+(.047*N.cos(5*N.pi*T-2*U)**8)[...,None]*N.array([.76,1.,.51])
        if sgn<0:p=p[:,::-1];c=c[:,::-1];mask=mask[:,::-1]
        G.grid(p,c,wrap=False,mask=mask,twoside=True,gloss=.055)
    light=col*.73+_gdye('#F4EE98')*.4
    pts=locate(N.linspace(0,.962,12),N.zeros(12))+normal*width*.018
    G.tube(pts,N.linspace(width*.036,width*.004,12),light,6,1)
    if kind in ('heart','split','berry'):
        for sgn in (-1,1):
            for j,h in enumerate(([.05,.17,.326,.533,.682] if split else [.12,.324,.53])):
                u=N.linspace(0,.79,5)
                t=h+u*(.155 if split else .243)+.016*sgn
                p=locate(t,u*sgn)+normal*.009*width
                G.tube(p,N.linspace(width*.014,width*.002,5),light*.91,5,1)

def _gpetal(G,at,frame,angle,root,extent,width,bend,hue,tip,ribs=10):
    """A central crease and rolled edges, modelled in petal coordinates."""
    N=_ng
    t,u=N.meshgrid(.5+.5*N.sin(N.linspace(-1.567,1.567,ribs+1)),N.linspace(-1,1,7),indexing='ij')
    rad=root+t*extent
    amp=N.sin(t*N.pi)**.64
    w=u*width*amp*(.76+.49*t)
    a=angle+.061*(t-.5)
    z=bend*t+.023*amp+.14*width*amp*(2*u*u-.66*N.cos(2*N.pi*u))
    v=N.stack((rad*N.cos(a)-w*N.sin(a),rad*N.sin(a)+w*N.cos(a),z),axis=-1)@frame+at
    col=_gdye(hue)+t[...,None]*(_gdye(tip)-_gdye(hue))
    G.grid(v,col,wrap=False,ao=(.76+.24*N.minimum(t*3,1))[...,None],twoside=True)

def sonne(parent):
    """Double ray floret ring and Fibonacci spiral of disk florets."""
    N=_ng;G=_Garden(parent,'Sonnenblume')
    G.part('Stängel')
    stem=[(0,0,0),(.01,.118,-.01),(-.019,.25,-.006),(-.046,.434,.008),
          (-.035,.565,.016),(.011,.691,.029),(.041,.734,.068)]
    G.tube(stem,[.019,.019,.018,.017,.016,.018,.026],'#628A49',14,4)
    for i,(basis,a,b,w,shade,tilt) in enumerate([
        (stem[1],(-.063,.166,.018),(-.27,.218,.088),.071,'#528248',.3),
        (stem[2],(.073,.348,.03),(.291,.306,.109),.102,'#6DA342',-.16),
        (stem[3],(-.137,.515,.014),(-.329,.46,.101),.083,'#77A950',.18),
        (stem[3],(-.001,.478,-.011),(.161,.513,-.037),.07,'#47764A',.28)]):
        G.part('Herzblatt %d'%(i+1))
        G.tube([basis,_gvec(basis)*.42+_gvec(a)*.58+[0,-.013,0],a],[.009,.007,.004],shade,7,3)
        _gblade(G,a,b,w,shade,.035,'heart',tilt)
    C=_gvec((.041,.734,.083))
    B=_gframe((.182,.082,1.))
    G.part('Korb')
    G.egg(C-.027*B[2],(.118,.118,.049),'#68914C',20,10,B)
    for ring,m,p,h,t in [(0,18,.151,'#F78B09','#FFCA27'),(1,17,.158,'#FC9E0B','#FFE454')]:
        G.part('Zungenblüten '+('vorn' if ring else 'hinten'))
        for i in range(m):
            a=2*N.pi*(i+ring*.5)/m+.022*N.sin(17*i)
            _gpetal(G,C+(.015*ring-.016)*B[2],B,a,.088,p+.009*N.cos(i*3.71),
                    .037+.004*N.cos(i*6.37),-.015+.02*N.sin(i*1.41),h,t,13)
    G.part('Röhrenblüten')
    G.egg(C+.017*B[2],(.118,.118,.063),'#6C341E',30,14,B)
    for i in range(149):
        r=.114*N.sqrt(i/149.)
        q=2.399963*i
        pt=C+_gvec((r*N.cos(q),r*N.sin(q),.016+.063*N.sqrt(1-(r/.118)**2)))@B
        tint=_gdye('#8E4A1A')+_gvec([.38,.354,.112])*(r/.114)**3.6
        tint*=.936+.13*N.sin(5.35*i)
        G.egg(pt,(.00785,.00785,.0084),tint,7,4,B,gloss=.07)
    return G.flush()

def beere(parent):
    """Fragaria. Strawberry skin and indentations share one parametric surface.
    Each raised achene sits inside its own dimple and follows the local tangent.
    """
    N=_ng;G=_Garden(parent,'Gartenerdbeere')
    G.part('Triebe')
    stem=[(0,0,0),(-.012,.192,-.02),(-.046,.381,-.045),(-.064,.567,-.047),
          (-.059,.738,-.04),(-.018,.835,.016),(.064,.805,.104),(.11,.73,.202)]
    G.tube(stem,[.021,.02,.018,.016,.013,.012,.011,.009],'#679243',12,4)
    for j,(basis,hub,ends,light) in enumerate([
        (stem[1],(-.173,.349,.052),[(-.398,.366,.138),(-.255,.546,.111),(-.097,.504,.124)],'#6C9E49'),
        (stem[3],(-.151,.714,.039),[(-.362,.766,.136),(-.227,.984,.019),(-.04,.927,.019)],'#58934E'),
        (stem[3],(.147,.773,-.039),[(.165,.969,-.052),(.347,.856,-.015),(.39,.718,-.001)],'#75AC42')]):
        G.part('Dreiblatt %d'%(j+1))
        G.tube([basis,.48*_gvec(basis)+.52*_gvec(hub)+(.003,.012,.007),hub],[.012,.01,.006],light,8,4)
        for i,tip in enumerate(ends):
            _gblade(G,hub,tip,.085 if i==1 else .072,_gdye(light)*(.90+.06*i),.051,'berry',-.21+.18*i)
    G.part('Blüte')
    ctr=_gvec((-.204,.613,.18));B=_gframe((-.116,.28,.958))
    G.tube([stem[2],(-.127,.534,.03),(-.17,.588,.088),ctr],[.012,.01,.009,.007],'#567834',8,3)
    G.egg(ctr,(.049,.049,.023),'#708D4B',14,8,B)
    for i in range(5):
        a=2*N.pi*i/5+.33
        _gpetal(G,ctr+.018*B[2],B,a,.012,.081,.041,.013,'#FFF1C2','#FFFFFD')
    G.egg(ctr+.035*B[2],(.028,.028,.021),'#FFB915',16,8,B)
    for j in range(12):
        t=2*N.pi*j/12.
        G.egg(ctr+_gvec([.024*N.cos(t),.024*N.sin(t),.047])@B,.0055,'#FFDC25',6,4)
    G.part('Frucht')
    O=_gvec((.15,.502,.216))
    def surface(t,a):
        r=.169*N.sqrt(N.maximum(0,1-t*t))*(1+.397*t)
        p=N.stack(N.broadcast_arrays(-.04*t+r*N.sin(a),.229*t,r*N.cos(a)),axis=-1)
        return p+O
    T=N.sin(N.linspace(-1.57075,1.57075,49))[:,None]
    A=N.arange(80)[None,:]*N.pi/40.
    flatten=N.zeros((len(T),A.shape[1]))
    for j,(t,m) in enumerate([(-.84,5),(-.65,7),(-.41,9),(-.142,12),(.123,13),(.377,14),(.601,12),(.796,10)]):
        for i in range(m):
            a=2*N.pi*(i+.433*(j%2))/m
            h=t+.011*N.sin(i*3.25+j)
            surface_point=surface(h,a)
            e=surface(h+.001,a)-surface(h-.001,a)
            d=surface(h,a+.001)-surface(h,a-.001)
            n=_gunit(N.cross(d,e))
            f=_gframe(n,e)
            z=.0002 if abs(h)<.65 else -.0004
            G.egg(surface_point+z*n,(.0069,.0112,.0042),'#FFD672',8,4,f,gloss=.173,ao=.94)
            rx=.169*N.sqrt(1-h*h)*(1+.397*h)
            angle=N.abs((A-a+N.pi)%(2*N.pi)-N.pi)
            depression=N.exp(-.5*((angle*rx/.012)**2+((T-h)*.229/.0165)**2))
            flatten+=depression
    xyz=surface(T,A)
    outward=_gunit(N.cross(N.roll(xyz,-1,1)-N.roll(xyz,1,1),N.gradient(xyz,axis=0)))
    skin=xyz-.0068*flatten[...,None]*outward
    c=_gdye('#F11D22')+_gvec([.056,.109,.011])*N.maximum(T[...,None],0)
    G.grid(skin,c,ao=(1-.215*flatten-.184*N.maximum(T-.65,0))[...,None],gloss=.208)
    G.part('Kelch')
    crown=O+(-.04,.228,0)
    G.egg(crown,(.061,.026,.057),'#749139',15)
    for i in range(9):
        a=2*N.pi*i/9
        T,U=N.meshgrid(N.linspace(.00001,.99999,15),N.linspace(-1.,1.,7),indexing='ij')
        R=T*(.185+.014*N.sin(i*12.1))
        W=U*.035*N.sin(N.pi*T)**.77
        H=.019*N.sin(T*N.pi)-.091*T*T-.009*U**2+.005*N.sin(11*i)
        curl=a+.125*T**2
        blade=crown+N.stack((.012*T+R*N.cos(curl)-W*N.sin(curl),H,R*N.sin(curl)+W*N.cos(curl)),axis=-1)
        G.grid(blade,_gdye('#78AA37')*(.85+.24*T-.15*U**2)[...,None],wrap=False,twoside=True)
        G.tube(blade[1:-1,3]+(0,.001,0),N.linspace(.0028,.0006,13),'#8AB645',5,1)
    return G.flush()

def monstera(parent):
    """Glazed saucer, wheel-thrown terracotta, soil, seven perforated leaves."""
    N=_ng;G=_Garden(parent,'Fensterblatt')
    G.part('Untersetzer')
    G.spin([(0,.001,'#7B372C'),(0,.162,'#883B2A'),(.006,.176,'#BD6241'),
        (.031,.182,'#DB8153'),(.039,.18,'#EE9D70'),(.041,.177,'#F9B587'),
        (.041,.165,'#D38250'),(.033,.162,'#A64C30'),(.025,.16,'#873326'),(.024,.001,'#632E25')],44)
    G.part('Terrakotta')
    G.spin([(.022,.126,'#6B2F21'),(.045,.136,'#A74F33'),(.055,.14,'#B95A38'),
            (.148,.158,'#D56D46'),(.179,.164,'#DF8057'),(.19,.166,'#EE9460'),
            (.193,.1665,'#FFE6C5'),(.202,.168,'#FFEDC7'),(.203,.1683,'#DE7A4F'),
            (.221,.171,'#B75133'),(.224,.172,'#8E3B28'),(.226,.184,'#B96344'),
            (.231,.187,'#DA7751'),(.264,.19,'#E28152'),(.272,.19,'#E99668'),
            (.277,.188,'#F2A57C'),(.278,.184,'#FAC19A'),(.278,.17,'#E78A5C'),
            (.275,.167,'#B15333'),(.248,.161,'#6E3023'),(.14,.134,'#763729')],52)
    G.part('Erde')
    G.egg((0,.252,0),(.163,.016,.163),'#523529',26,8)
    # Back to front. Blades have different facets, colours, petiole sag and roll.
    leaves=[
      ((-.021,.251,-.062),(-.132,.637,-.051),(-.255,.872,-.041),.13,'#619565',-.22),
      ((.024,.251,-.044),(.022,.698,-.057),(.107,.996,-.043),.152,'#559363',.18),
      ((.048,.251,-.038),(.165,.607,-.051),(.405,.792,-.012),.143,'#78A957',-.24),
      ((-.04,.25,-.012),(-.136,.529,.018),(-.438,.448,.097),.156,'#417E57',.19),
      ((.046,.25,.012),(.136,.485,.057),(.397,.348,.144),.149,'#347252',-.28),
      ((-.01,.25,.06),(-.034,.594,.157),(-.133,.305,.262),.161,'#629956',.021),
      ((.049,.25,.045),(.032,.617,.115),(.236,.693,.205),.118,'#80A858',.37)]
    for j,(p,hinge,tip,w,dye,bend) in enumerate(leaves):
        G.part('Blatt %d'%(j+1))
        a=_gvec(p);b=_gvec(hinge)
        G.tube([a,a*.67+b*.33+[.005,.015,-.018],a*.265+b*.735+[-.12*b[0],.014,-.023],b],
               [.011,.009,.007,.006],'#608250',8,4)
        G.egg(hinge,(.016,.014,.013),'#82A75B',10,5)
        _gblade(G,b,tip,w,dye,w*.28,'split',bend)
    return G.flush()

def becher(parent):
    """Ivory fluted stoneware, solid beech foot, six coloured drawing pencils
    and a lacquered school pencil with a ridged ferrule and coral eraser."""
    G=_Garden(parent,'Stiftebecher')
    G.part('Buchenholz')
    G.spin([(0,.001,'#7A422A'),(0,.201,'#9F5730'),(.004,.213,'#BF8350'),
            (.015,.218,'#DFA062'),(.047,.218,'#ECC08A'),(.053,.216,'#D79456'),
            (.06,.212,'#A55E31'),(.063,.194,'#86452C')],44)
    G.part('Steinzeug')
    G.spin([(.048,.194,'#BA976C'),(.052,.213,'#D8BA8D'),(.061,.218,'#FFF1D8'),
            (.068,.22,'#FFF3E1'),(.081,.221,'#FFF6D8'),(.464,.221,'#FFF9E5'),
            (.484,.22,'#F9EFDA')],90,flute=.009)
    G.spin([(.463,.221,'#D0B799'),(.465,.225,'#567F76'),(.497,.224,'#608F82'),
            (.504,.222,'#9DC1A5'),(.509,.219,'#FFF7E6'),(.511,.212,'#FFF7E1'),
            (.511,.201,'#F5E9CE'),(.508,.195,'#C6B597'),(.501,.193,'#AB926F'),
            (.455,.193,'#8C6F51'),(.226,.193,'#50331E'),(.222,.001,'#392820')],48)
    crayons=[(-.139,-.04,-.30,-.095,.852,'#F96346'),(-.063,-.092,-.109,-.172,.997,'#396C91'),
             (.048,-.106,.102,-.18,.86,'#F7AA1D'),(.139,-.04,.302,-.138,.934,'#507754'),
             (-.123,.067,-.209,.151,.748,'#819C50'),(.117,.079,.218,.14,.763,'#CD4333'),
             (-.012,.077,.016,.105,.925,'#F8BD38')]
    for j,(u,v,x,z,h,col) in enumerate(crayons):
        G.part('Stift %d'%(j+1))
        foot=_gvec([u,.5,v])
        top=_gvec([x,h,z])
        direction=_gunit(top-foot);axis=_gunit(_ng.cross(direction,(0,0,1.)))
        B=_ng.stack([axis,direction,_ng.cross(axis,direction)])
        r=.034
        hue=_gdye(col)
        profile=[((.227-h)/direction[1],r,hue*.38),((.50-h)/direction[1],r,hue*.85),((.535-h)/direction[1],r,hue*.976),(-.157,r,hue)]
        if j==6:
            profile+=[(-.124,r,col),(-.122,r,'#E99D37'),(-.121,r,'#FFE9A7'),(-.117,r,'#FFE9A7'),
                      (-.116,r,col),(-.102,r,col)]
            G.spin(profile,6,top,B)
            G.spin([(-.105,.035,'#85451F'),(-.103,.037,'#FBDB93'),(-.098,.037,'#FFF3A9'),
                    (-.096,.036,'#A07136'),(-.093,.037,'#FFDB87'),(-.089,.037,'#E8B669'),
                    (-.072,.037,'#FFD584'),(-.071,.035,'#996031'),(-.068,.037,'#FFDB84'),
                    (-.057,.037,'#B17537'),(-.056,.035,'#744830'),
                    (-.056,.034,'#C25743'),(-.048,.034,'#E77259'),(-.012,.034,'#EF8068'),
                    (-.003,.03,'#FF9F88'),(0,.024,'#FFA38D'),(0,.0001,'#FD9882')],20,top,B,.119)
        else:
            profile+=[(-.141,r,col),(-.139,r,'#FFDB88'),(-.135,r,'#FFDC9D'),(-.134,r,col),
                    (-.117,r,col),(-.112,r,hue*.95),(-.11,r,'#DB9B54'),
                    (-.096,.03,'#F1C885'),(-.076,.024,'#F3CC97'),(-.044,.015,'#FFE1A8')]
            G.spin(profile,6,top,B)
            G.spin([(-.047,.0151,'#C68A59'),(-.043,.0147,'#FFE4B5'),(-.041,.0142,hue*.75),
                    (-.033,.012,hue),(-.006,.0035,hue*.9),(0,.00012,hue*.75)],12,top,B)
    return G.flush()
