"""Parametric devices, ceramic cards, machined edges and kinetic studio sculpture."""
from math import exp
def key(o,t,xyz=None,rot=None,k=None):
    f=int(math.floor(30*t+.50001))+1
    if xyz!=None:
        o.location=xyz;o.keyframe_insert(data_path='location',frame=f)
    if rot!=None:
        o.rotation_euler=tuple(map(radians,rot));o.keyframe_insert(data_path='rotation_euler',frame=f)
    if k!=None:
        o.scale=(k,k,k) if isinstance(k,(int,float)) else k
        o.keyframe_insert(data_path='scale',frame=f)
def show(o,t1,t2):
    if t1>0:
        key(o,t1-1/30,(98,0,0));key(o,t1,(0,0,0))
    if t2<40:
        key(o,t2-1/30,(0,0,0));key(o,t2,(98,0,0))
def onstage(name,t1,t2,p=None):
    a=group(name,p)
    show(a,t1,t2);return a
def edge(p,w,h,r,profile,name='Brushed aluminium'):
    # rings ordered from the glass to the rear, each with a separate reflected light band
    v=[];f=[];cl=[]
    for j,(d,z,col,amount) in enumerate(profile):
        q=contour(w+2*d,h+2*d,r+d,18)
        n=len(q)
        for i,(x,y) in enumerate(q):
            a=math.atan2(y,x)
            b=(x/w*.83+y/h*.72+.118*sin(3*a)+.02*j)*pi
            g=.53+.36*(y/h+.5)+.25*sin(4*b)+.17*cos(8*b)
            hl=abs(cos(3.2*b+.5))**25*.47+.6*max(0,sin(a*2.7+.23*j))**31
            v.append((x,y,z))
            cl.append(tuple((g*c+hl)*amount+c*(1-amount) for c in rgb(col)))
            if j:
                i0=n*(j-1)+i;i1=n*(j-1)+(i+1)%n
                f.append((i0,i0+n,i1+n,i1))
    o=mesh(name,v,f,'#5871a0',p,colors=cl)
    return o
def device(p,w,h,tab=False,card=False):
    if card:
        rd=.225
        profile=[(-.008,-.004,'#ffffff',0),(.016,-.009,'#dce4ff',.6),(.036,-.024,'#b3c2f6',.72),(.044,-.05,'#909ce1',.63),(.043,-.102,'#6d87cc',.55),(.031,-.127,'#313b80',.5),(-.003,-.138,'#545ba6',.85)]
    else:
        rd=.19 if tab else .165
        m=.20 if tab else .083
        profile=[(-.012,-.003,'#0e1224',.04),(.008,.002,'#181928',.22),(.021,.0021,'#0a0c1a',.025),(m-.012,.001,'#101427',.035),(m,.001,'#030618',.12),(m+.008,-.002,'#8595b4',.55),(m+.014,-.006,'#f3fcff',.9),(m+.023,-.01,'#bacce9',.82),(m+.031,-.02,'#6079b4',.9),(m+.036,-.03,'#32466c',1),(m+.036,-.044,'#161b41',.25),(m+.041,-.052,'#9bafd5',.8),(m+.041,-.183,'#647b9c',.76),(m+.038,-.197,'#afbbdc',1),(m+.03,-.21,'#869bb8',.8),(m+.018,-.217,'#64789a',.76),(.001,-.222,'#384767',.68)]
    edge(p,w,h,rd,profile)
    panel(p,None,w,h,rd,(0,0,profile[-1][1]),'#647893','Back')
    if tab:
        panel(p,None,.104,.104,.051,(0,h/2+.102,.005),'#212c46','Front lens')
        panel(p,None,.076,.076,.037,(0,h/2+.102,.007),'#050717','Lens coating')
        panel(p,None,.026,.026,.012,(-.012,h/2+.112,.009),'#476dc6','Lens catchlight')
        for x in [-3.1,-2.61]:
            panel(p,None,.38,.07,.032,(x,h/2+.241,-.114),'#9aa9ce','Volume')
    return rd
def screen(p,name,w=10,h=5.25,tab=False,card=False):
    rd=device(p,w,h,tab,card)
    if name:panel(p,name+'.png',w,h,rd)
def button(p,x,y,w,t,name,after=None,mouse=True):
    x/=100;y/=100;w/=100
    a=group('Tap • '+name,p,(x,y,0))
    r=.127
    panel(a,None,w+.012,.595,r,(0,-.021,.001),'#c6cdef','Contact')
    panel(a,None,w,.581,r,(0,-.019,.005),'#171b7c','Button chamfer')
    for n,start,end in ([(name,0,t+.1),(after,t+.1,40)] if after else [(name,0,40)]):
        q=onstage(n,start,end,a)
        panel(q,n+'.png',w,.58,r,(0,0,.025))
    for dt,k,z in [(-.48,1,0),(-.13,1.036,.016),(0,.965,.0),(.135,1.02,.016),(.34,1,0)]:
        key(a,t+dt,(x,y,z),k=k)
    if mouse:
        a=group('Pointer',onstage('Select '+name,t-.65,t+.45,p))
        # Standard pointer, ink center with white outline.
        def arrow(k,z,col,cx,cy):
            poly=[(0,0),(.04,-.359),(.13,-.27),(.203,-.402),(.269,-.364),(.191,-.236),(.317,-.211)]
            points=[(cx+u*k,cy+v*k,z) for u,v in poly]
            mesh('Arrow',points,[(0,1,2),(2,3,4,5),(0,2,5),(0,5,6)],col,a)
        arrow(1.05,.006,'#263b66',-.002,-.009);arrow(1.035,.01,'#ffffff',0,0);arrow(.798,.014,'#101836',.025,-.04)
        for dt,dx,dy,k in [(-.65,1.4,-1.42,.005),(-.51,1.21,-.74,.94),(-.12,.47,-.035,1.05),(0,.41,.026,.88),(.08,.4,.03,1),(.26,.46,-.005,1),(.45,.66,-.16,.001)]:
            key(a,t+dt,(x+dx,y+dy,.085),k=k)
    return a
