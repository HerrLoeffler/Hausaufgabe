import json
chapters=[1,51,132,168,304,348,481,523,691,811,906,955,1111,1201]
names=['Coco begrüßt','Die Crew','Von Coco zu Remy','Remy entwirft','Von Remy zu Emmi','Emmi präzisiert','An die Klasse','Wortarten','Pflanzplan','Wasserbedarf','Abgabe','Wilma und die Lehrkraft','Zurück zu Martin']
for n,i in enumerate(chapters[:-1]):s.timeline_markers.new(names[n],frame=i)
def k(o,f,pos=None,rot=None,size=None):key(o,(f-1)/30,pos,rot,size)
def moves(o,table):
 for f,x,y,z,rx,ry,rz,*a in table:k(o,f,(x,y,z),(rx,ry,rz),*a)
 return o
def visible(o,start,end):
 if start>1:
  k(o,start-1,(120,0,0));k(o,start,(0,0,0))
 if end<1200:
  k(o,end,(0,0,0));k(o,end+1,(120,0,0))
 return o
def window(p,n,start,end=1200):
 return visible(group(n,p),start,end)
def sprite(p,n,x,y,w,h,top=1,last=1200,z=.018,rd=.02):
 b=window(p,n,top,last)
 tex=n+'.png' if n else None
 return panel(b,tex,w/100,h/100,rd,(x/100,y/100,z),name=n)
def paper(p,n,x,y,w,h,top=1,last=1200,z=.012,rd=.02):
 return sprite(p,n,x-340,233-y,w,h,top,last,z,rd)
def moveIn(o,f,d=7,dx=0,dy=-.15,amount=.1):
 v=o.location.copy()
 for t,h,sc in [(f,1,.00001),(f+d,.05,1+amount),(f+d+4,0,1)]:
  k(o,t,(v.x+dx*h,v.y+dy*h,v.z),size=sc)
def pointer(p,x,y,f,h=1.):
 a=group('Entscheidung',window(p,'Klick',f-17,f+10))
 def shape(j,z,c,dx=0,dy=0):
  a0=[(0,0),(.04,-.359),(.13,-.27),(.203,-.402),(.269,-.364),(.191,-.236),(.317,-.211)]
  mesh('Mauszeiger',[(dx+u*j,dy+v*j,z) for u,v in a0],[(0,1,2),(2,3,4,5),(0,2,5),(0,5,6)],c,a)
 shape(1.09,0,'#506389',-.006,-.013);shape(1.064,.003,'#FFFFFF');shape(.812,.007,'#122044',.026,-.047)
 for dt,dx,dy,k0 in [(-17,1.3,-1.03,.01),(-13,.78,-.62,.92),(-5,.14,-.07,1.08),(0,0,0,.79),(4,.035,-.03,.95),(10,.25,-.2,.001)]:
  k(a,f+dt,(x+dx,y+dy,.11),size=h*k0)
def press(p,x,y,ww,hh,txt,txt2,at,start=1,stop=1200,mouse=True):
 a=group(txt,window(p,'Aktion',start,stop),(x,y,.04))
 rad=.122
 panel(a,None,ww,hh,rad,(0,-.026,0),'#174e43','Tastenkante')
 panel(window(a,txt,1,at if txt2 else 1200),txt+'.png',ww,hh,rad,(0,0,.011))
 if txt2:panel(window(a,txt2,at+1,1200),txt2+'.png',ww,hh,rad,(0,0,.012))
 for off,dz,q in [(-14,.03,1),(-5,.045,1.034),(0,.03,.952),(4,.041,1.018),(9,.03,1)]:k(a,at+off,(x,y,dz),size=q)
 if mouse:pointer(p,x+ww*.32,y-.04,at)
 return a
def glyph(p,t,w,x,y,col='#FFFFFF',weight='Bold',depth=.02):
 o=lettering(p,t,w,col,weight,depth=depth)
 o.location=(x,y,.012)
 return o
def label(p,x,y,W,F):
 a=group('Wortmarke',p)
 d=W*.18
 ico=group('Signet',a,(-W*.5+d*.5,0,0))
 edge(ico,d,d,d*.20,[(-.007,-.002,'#FFFFFF',.05),(.022,-.025,'#B7CDF8',.5),(.02,-.102,'#6B80D3',.86),(.00,-.125,'#3941B8',.67)])
 panel(ico,'mark.png',d,d,d*.20)
 title=glyph(a,'GradeCrew',W*.767,-W*.267,0)
 moves(ico,[(F,-W*.5+.5*d,0,.19,1,-17,3,.94),(F+13,-W*.5+.5*d,0,0,0,6,-3,1.045),(F+23,-W*.5+.5*d,0,0,0,0,0,1)])
 a.location=(x,y,.15)
 return a
