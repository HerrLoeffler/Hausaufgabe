"""Die fünf Fronten der GradeCrew-Fächergalerie. Alle Maße in 510 × 630 UI-Punkten.

Ein UI-Punkt entspricht drei Texturpixeln. Die Rundung der Außenecken kommt vom
3D-Modell. fach0leer hat dieselben Anschlüsse wie fach0, nur der Pfad fehlt.
"""
from functools import lru_cache
from pathlib import Path
from math import cos,sin,pi
import numpy as np
from PIL import Image, ImageDraw, ImageFont

S=6
OUTPUT=Path(__file__).resolve().parents[1]/'graphics'
TYPE='/System/Library/Fonts/Avenir Next.ttc'
INK='#10234A'; BLUE='#304DCB'; MUTED='#455B7B'; WHITE='#FFFFFF'
TEAL='#00876F'; WARM='#AD4E11'; VIOLET='#643CD2'; FOREST='#007857'
CONNECTION=((192,200),(255,200),(255,339),(318,339))

@lru_cache(None)
def font(z,f):
    return ImageFont.truetype(TYPE,round(z*S),index={'b':0,'d':2,'m':5}[f])

def label(x,y,t,z,f='d',color=INK,anchor='lm',maxw=None,spacing=0):
    face=font(z,f)
    if maxw and face.getlength(t)>maxw*S:
        face=font(z*maxw*S/face.getlength(t),f)
    if spacing:
        for ch in t:
            dr.text((x*S,y*S),ch,anchor=anchor,font=face,fill=color)
            x+=face.getlength(ch)/S+spacing
    else:
        dr.text((x*S,y*S),t,font=face,fill=color,anchor=anchor)

def xy(x,y):return round(x*S),round(y*S)
def bounds(x,y,w,h):return (*xy(x,y),*xy(x+w,y+h))
def box(x,y,w,h,r,col,edge=None,lw=1):
    dr.rounded_rectangle(bounds(x,y,w,h),round(r*S),col,edge,round(lw*S))
def oval(x,y,rx,ry,col):
    dr.ellipse(bounds(x-rx,y-ry,rx*2,ry*2),col)
def dot(x,y,r,col):oval(x,y,r,r,col)
def line(pts,col,width=1,cap=True):
    dr.line([xy(*p) for p in pts],col,round(width*S),joint='curve')
    if cap:
        for p in (pts[0],pts[-1]):dot(*p,width/2,col)
def poly(pts,col):dr.polygon([xy(*p) for p in pts],col)

def cubic(a,b,c,d,steps=96):
    p=np.asarray((a,b,c,d),dtype=float)
    u=np.linspace(0,1,steps)[:,None]
    return (p[0]*(1-u)**3+3*p[1]*u*(1-u)**2+3*p[2]*u**2*(1-u)+p[3]*u**3).tolist()

def rgb(h):return np.array([int(h[i:i+2],16) for i in [1,3,5]],dtype=np.float32)
def wash(x,y,w,h,a,b,r=0):
    width,height=xy(w,h)
    gradient=.68*np.linspace(0,1,height,dtype='f')[:,None,None]+.32*np.linspace(0,1,width,dtype='f')[None,:,None]
    plate=Image.fromarray(np.uint8(rgb(a)+(rgb(b)-rgb(a))*gradient+.5))
    mask=None
    if r:
        mask=Image.new('L',(width,height));ImageDraw.Draw(mask).rounded_rectangle((0,0,width-1,height-1),r*S,255)
    im.paste(plate,xy(x,y),mask)

FIELDS=[
    ('ENGLISCH',FOREST,('Paare finden','Verbinde die Wortpaare.'),('#E9FCF7','#B8EEDF')),
    ('DEUTSCH',WARM,('Wortarten','Markiere Verben und Adjektive.'),('#FFF5E3','#FFE0B5')),
    ('MATHEMATIK',BLUE,('Punkte setzen','Setze A (2 | 4) und B (5 | 1).'),('#F0F6FF','#D0E4FF')),
    ('MATHEMATIK',VIOLET,('Fläche berechnen','Wie groß ist das Rechteck?'),('#F4F2FF','#DAD5FF')),
    ('NATUR UND TECHNIK',FOREST,('Bäume und Hitze','Wie kühlen Bäume den Schulhof?'),('#E0F7FE','#AFF0D7')),
]

