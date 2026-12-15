"""Lid per eye. Upper and lower curved surfaces travel separately around the eyeball."""
FACES={
'coco':[(543,424,68,59,'#faeee0',-8),(821,369,57,59,'#fff2e5',-10)],
'remy':[(604,450,67,67,'#9cc0f6',-8),(862,403,51,70,'#a8c8f7',-9)],
'emmi':[(516,424,55,54,'#ed631a',12),(711,492,58,57,'#ef671b',16)],
'wilma':[(411,471,92,85,'#ffe9d0',11),(709,545,91,88,'#ffe7cc',13)]}
def lid(parent,n,j,pt,U,rx,ry,col,ang,ekeys,ticks):
 # Follow the same additive joint transforms that influence the eye socket.
 if not ticks:return
 holder=group(n+' | Lid '+('links' if j==0 else 'rechts'),parent)
 def val(track,f):
  if f<=track[0][0]:return track[0][1]
  for (i,u),(t,v) in zip(track,track[1:]):
   if f<=t:
    q=(f-i)/max(1,t-i);return u+(v-u)*q*q*(3-2*q)
  return track[-1][1]
 for mid,wink in ticks:
  for f in range(mid-6,mid+11):
   place=pt+sum(vec*val(track,f) for vec,track in ekeys)
   k(holder,f,place+np.array([0,0,14*U]),(0,0,-ang),1 if mid-5<=f<=mid+(9 if wink else 6) else .00001)
 # Curve dark lash runs along the moving rim. The pupil remains full-size under both sails.
 for top in [1,-1]:
  V=[];D=[];Q=[];colors=[]
  steps=29; bands=[0,.18,.38,.58,.76,.815,.911,1] if top==1 else [0,.28,.59,.9,1]
  for i in range(steps):
   u=i/(steps-1)*2-1;d=sqrt(max(0,1-u*u))
   for l,b in enumerate(bands):
    q=len(V);start=top*ry*d
    end=-ry*(.10+.17*(1-u*u))*d
    y=start+(end-start)*b
    z=(4.5*d+(4.1 if top>0 else 0)+3*b)*U
    V.append((u*rx*U,start*U,z));D.append((u*rx*U,y*U,z))
    shade=.96+.055*d-.025*u-.02*b
    colors.append(tuple(v*shade for v in rgb(col)) if top<0 or l<len(bands)-2 else rgb('#301d22'))
    if i and l:Q.append((q-1-len(bands),q-len(bands),q,q-1))
  o=mesh('Oberlid • Wimper' if top>0 else 'Unterlid',V,Q,col,holder,colors=colors)
  o.shape_key_add(name='Offen')
  keyL=o.shape_key_add(name='Lidschluss')
  keyL.data.foreach_set('co',np.asarray(D,dtype='f').ravel())
  for mid,wink in ticks:
   for dt,value in [(-5,0),(-3,.26),(-1,.98),(0,1),(3 if wink else 1,1),(6 if wink else 4,.24),(9 if wink else 6,0)]:
    keyL.value=value;keyL.keyframe_insert(data_path='value',frame=mid+dt+(1 if top<0 and dt==-3 else 0))
