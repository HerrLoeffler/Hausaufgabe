"""Portable parametric headphone model for the GradeCrew product film.
+Y is up. +Z points towards the lens. Parent yaw of -20 to -33 degrees
and pitch of 8 to 15 degrees reveals the right cup and headphone lining.
"""
def build_phones(parent, mesh):
    from math import pi, cos, sin, sqrt, exp, copysign
    tau = 2*pi
    bodies = []
    def add(a,b): return tuple(x+y for x,y in zip(a,b))
    def mul(a,k): return tuple(x*k for x in a)
    def norm(a): return mul(a,1/max(1e-10,sqrt(sum(x*x for x in a))))
    def sg(a,k): return copysign(abs(a)**k,a)
    def rgb(h): return tuple(int(h[i:i+2],16)/255 for i in (0,2,4))
    # Broad soft boxes, dark horizon, narrow silver strip and a cool bounce.
    def lit(p,n,mat,ao=1):
        col,metal = mat
        x,y,z = norm(n)
        l = max(0, -.54*x+.78*y+.45*z)
        r = max(0, .84*x+.38*y+.41*z)
        a = .262 + .61*l + .23*r + .13*max(0,z) + .08*max(0,-y)
        if metal>.65:
            k = .717*y - .19*x + .18*z + .2*p[1] + .1*p[2]
            a = .46 + .25*l + .08*r + .11*cos(8*k)-.21*exp(-((k+.22)*8)**2)
            a += .24*exp(-((k-.17)*5)**2)+.32*exp(-((k+.66)*10)**2)
        key = max(0,-.496*x+.61*y+.615*z)**14
        rim = max(0,.881*x+.33*y+.34*z)**24
        edge = max(0,-.897*x-.04*y+.439*z)**22
        silver = exp(-((.78*y-.38*x+.15*z+.15*p[1]-.52)*14)**2)
        blue = max(0,-.12*x-.94*y+.312*z)**7
        spec = metal*(.58*key+.6*rim+.34*edge+.37*silver)
        return tuple(max(0,min(1,ao*(a*c+spec+metal*blue*b))) for c,b in zip(col,(.076,.105,.28)))
    steel=(rgb('d9e6ff'),.86)
    tin=(rgb('eff3ff'),1.)
    black=(rgb('171d36'),.12)
    foam=(rgb('2e3556'),.2)
    navy=(rgb('141b45'),.38)
    violet=(rgb('8549f9'),.62)
    blue=(rgb('315ff2'),.54)
    seam=(rgb('527efc'),.58)
    def grid(name, rows, flip=False):
        count=len(rows[0])
        verts=[]; colors=[]; faces=[]
        for i,row in enumerate(rows):
            for j,(p,n,mat,ao) in enumerate(row):
                verts.append(p)
                colors.append(lit(p,n,mat,ao))
                if i:
                    a=(i-1)*count+j; b=(i-1)*count+(j+1)%count
                    f=(a,b,b+count,a+count)
                    faces.append(f[::-1] if flip else f)
        bodies.append(mesh('Air / '+name,verts,faces,'#8088AB',parent,smooth=True,colors=colors))
    # Bent leather-covered spring band. Rounded rectangular cross section.
    def band(name,first,last,rr,cz,th,depth,mat,N=62,M=24,ex=.67,shadow=1,caps=False):
        rows=[]
        for i in range(N+1):
            t=first+(last-first)*i/N
            c,s=cos(t),sin(t)
            row=[]
            for j in range(M):
                a=tau*j/M
                d,e=cos(a),sin(a)
                u=rr+th*sg(d,ex)
                p=(u*s,.127+(u+.016)*c,cz+depth*sg(e,ex))
                n=(sg(d,2-ex)*s,sg(d,2-ex)*c,sg(e,2-ex)*th/depth)
                row.append((p,n,mat,shadow))
            rows.append(row)
        if caps:
            for i,t in [(0,first),(-1,last)]:
                c,s=cos(t),sin(t)
                centre=(rr*s,.127+(rr+.016)*c,cz)
                normal=mul((c,-s,0),-1 if i==0 else 1)
                def ring(k):
                    return [(add(mul(p,k),mul(centre,1-k)),normal,mat,shadow*.88) for p,n,m,h in rows[i]]
                if i==0:
                    rows[:0]=[ring(.0001),ring(1)]
                else:
                    rows.extend([ring(1),ring(.0001)])
        grid(name,rows)
    band("Cobalt band",-1.387,1.387,.895,.052,.059,.166,blue)
    band("Lining",-1.383,1.383,.822,.052,.054,.135,navy,56,20,.82)
    for sign in (-1,1):
        band("Tonal piping",-1.378,1.378,.876,.052+sign*.164,.009,.006,seam,48,8,1)
        band("Stitch",-1.21,1.21,.809,.052+sign*.133,.004,.004,black,44,8,1)
    for side in (-1,1):
        tag = 'L · ' if side<0 else 'R · '
        def connector(name,lo,hi,r,w,h,mat,n=6,m=16,ex=.62):
            band(tag+name,*sorted((side*lo,side*hi)),r,.052,w,h,mat,n,m,ex,caps=True)
        connector("Cuff",1.367,1.51,.865,.102,.18,navy)
        connector("Lip",1.369,1.395,.865,.106,.184,tin)
        connector("Violet",1.463,1.501,.865,.105,.183,violet)
        connector("Slider",1.48,1.855,.874,.039,.095,steel,15,20)
        connector("Slider inlay",1.488,1.755,.914,.005,.041,navy)
        connector("Fork",1.722,1.897,.873,.063,.133,tin)
        # Local earcup frame. The pads converge towards the jaw.
        a=.37; b=.176
        A=(side*cos(a)*cos(b),-sin(b),sin(a)*cos(b))
        B=(side*cos(a)*sin(b),cos(b),sin(a)*sin(b))
        C=(-side*sin(a),0,cos(a))
        origin=(side*.688,-.55,-.03)
        def shell(name,profile,m=50,o=origin,ys=.529,zs=.435,power=.854):
            rows=[]
            for i,(u,v,mat,ao) in enumerate(profile):
                prev=profile[max(0,i-1)]
                nxt=profile[min(len(profile)-1,i+1)]
                du=nxt[0]-prev[0]; dv=nxt[1]-prev[1]
                row=[]
                for j in range(m):
                    angle=tau*j/m
                    c,s=cos(angle),sin(angle)
                    y=ys*sg(c,power); z=zs*sg(s,power)
                    vec=add(mul(B,y),mul(C,z))
                    p=add(o,add(mul(A,u),mul(vec,v)))
                    normal=add(mul(B,sg(c,2-power)/ys),mul(C,sg(s,2-power)/zs))
                    n=add(mul(A,-dv),mul(normal,du))
                    # The outside of each aluminium ear cup catches a strip light.
                    gain=ao
                    if name=="Aeroshell" and i>=18:
                        ulight=.8*y+.52*z
                        gain*=.96+.77*exp(-((ulight-.14)*7.3)**2)+.18*exp(-((ulight+.26)*22)**2)
                        gain*=.78 if side<0 else 1.15
                    row.append((p,n,mat,gain))
                rows.append(row)
            grid(tag+name,rows,side<0)
        shell("Cushion",[
            (-.125,.0001,black,.33),(-.143,.536,black,.42),(-.205,.563,navy,.49),(-.26,.57,black,.7),
            (-.294,.62,foam,.75),(-.316,.69,foam,.92),(-.321,.78,foam,1),(-.311,.867,foam,1),
            (-.285,.924,foam,1),(-.238,.969,foam,1),(-.207,.979,foam,1),(-.201,.967,black,.96),
            (-.194,.979,foam,1),(-.133,.976,foam,.88),(-.095,.949,foam,.72),(-.084,.874,black,.56),(-.077,.01,black,.42)],64)
        shell("Rail",[
            (-.092,.1,black,.34),(-.095,.934,navy,.55),(-.081,.972,navy,.84),(-.064,.977,navy,.84),
            (-.058,.978,steel,.87),(-.054,.984,tin,1),(-.05,.984,tin,1),(-.047,.978,steel,.9),(-.041,.976,black,.81),(-.012,.971,black,.58)],72)
        shell("Aeroshell",[
            (-.036,.930,steel,.84),(-.036,.978,tin,.95),(-.032,.99,tin,1.),(-.012,.999,tin,1),(.009,1,steel,1),
            (.045,1,steel,1),(.097,.994,steel,1),(.14,.981,tin,1),(.177,.957,steel,1),
            (.208,.917,steel,1),(.24,.85,tin,.99),(.246,.817,steel,.82),(.238,.799,navy,.73),
            (.238,.774,navy,.68),(.248,.772,violet,1),(.256,.762,violet,1),(.257,.737,navy,.96),
            (.252,.725,black,1),(.257,.702,steel,1),(.265,.673,tin,1),(.266,.615,steel,1),
            (.264,.54,steel,1),(.264,.42,steel,1),(.265,.28,steel,.97),(.266,.17,steel,.97),(.267,.0001,steel,.95)],72)
        # Recessed grille ports in a tidy arc.
        for k in range(-5,6):
            pos=add(origin,add(mul(B,-.267+.00215*k*k),mul(C,.029*k)))
            shell("Vent",[(.262,1,steel,1),(.267,1,tin,.99),(.269,.76,black,.45),(.269,.001,black,.54)],8,pos,.0107,.009,1)
        # Minimal inset tactile dial and signature inlaid facets.
        shell("Hub",[(.265,.136,steel,.85),(.273,.134,tin,1),(.278,.125,navy,.9),(.28,.11,blue,1),(.284,.098,blue,.99),(.285,.069,seam,1),(.286,.001,blue,1)],32,origin,.55,.55,1)
        shell("Pivot",[(.09,.94,steel,.9),(.179,1,steel,1),(.19,.89,navy,.86),(.194,.75,steel,1),(.197,.01,tin,1)],24,add(origin,mul(B,.46)),.075,.075,1)
    return bodies