def base(j):
    global im,dr
    subject,col,(title,task),bg=FIELDS[j]
    im=Image.new('RGB',(510*S,630*S),WHITE);dr=ImageDraw.Draw(im)
    label(35,51,subject,20,'b',col,spacing=1.35)
    label(476,51,'%02d'%(j+1),24,'d','#687A98','rm')
    wash(28,94,454,353,*bg,24)
    label(33,507,title,46,'b',INK,maxw=448)
    label(35,566,task,26.5,'m',MUTED,maxw=442)

def pairs(connected):
    for x,y,t in [(59,200,'door'),(59,339,'book'),(318,200,'Buch'),(318,339,'Tür')]:
        box(x,y-37,133,81,18,'#A7DECF')
        box(x,y-40,133,80,18,WHITE)
        label(x+66.5,y,t,33,'d',INK,'mm')
    if connected:line(cubic(*CONNECTION),TEAL,7)
    for x,y,active in [(192,200,True),(192,339,False),(318,200,False),(318,339,True)]:
        dot(x,y,13,WHITE)
        dot(x,y,9,TEAL if active else '#64AD9F')
        if not active:dot(x,y,4.6,WHITE)

def deutsch():
    box(54,128,402,236,22,'#F1CA99')
    box(54,123,402,236,22,WHITE)
    # The two marker wipes echo the actual colours in Secure.
    def mark(x,y,w,color):
        poly([(x+3,y-28),(x+w-5,y-31),(x+w+2,y-25),(x+w-2,y+26),(x-2,y+29),(x-5,y+22)],color)
    mark(220,194,139,'#D6E8FF')
    mark(230,283,158,'#FFD5AA')
    label(93,193,'Der',42,'d')
    label(229,193,'flinke',42,'b','#144CA9')
    label(93,282,'Fuchs',42,'d')
    label(237,282,'springt',42,'b','#9C4210')
    label(389,282,'.',42,'d')
    for x,col,t in [(88,'#D65E18','Verben'),(253,'#2859CA','Adjektive')]:
        dot(x,406,9.5,col)
        label(x+19,406,t,23.5,'d',INK)

def graph():
    ox,oy,step=111,379,47
    right=ox+6*step;top=oy-5*step
    for i in range(7):
        x=ox+i*step
        line([(x,oy),(x,top)],'#ACCAED',1.65)
        label(x,oy+25,str(i),18.6,'d',MUTED,'mm')
    for j in range(6):
        y=oy-j*step
        line([(ox,y),(right,y)],'#ACCAED',1.65)
        if j:label(ox-24,y,str(j),18.6,'d',MUTED,'mm')
    line([(ox,top-12),(ox,oy),(right+13,oy)],INK,3.8)
    poly([(ox-7,top-10),(ox,top-24),(ox+7,top-10)],INK)
    poly([(right+10,oy-7),(right+24,oy),(right+10,oy+7)],INK)
    label(right+37,oy,'x',21,'d',INK,'mm')
    label(ox+20,top-17,'y',21,'d',INK,'mm')
    for tag,i,j,color,tc in [('A',2,4,BLUE,BLUE),('B',5,1,'#EC7725','#A54008')]:
        x=ox+i*step;y=oy-j*step
        dot(x,y,17,WHITE);dot(x,y,13,color)
        label(x+23,y-20,tag,29,'b',tc,'mm')

def area():
    x,y,step=76,148,37
    w,h=8*step,5*step
    wash(x,y,w,h,'#9886F6','#7054DC',2)
    for i in range(1,8):line([(x+i*step,y),(x+i*step,y+h)],'#C3B6FF',1.7)
    for j in range(1,5):line([(x,y+j*step),(x+w,y+j*step)],'#C3B6FF',1.7)
    box(x,y,w,h,2,None,'#5536BC',3)
    line([(x+1,y+h-17),(x+17,y+h-17),(x+17,y+h-1)],WHITE,3)
    # Dimension rulers stay outside the measured shape.
    col='#6141C7';offset=20
    a=y+h+offset
    line([(x,a),(x+w,a)],col,2)
    for xx in (x,x+w):line([(xx,a-6),(xx,a+6)],col,3)
    a=x+w+offset
    line([(a,y),(a,y+h)],col,2)
    for yy in (y,y+h):line([(a-6,yy),(a+6,yy)],col,3)
    label(x+w/2,y+h+58,'8 m',32,'b',INK,'mm')
    label(x+w+60,y+h/2,'5 m',28,'b',INK,'mm')

