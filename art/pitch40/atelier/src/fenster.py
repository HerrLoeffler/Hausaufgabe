"""Morning plate for the conservatory in GC-DESIGN-05.
Native camera plane 20 x 11 at z = -5, 250 texels/unit. Everything consists of
depth layers generated here. No imported artwork, photo or fonts required.
"""
import math
from pathlib import Path
from PIL import Image,ImageDraw,ImageFilter
import numpy as np

def plate(scale=1):
    w,h=round(5000*scale),round(2750*scale)
    rng=np.random.default_rng(20261216)
    x=np.linspace(0,5000,w,dtype=np.float32)[None,:]
    y=np.linspace(0,2750,h,dtype=np.float32)[:,None]
    def gauss(cx,cy,dx,dy):
        return np.exp(-.5*((x-cx)/dx)**2)*np.exp(-.5*((y-cy)/dy)**2)
    def mix(a,b,g):
        t=np.clip(g[...,None],0,1)
        return a*(1-t)+np.asarray(b,dtype=np.float32)*t
    def noise(X,Y):
        g=rng.standard_normal((Y,X)).astype(np.float32)
        return np.asarray(Image.fromarray(g).resize((w,h),Image.Resampling.BICUBIC))
    def pix(col):return tuple(np.clip(np.round(col),0,255).astype('uint8').tolist())
    def cloud(q):return Image.fromarray(np.uint8(np.clip(q,0,255)))
    def layer(col=(0,0,0,0)):
        a=Image.new('RGBA',(w,h),col)
        return a,ImageDraw.Draw(a)
    def oval(d,cx,cy,rx,ry,col):
        d.ellipse(tuple(round(z*scale) for z in [cx-rx,cy-ry,cx+rx,cy+ry]),fill=col)
    def poly(d,pts,col):
        d.polygon([(round(px*scale),round(py*scale)) for px,py in pts],fill=col)
    def line(d,pts,col,r):
        d.line([(round(px*scale),round(py*scale)) for px,py in pts],fill=col,width=max(1,round(scale*r)),joint='curve')
    def glaze(bot,top,sigma=0):
        # Premultiplied filtering avoids grey halos in the translucent foliage.
        if sigma:top=top.convert('RGBa').filter(ImageFilter.GaussianBlur(sigma*scale)).convert('RGBA')
        bot.paste(top,(0,0),top.getchannel('A'))
    def twig(d,points,width,c):
        q=np.array(points)
        widths=np.linspace(width,.7,len(points))
        dx,dy=np.gradient(q,axis=0).T
        u=np.column_stack([-dy,dx])/np.maximum(.001,np.hypot(dx,dy))[:,None]*widths[:,None]
        poly(d,np.concatenate([q+u,(q-u)[::-1]]),c)
    def leaf(d,X,Y,L,theta,W,C,tip=.82,bend=.064):
        cy=math.sin(theta);cx=math.cos(theta)
        def local(t,f):
            return X+t*L*cx-cy*f,Y+t*L*cy+cx*f
        pts=[]
        for i in range(13):
            t=i/12
            bulge=W*(math.sin(math.pi*t))**tip
            mid=L*bend*4*t*(1-t)
            pts.append((local(t,mid+bulge),local(t,mid-bulge)))
        poly(d,[p for p,q in pts]+[q for p,q in reversed(pts)],C)
    # Pale azure at the zenith through a warm band of morning haze. Elongated
    # streaks are the high cloud deck. The sun is well above the actors.
    s=mix(np.array([115,180,195],np.float32),[255,239,181],
          np.minimum(1,.09+.81*(y/1390)**.93))
    s=mix(s,[255,237,182],.51*gauss(1340,460,987,612))
    streaks=noise(10,26)*.29+noise(17,61)*.12+noise(40,100)*.036
    s=mix(s,[255,252,238],np.clip(.23+streaks*.8,0,.54))
    s=mix(s,[255,255,243],gauss(1235,621,334,292))
    del streaks
    # Four receding tree lines with distinct edge frequencies, retaining the
    # high-value area in the centre where the projection surfaces appear.
    for i,(base,slp,omega,amp,col) in enumerate([
        (1036,138,378,71,[105,158,150]),(1158,122,290,49,[113,160,119]),
        (1395,113,260,47,[164,193,105]),(1586,78,329,51,[119,166,83])]):
        ridge=base-slp*((x-2380)/2110)**2+amp*np.sin(x/omega+2*i+1.1)
        for count,fac in ((11,33),(28,19),(92,9),(288,7),(727,4)):
            variability=np.interp(x[0],np.linspace(0,5000,count),
                                  rng.standard_normal(count)).astype('f')
            ridge+=fac*variability[None,:]
        val=np.clip(.51+(y-ridge)/80,0,1)
        tone=np.array(col,np.float32)+noise(33,19)[...,None]*3.6
        tone+=np.maximum(0,(y-ridge))[...,None]*.069
        tone=mix(tone,[255,226,168],.49*gauss(1203,773,832,637))
        s=mix(s,tone,val*(.58+i*.088))
    s=mix(s,[239,231,173],.82*gauss(2270,1710,1270,196))
    im=cloud(s).filter(ImageFilter.GaussianBlur(14*scale))
    del tone,s,val
    # Tree boughs and flecks of back-lit foliage. Each canopy grows from
    # its own scaffold, at a separate focus distance.
    def tree(d,xy,H,R,light,shade,opacity=238,boughs=38,sparks=18):
        x0,y0=xy
        stem=pix(np.array(shade)*.64+np.array((82,61,45))*.36)+(int(opacity*.61),)
        lean=rng.uniform(-.135,.135)
        twig(d,[(x0,y0),(x0+H*lean*.26,y0-H*.35),(x0+lean*H*.69,y0-H*.59),
                (x0+lean*H,y0-H*.95)],H*.03,stem)
        groups=[]
        for j in range(boughs):
            a=rng.uniform(0,math.tau)
            r=math.sqrt(rng.random())
            u=math.cos(a)*r;v=math.sin(a)*r
            cx=x0+H*lean+R*u;cy=y0-H*.684+H*.309*v
            sy=y0-H*.359-v*.06*H
            twig(d,[(x0+H*lean*.39,sy),(cx*.36+x0*.64,sy-.077*H),
                    (x0*.21+cx*.79,cy+.131*H),(cx,cy)],H*rng.uniform(.004,.012),stem)
            groups.append((u,v,cx,cy,rng.uniform(.093,.275)*R))
        shade=np.array(shade);delta=np.array(light)-shade
        for u,v,cx,cy,rad in sorted(groups,key=lambda p:-p[1]):
            side=1 if cx<1240 else -1
            lit=np.clip(.49+.24*u*side-.33*v+.12*rng.normal(),.06,1)
            oval(d,cx,cy,rad*1.03,rad*.81,pix(shade+delta*(lit-.23))+(int(.84*opacity),))
            for j in range(sparks):
                dx,dy=rng.normal(size=2)*rad*.69
                size=rng.uniform(.135,.62)*rad
                tint=lit-.23*dy/rad+rng.uniform(-.28,.25)
                c=pix(shade+delta*tint)
                oval(d,cx+dx,cy+dy,size,size*rng.uniform(.51,1.08),c+(int(opacity),))
    for j in range(3):
        q,d=layer()
        if j==0:
            for i in range(19):
                a=(i-.2)*295+rng.uniform(-110,110)
                H=rng.uniform(192,443)+109*abs(a-2500)/2000
                tree(d,(a,1650+rng.uniform(-78,90)),H,H*rng.uniform(.22,.62),
                     (234,224,134),(92,132,108),146,19,10)
        if j==1:
            for a,b,z,r in [(450,1833,1164,410),(912,1773,860,355),(1360,1780,678,257),
               (1680,1740,442,264),(2060,1850,481,266),(2489,1783,448,192),
               (2947,1781,474,254),(3443,1778,725,372),(3954,1697,939,375),
               (4314,1786,1194,435),(4788,1749,1551,622)]:
                tree(d,(a,b),z,r,(216,224,91),(39,101,83),212,36,23)
        if j==2:
            for a,b,z,r in [(417,1940,1612,439),(516,1741,942,542),
                           (1048,2050,668,369),(3735,2016,697,427),(4475,1886,1202,436),
                           (4656,1862,1820,378)]:
                tree(d,(a,b),z,r,(190,203,85),(25,86,67),237,43,32)
        glaze(im,q,[39,25,18][j])
    # Canopy highlights are blurred disks at three depths. Keep the centre
    # quiet and the edges lively so the characters read as foreground.
    for k in range(3):
        q,d=layer()
        for i in range((280,132,53)[k]):
            CX,CY,S= [(738,859,560),(1172,1234,394),(2168,1567,423),(3114,1375,366),
               (3667,1202,414),(4205,768,439),(4560,475,349)][rng.integers(7)]
            cx,cy=rng.normal(size=2)*[S,S*.63]+[CX,CY]
            rad=rng.uniform(.52,1.21)*[15,33,57][k]
            val=int(rng.uniform(34,164)*(1 if cx<1692 or cx>3348 else .64))
            tone=[(255,255,242),(253,248,172),(252,247,218),(238,255,223)][rng.integers(4)]
            oval(d,cx,cy,rad,rad*.986,tone+(val,))
            oval(d,cx,cy,rad*.86,rad*.846,tone+(int(.71*val),))
        glaze(im,q,[6,9,13][k])
    # Atmospheric perspective and skylight before the window, not painted
    # over the room. Camera-right is cooler than the broad warm key.
    a=np.asarray(im,dtype='f')
    a=mix(a,[239,247,219],.16*gauss(2549,1676,2900,839))
    a=mix(a,[255,248,222],.31*gauss(2026,1262,1299,933))
    a=mix(a,[255,251,228],.27*gauss(1281,551,506,600))
    a=mix(a,[168,207,197],.18*gauss(4434,403,717,922))
    im=cloud(a);del a
    # Pale wooden clerestory with three central mullions and recessed panes.
    # Slim inner tracery belongs to the exterior pane, farther out of focus.
    q,d=layer()
    def box(a,b,c,e,col):
        d.rectangle(tuple(round(i*scale) for i in [a,b,c,e]),fill=col)
    sections=[-84,601,1575,2500,3425,4399,5084]
    for j,(L,R) in enumerate(zip(sections[:-1],sections[1:])):
        span=R-L
        box(L,0,R,1911,[(130,173,149,18),(249,241,185,16),(255,253,235,8),
                         (151,200,215,7),(176,212,196,16),(159,202,195,17)][j])
        for r in range(7):
            box(L+r*8,0,L+8+r*8,1860,(30,78,66,int(30*(1-r/7)**1.5)))
            box(R-8-r*7,0,R-r*7,1860,(255,255,234,int(88*(1-r/7)**1.5)))
        if j in [1,2,3,4]:
            # Reflected sky in the upper glass.
            poly(d,[(L+24,0),(L+span*.49,0),(R-32,785),(R-32,1102)],(252,255,244,20))
            poly(d,[(L+12,26),(R-16,1163),(R-16,1206),(L+12,82)],(255,255,236,14))
            # The shallow elliptical fanlight is a continuation of the upper
            # muntin. Between the characters we leave one uninterrupted pane.
            curve=[(L+span*(.5-.5*math.cos(z)),548-394*math.sin(z)) for z in np.linspace(0,math.pi,61)]
            line(d,curve,(57,103,87,97),28)
            line(d,[(a,b-4) for a,b in curve],(212,217,181,232),22)
            line(d,[(a,b-6) for a,b in curve],(255,249,210,239),8)
            for theta in [math.pi*.22,math.pi*.78]:
                xx=L+span*(.5-.5*math.cos(theta));yy=548-394*math.sin(theta)
                line(d,[(xx,yy),(xx-190*math.cos(theta),yy-280)],(222,221,187,209),16)
        cx=(L+R)/2
        box(cx-8,0,cx+8,160,(245,241,217,223))
    # A thin, recessed moulding. Directional contrast diminishes under the sun.
    for i,cx in enumerate(sections):
        dim=1.35 if i in (0,1,5,6) else 1.
        for u,v,col in [
             (-41,-35,(39,68,57,124)),(-35,-29,(249,242,181,228)),
             (-29,-22,(249,250,229,248)),(-22,-15,(208,205,156,217)),
             (-15,13,(236,227,197,252)),(13,20,(182,182,155,234)),
             (20,27,(132,143,114,221)),(27,30,(245,242,205,243)),(30,40,(82,116,96,86))]:
            box(cx+dim*u,0,cx+dim*v,1875,col)
    for a,b,c in [(505,511,(44,84,66,100)),(512,518,(186,182,138,209)),
                  (519,531,(254,252,226,250)),(531,545,(233,229,198,246)),
                  (545,555,(168,171,143,224)),(555,561,(245,246,214,220)),
                  (561,579,(39,82,65,57))]:
        box(-10,a,5010,b,c)
    for cx in sections[1:-1]:
        box(cx-18,510,cx+15,563,(232,226,193,248))
    # A glimpse of the oiled sill and the soft wall below it.
    for a,b,c in [(1827,1835,(255,255,234,244)),(1835,1840,(126,119,82,222)),
                  (1840,1848,(255,245,206,250)),(1848,1880,(218,185,130,255)),
                  (1880,1889,(175,138,94,252)),(1889,1897,(125,106,77,247)),
                  (1897,1942,(157,165,129,255)),(1942,2760,(191,198,165,255))]:
        box(-10,a,5010,b,c)
    glaze(im,q,9.5)
    # Backlit twigs above the outside edge of the frame. The plant geometry
    # foreground layer is separate from the botanical shapes on this plate.
    for j in range(2):
        q,d=layer()
        for X,Y,lng,angle,count in [(-76,32,1444,.45,17),(25,216,944,.9,11),
                                    (4934,-16,1446,2.72,17),(4961,353,984,2.15,12)]:
            if j:angle+=rng.normal(0,.086)
            pts=[]
            for i in range(count):
                t=i/(count-1)
                u=X+lng*math.cos(angle)*t
                v=Y+lng*math.sin(angle)*t-103*math.sin(t*math.pi)+164*math.sin(t*math.pi*1.6)
                pts.append((u,v))
            twig(d,pts,18-j*5,(71,103,60,165))
            for i,(u,v) in enumerate(pts[1:]):
                for side in (-1,1):
                    a=angle+side*rng.uniform(.36,1.71)
                    ht=rng.uniform(51,184)
                    px,py=u+ht*math.cos(a),v+ht*math.sin(a)
                    tint=rng.uniform(-.2,.65)+.16*(u<1950)
                    def branch_color(f):
                        c=np.array([50,95,58])+np.array([135,105,24])*(f if j==0 else .63*f)
                        return pix(c)+(int(rng.uniform(100,185) if j==0 else rng.uniform(136,194)),)
                    line(d,[(u,v),(px,py)],branch_color(tint),5)
                    for k in range(4):
                        s=a+rng.uniform(-1.14,1.06)
                        L=rng.uniform(55,164)*(1-.33*i/count)
                        leaf(d,px,py,L,s,L*rng.uniform(.132,.34),branch_color(tint+.2*rng.normal()))
        glaze(im,q,[23,13][j])
    # Cropped leaves near the ledge, milky and distinctly softer than the
    # real plants in the room. One empty pane through the middle.
    for j in (0,1):
        q,d=layer()
        for X,Y,orientation in [(294,1990,-.8),(4643,2005,-2.36),(956,1971,-1.22),(4141,1955,-1.89)]:
            r=1.0 if X<500 or X>4450 else .52
            for i in range(12):
                theta=orientation+rng.uniform(-.82,.82)
                L=rng.uniform(309,1137)*r
                bx,by=X+rng.normal()*103,Y
                ex=bx+.35*L*math.cos(theta)
                ey=by+.49*L*math.sin(theta)
                col=np.array([44,100,66])+rng.uniform(0,1)*np.array([101,76,15])
                color=pix(col)+(int(rng.uniform(74,161) if j==0 else rng.uniform(115,188)),)
                line(d,[(bx,by),(ex,ey)],color,11)
                leaf(d,ex,ey,L*.61,theta,L*rng.uniform(.048,.15),color,.74,rng.uniform(-.13,.14))
        glaze(im,q,[34,17][j])
    # A climbing jasmine trained along the upper edge. Each leaf catches
    # a different fraction of the window light. Fine drooping tendrils.
    q,d=layer()
    vine=np.random.default_rng(1308)
    for X,Y,L,rise,direction in [(4313,217,669,546,-1),(4533,122,384,958,-1),
                               (4453,385,365,589,-1),(387,191,525,397,1),
                               (525,332,184,493,1)]:
        bend=vine.uniform(.05,.4)
        arc=[]
        for u in np.linspace(0,1,29):
            sx=X+direction*(L*(u*(2-u)) + .07*L*math.sin(9*u))
            sy=Y+rise*(.42*u+.58*u**3)+23*math.sin(7*u)*u
            arc.append((sx,sy))
        twig(d,arc,5.3,(48,83,56,201))
        for i in range(2,len(arc)-3,2):
            t=i/len(arc)
            for sgn in [-1,1]:
                a=math.atan2(arc[i+1][1]-arc[i][1],arc[i+1][0]-arc[i][0])
                a+=sgn*vine.uniform(.64,1.35)
                x1,y1=arc[i];x2=x1+20*math.cos(a);y2=y1+20*math.sin(a)
                z=vine.uniform(.25,.97)
                tint=np.array([28,83,51])+z*np.array([101,89,13])
                pigment=pix(tint)+(int(vine.uniform(152,230)),)
                line(d,[(x1,y1),(x2,y2)],pigment,3)
                length=vine.uniform(48,106)*(1-.55*t)
                leaf(d,x2,y2,length,a,length*vine.uniform(.26,.41),pigment,.69,sgn*.09)
    glaze(im,q,10)
    # Right and left dew highlights, at shorter distances than the leaves.
    q,d=layer()
    for _ in range(67):
        gx,gy=[(4025,876),(908,1104),(3806,413),(3227,1374)][vine.integers(4)]
        cx,cy=vine.normal(size=2)*[267,227]+[gx,gy]
        r=vine.uniform(13,50);op=int(vine.uniform(39,112))
        colour=(255,253,218)
        oval(d,cx,cy,r,r*.995,colour+(op,))
        oval(d,cx,cy,.84*r,.83*r,colour+(int(op*.6),))
    glaze(im,q,6)
    # Condensed patches of light; a few specks inside the sunbeams.
    q,d=layer()
    for j in range(177):
        cy=rng.uniform(237,1856)
        cx=1306+cy*rng.normal(.55,.48)+rng.uniform(-598,385)
        radius=rng.uniform(1.,4.8)
        oval(d,cx,cy,radius,radius,(255,255,225,int(rng.uniform(89,200))))
    glaze(im,q,3.8)
    # Volume and lens scatter. Light entering from the left follows the
    # pitch of the sloped glass, with an intentionally soft penumbra.
    a=np.asarray(im,dtype='f')
    a=mix(a,[255,246,209],.12*gauss(1190,585,1270,1476))
    a=mix(a,[255,253,220],.49*gauss(1243,639,379,316))
    a=mix(a,[255,255,243],.98*gauss(1234,658,109,108))
    beam=np.zeros((h,w),np.float32)
    for slope,start,thickness,density in [(.23,928,68,.22),(.347,1045,42,.14),
          (.449,1111,33,.201),(.60,1195,82,.24),(.865,1319,23,.182),
          (.98,1389,66,.166),(1.09,1438,21,.101),(1.39,1520,39,.134)]:
        beam+=density*np.exp(-.5*((x-start-slope*(y-542))/(thickness*(.93+y/3170)))**2)
    a=mix(a,[255,251,204],beam*1.77*np.exp(-np.maximum(y-1140,0)/1090)*np.clip((y-395)/212,0,1))
    a=mix(a,[199,217,197],.086*gauss(4018,1053,621,1014))
    a=mix(a,[255,242,215],.096*gauss(2465,1215,1110,793))
    # Lens response near the bright aperture. Shadows retain the cool
    # reflected light from the panes, highlights shift to honey and cream.
    strength=gauss(1234,656,303,252)
    a+=strength[...,None]*np.array([6.7,5.3,1.35],np.float32)
    a+=gauss(1234,656,79,79)[...,None]*np.array([7,9,21],np.float32)
    a+=gauss(1234,656,665,14)[...,None]*np.array([4.3,2.7,.7],np.float32)
    rim=(np.abs((x-2500)/2500)**2.4+.22*((y-1330)/1480)**2)
    a*=1.-.094*rim[...,None]
    a=(a-210)*1.087+210
    # Neutral luminance texture guards against gradients breaking up in
    # delivery codecs without turning the defocused image gritty.
    a+=rng.standard_normal((h,w),dtype=np.float32)[...,None]*.88
    return cloud(a+.5)

if __name__=='__main__':
    out=Path(__file__).resolve().parents[1]/'graphics'/'fenster.jpg'
    plate().save(out,quality=96,subsampling=0,optimize=True)