def ring(p,name,rad,thick,base,shimmer,flat=1,n=188,ns=18):
    v=[];f=[];cl=[];C=rgb(base);D=rgb(shimmer)
    for i in range(n):
        a=2*pi*i/n
        for j in range(ns):
            b=2*pi*j/ns
            rr=rad+thick*cos(b)
            v.append((rr*cos(a),rr*sin(a),thick*flat*sin(b)))
            mix=.5+.46*sin(2*a+.81*cos(b)+.5)
            n1=.56+.2*cos(b+2*a)+.13*sin(3*b-a)
            hl=.32*abs(sin(b+a*.5+.42*sin(3*a)))**18+.44*max(0,cos(4*a-1.6*b+.4))**45
            cl.append(tuple(n1*((1-mix)*u+mix*w)+hl*(.36+.7*w) for u,w in zip(C,D)))
            k=i*ns+j;kk=i*ns+(j+1)%ns
            f.append((k,(k+ns)%(n*ns),(kk+ns)%(n*ns),kk))
    return mesh(name,v,f,base,p,colors=cl)
def pencil(p):
    # Polished tablet pencil, local +Y axis, nib at origin.
    a=group('Pencil • glazed ceramic',p)
    v=[];f=[];cl=[]
    profile=[(0,.009,'#757686'),(.038,.044,'#d5e0f3'),(.125,.061,'#f6fcff'),(.131,.061,'#848ba6'),(.14,.062,'#f7faff'),(.31,.091,'#fcfcff'),(.52,.107,'#f8fcff'),(.7,.11,'#ffffff'),(3.6,.11,'#f4f9ff'),(3.617,.11,'#687494'),(3.657,.11,'#c7cfee'),(3.673,.11,'#7282a1'),(3.682,.11,'#e3ecff'),(3.85,.108,'#fafcff'),(3.9,.097,'#eeeeff'),(3.93,.06,'#ced4f0'),(3.944,.001,'#a5acc5')]
    for j,(h,r,col) in enumerate(profile):
        for i in range(48):
            a0=2*pi*i/48
            v.append((r*cos(a0),h,r*sin(a0)))
            L=.72-.245*cos(a0)+.16*sin(a0)+.11*abs(cos(a0+1.6))**24
            cl.append(tuple(L*u for u in rgb(col)))
            if j:
                k=(j-1)*48+i;l=(j-1)*48+(i+1)%48
                f.append((k,k+48,l+48,l))
    mesh('Pencil barrel',v,f,'#ffffff',a,colors=cl)
    return a
def touch(p,t,x,y):
    tap=group('Touch',onstage('Touch window',t-.04,t+.32,p))
    ring(tap,'Haptic ring',.26,.027,'#8e98ff','#d7feff',1,72,8)
    for dt,k in [(-.04,.002),(.03,.61),(.22,1.12),(.32,1.19)]:
        key(tap,t+dt,(x,y,.081),k=k)
def studio():
    panel(None,'studio.jpg',20.36,11.4525,.005,(0,0,-10.7))
    # Polished continuous arcs, at different depths behind the devices.
    for j,(x,y,z,rx,ry,rz,rr,th,base,tint) in enumerate([
     (-5.85,-1.13,-5,18,-34,22,4.7,.31,'#111958','#3a87ec'),
     (-5.85,-1.13,-5,18,-34,22,5.13,.053,'#5364f0','#aacfff'),
     (6.2,1.26,-5.7,-23,34,-26,4.95,.36,'#1b1066','#9a60fb'),
     (6.2,1.26,-5.7,-23,34,-26,5.41,.054,'#291389','#b5a2ff'),
     (6.2,1.26,-5.7,-23,34,-26,5.63,.023,'#211175','#969cff')]):
        a=ring(None,'Studio • orbit',rr,th,base,tint,1.47,252,24)
        for k in range(15):
            t=(3*k if k<=12 else (36.35 if k==13 else 37.72));ph=t*.41+(0 if j<2 else pi)
            key(a,t,(x+.48*sin(ph)+(0 if k<=13 else (-6.7 if j<2 else 7.3)),y+.65*cos(ph),z-2.07),(rx+sin(ph)*12,ry+cos(ph)*9,rz+6*t))
def lettering(p,t,size,col,weight='Bold',extra=1.0,depth=.014):
    # Glyphs are converted to real bevelled geometry before saving the scene.
    d=bpy.data.curves.new('Title',type='FONT')
    d.body=t;d.size=1;d.align_x='LEFT';d.align_y='CENTER'
    d.font=bpy.data.fonts.load('/System/Library/Fonts/Supplemental/Arial'+(' '+weight if weight else '')+'.ttf',check_existing=True)
    d.space_character=extra;d.extrude=depth
    d.bevel_depth=.0018;d.bevel_resolution=2;d.resolution_u=16
    a=obj('Title layout',d)
    me=bpy.data.meshes.new_from_object(a)
    out=obj(t,me,p)
    bpy.data.objects.remove(a,do_unlink=True)
    me.materials.append(mat(col))
    xs=[v.co.x for v in me.vertices]
    ys=[v.co.y for v in me.vertices]
    sc=size/(max(xs)-min(xs))
    c0=min(xs);c1=(max(ys)+min(ys))*.5
    for v in me.vertices:
        v.co.x=(v.co.x-c0)*sc
        v.co.y=(v.co.y-c1)*sc
        v.co.z*=sc
    me.update()
    return out