def tree():
    # Vector illustration, in the same palette as the diagrams. Cast shadow to the right.
    for r,col in [(63,'#EEF9E2'),(49,'#FFF6CF'),(37,'#FFB332')]:dot(381,189,r,col)
    for x,y,k in [(104,202,.7),(328,251,.83)]:
        for a,b,r in [(0,0,13),(15,-5,19),(36,0,13)]:dot(x+a*k,y+b*k,r*k,'#F5FFF9')
        box(x-11*k,y+1*k,60*k,11*k,5*k,'#F5FFF9')
    # A quiet schoolyard, slightly lower than the crown.
    box(262,303,143,69,2,'#9AD6CE')
    box(325,281,96,98,2,'#8CCAC3')
    box(320,278,107,9,2,'#66B6B1')
    for x in [340,368,396]:
        for y in [296,321]:box(x,y,13,14,1,'#E7FAEF')
    oval(261,377,182,32,'#8DD7AA')
    oval(292,379,124,14,'#5BB693')
    # Bench placed inside the darker pool.
    for x in [289,350]:line([(x,349),(x,377)],'#244B58',5)
    box(278,343,84,10,3,'#B76233')
    box(276,358,88,7,3,'#A1532B')
    # Layered foliage silhouette with a shaded pocket under the canopy.
    def leaf(cx,cy,rx,ry,angle,col):
        a=angle*pi/180
        u=np.linspace(-1,1,90);v=(1-u**2)**.88
        u=np.r_[u,u[::-1]]*rx;v=np.r_[v,-v[::-1]]*ry
        poly(list(zip(cx+u*cos(a)-v*sin(a),cy+u*sin(a)+v*cos(a))),col)
    for x,y,r,col in [(222,232,82,'#106851'),(178,242,73,'#147A58'),(263,230,62,'#12815B'),(198,199,70,'#188B60'),
                      (234,207,70,'#26A86E'),(149,236,47,'#27A368'),(276,223,44,'#4EB96F'),(199,195,55,'#37B976'),
                      (229,175,48,'#5BC57A'),(192,175,37,'#4ABE75'),(149,210,29,'#39B176'),(264,194,24,'#78CE78')]:
        dot(x,y,r,col)
    trunk='#744833';light='#A46139'
    poly([(190,377),(201,363),(206,263),(215,259),(224,364),(237,377)],trunk)
    poly([(210,264),(215,259),(224,364),(237,377),(216,374)],light)
    for a,b,w,col in [((212,322),(161,270),11,trunk),((210,299),(257,248),10,light),((210,280),(210,224),9,light),((208,268),(184,243),7,trunk),((246,260),(269,255),7,light)]:
        line([a,b],col,w)
    for x,y,w,h,a,col in [(161,272,19,7,28,'#115D4C'),(171,247,13,6,-65,'#156F4B'),(154,218,14,6,12,'#8FD97B'),(210,186,15,7,-54,'#A9E788'),
                            (258,221,17,7,-33,'#168A59'),(241,245,15,6,-78,'#136F4A'),(206,226,11,5,50,'#157C55'),(217,215,15,6,-32,'#158959'),
                            (129,250,13,6,-22,'#167650'),(283,239,14,5,37,'#ABE382'),(180,195,12,5,42,'#B4E88C'),
                            (117,336,13,5,47,'#269965'),(132,318,11,5,-58,'#269965')]:
        leaf(x,y,w,h,a,col)
    for x,y in [(143,373),(114,379),(256,387),(384,369)]:
        line([(x-5,y-6),(x,y),(x+5,y-10)],'#238F6F',2.8)

def export():
    OUTPUT.mkdir(parents=True,exist_ok=True)
    for j,draw,n in [(0,lambda:pairs(False),'0leer'),(0,lambda:pairs(True),'0'),(1,deutsch,'1'),(2,graph,'2'),(3,area,'3'),(4,tree,'4')]:
        base(j);draw()
        out=im.resize((1530,1890),Image.Resampling.LANCZOS)
        assert out.mode=='RGB'
        for side in ((0,0,1530,1),(0,1889,1530,1890),(0,0,1,1890),(1529,0,1530,1890)):
            assert out.crop(side).getextrema()==((255,255),)*3
        out.save(OUTPUT/('fach'+n+'.png'),compress_level=4)

if __name__=='__main__':export()
