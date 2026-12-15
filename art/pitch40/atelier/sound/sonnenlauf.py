"""Sonnenlauf. Fünfzehn ausgeschriebene Takte in D, 90 BPM, 4/4."""
from klang import *
rng=np.random.default_rng(19700218)
u=rng.uniform
BR=8/3
class Part:
 def __init__(self):self.x=stereo()
 def at(self,x,bar,beat,level,p=0.,drift=.005):
  # Every other semiquaver is slightly late. The instruments enter on different edges of the beat.
  dt=.0163*(round(beat)%2)
  put(self.x,x,BR*(bar+beat/16.)+dt+u(-drift,drift),level,p)
def ns(s):return [note(i) for i in s.split()]
def score():
 G,H,P,B,D,S,L,E,T,RV=(Part() for _ in range(10))
 # Upper structures are voiced so the top notes form a countermelody.
 harmony=[
 [(0,'F#3 A3 C#4 E4',6),(9,'A3 B3 D4 E4',6)],
 [(0,'E3 F#3 A3 C#4',8),(10,'E3 G#3 B3 C#4',4)],
 [(0,'D3 F#3 A3 C#4',8),(9,'D3 A3 C#4 E4',5)],
 [(0,'D3 F#3 A3 B3',5),(7,'D3 G#3 B3 F#4',6),(14,'C#3 F#3 A3 D4',2)],
 [(0,'B3 D4 E4 A4',6),(8,'A#3 D4 E4 G#4',7)],
 [(0,'A3 C#4 D4 F#4',7),(8,'G3 B3 D4 E4',4),(12,'G3 B3 C#4 E4',3)],
 [(0,'G3 B3 D4 F#4',8),(9,'A3 B3 D4 E4',5)],
 [(0,'A3 D4 E4 F#4',6),(7,'A3 C#4 E4 G4',7)],
 [(0,'G3 B3 D4 F#4',5),(6,'G3 B3 C#4 F#4',7),(14,'E3 G3 C#4 E4',2)],
 [(0,'F#3 A3 D4 E4',7),(9,'F#3 A3 C#4 E4',5)],
 [(0,'G#3 B3 D4 F#4',6),(7,'G3 B3 D4 F#4',4),(11,'G3 C#4 E4 F#4',4)],
 [(0,'F#3 A3 C#4 E4',7),(8,'E3 A3 B3 C#4',5)],
 [(0,'B3 D4 F#4 A4',7),(8,'Bb3 D4 E4 A4',6)],
 [(0,'G3 B3 D4 E4',8),(9,'G3 B3 C#4 F#4',6)],
 [(0,'F#3 A3 D4 E4 B4',8),(8,'A3 D4 E4 F#4',5)]]
 guitarScore=[
 [(0,2.7,.76),(5,.58,.34),(7,1,.62),(11,3.8,.65)],
 [(2,1.3,.65),(6,.51,.49),(9,2.5,.57),(14,1.31,.61)],
 [(0,1.33,.81),(3,.83,.49),(6,2.3,.67),(11,.9,.42),(14,1.08,.72)],
 [(0,1.69,.55),(4,.55,.42),(7,1.7,.71),(10,1,.61),(12,.6,.51)],
 [(1,2.1,.58),(5,.65,.42),(8,3.1,.74),(13,1.3,.46)],
 [(0,1.5,.69),(2.5,.49,.33),(6,.43,.63),(10,1,.57),(14,1.2,.73)],
 [(0,2,.75),(3,1,.43),(6,2,.79),(9,.6,.56),(11,1.3,.71),(14,1.31,.54)],
 [(2,1.76,.74),(6,.89,.53),(7.5,2,.47),(10,.6,.63),(13,2.11,.75)],
 [(0,2.31,.74),(5,.54,.39),(7,1.7,.82),(11,.53,.52),(14,1.32,.68)],
 [(1.5,.85,.58),(3,2.2,.67),(7,.5,.5),(9,2.5,.74),(12.5,.7,.57),(15,.41,.38)],
 [(0,2.4,.74),(4,.8,.42),(7,1.1,.77),(10,1.3,.62),(12,2.24,.57)],
 [(1,3.6,.59),(7,1.4,.41),(10,2.5,.48)],
 [(0,2.4,.75),(3,.65,.38),(6,1.1,.65),(9,2.2,.62),(14,1.7,.53)],
 [(0,3.7,.66),(6,1.1,.53),(9,.94,.64),(11,.72,.69),(13,1.,.72)],
 [(0,6.7,.93),(8,3.9,.45)]]
 for i,row in enumerate(harmony):
  for a,h,d in row:
   chord=ns(h)
   for j,n in enumerate(chord):
    P.at(key(n+u(-.04,.04),d/6),i,a+j*.037,.075*u(.84,1.08),-.12+.11*j)
    if i in (0,1,6,9,10,12,13,14):
     # Air and bowed overtones. No free-running oscillator or copied chord.
     t=time(d/6+.19);pitch=hz(n+u(-.05,.05))
     v=tau*pitch*t+.085*np.sin(t*u(18,30))
     q=(np.sin(v)+.21*np.sin(2*v)+.095*np.sin(3*v))*env(t,.22,.29)
     P.at(q,i,a,.022,(-1)**j*.59)
  for a,d,v in guitarScore[i]:
   chord=ns([h for p,h,l in row if p<=a+.01][-1])
   if (i+a)%3>1:chord=chord[::-1]
   if d<1.01: chord=chord[:3]
   for j,n in enumerate(chord):
    isM=d<1.41
    G.at(guitar(n,d/6,.93 if isM else .15,pick=u(.13,.239),det=u(-.046,.026)),i,a+.051*j,.19*v*u(.81,1.03),-.39+.043*j,.0026)
    if j%2==1 or (not isM and v>.56):
     H.at(guitar(n+0.022,d/6,.62 if isM else .29,pick=u(.09,.18),det=u(-.022,.055)),i,a+.059*j+.097,.116*v*u(.8,1.01),.68-.038*j,.004)
  # Wide steel echo with a different voicing. In the B section the pick plays the backbeat.
  for a,d,v in guitarScore[i]:
   chord=ns([h for p,h,l in row if p<=a+.01][-1])
   if (i+a)%4>1:chord=chord[::-1]
   if i in (0,1,11,14) and a!=0:continue
   if i in (4,5):chord=chord[1:3]
   for j,n in enumerate(chord):
    octave=12 if n<59 or (j%3==0 and n<=62) else 0
    T.at(silk(n+octave,d/6,pick=u(.082,.188),det=u(-.06,.08)),i,a+.045*j-.026,.137*v*u(.74,1.08),.53+.053*j,.0032)
    if a<11:
     T.at(silk(n+octave,d/8,pick=u(.095,.197),det=u(-.054,.05)),i,a+.07*j+.076,.095*v*u(.72,1.05),-.68-.04*j,.0046)
  # Palm noises between the strums
  for a in range(1,16,2):
   if i in (0,11,14) or min(abs(a-t[0]) for t in guitarScore[i])<.9 or rng.random()>.52:continue
   t=time(.074)
   ghost=bnoise(t,915,3575)*np.exp(-62*t)*env(t,.002,.025)
   H.at(norm(ghost+guitar(55,.028,.94)[:len(t)]*.58),i,a,u(.028,.057),u(.32,.54))
 # Time in sixteenths. Each vertical slash marks a legato slide to the next pitch.
 bassScore=[
 '0D2:5 7A2:1 10B1:2 14D2:1',
 '0C#2:4 6A1:2 9E2:1 12C#2:2/B1',
 '0B1:3.5 5F#2:1 7A2:1 10B2:1.75 13A2:1 15F#2:1',
 '0E2:5 7B1:1.36 10E2:1.1 12F#2:1.5/G2',
 '0G1:4.7 5D2:1 8F#1:4 14A#1:1.7/B1',
 '0B1:2.4 3D2:1 6F#2:1 8A1:2 11A2:1 14A1:1/G1',
 '0G1:3 3.5D2:1 6G2:1.7 9F#2:1 11D2:1 13B1:.9 15A1:.65',
 '0F#1:4 6A1:1.32 8D2:1 10A2:1.5 13F#2:1.51',
 '0E2:3.11 4B1:1.08 6A1:2.67 10E2:1.4 13A1:1.4/B1',
 '0B1:2.5 3F#2:1 6B2:1.4 9A2:1.3 11F#2:.7 14B1:1.7',
 '0E2:3 5B1:1 7A1:3 10E2:1 13C#2:2/D2',
 '0D2:5 7A1:1 9C#2:3.4 14E2:1',
 '0G1:3.5 6D2:1.4 8G1:3 12Bb1:1.4 14E2:1',
 '0A1:4.45 6E2:1 9A1:2.1 12B1:1 13C#2:.83 14E2:1/D2',
 '0D2:7 8A1:1 10D2:3']
 import re
 for i,row in enumerate(bassScore):
  for token in row.split():
   g=re.fullmatch(r'([.\d]+)([^:]+):([.\d]+)(?:/(.+))?',token)
   j,n,d,k=g.groups();j=float(j);d=float(d)
   level=.248 if d>2 else .16
   if i in [0,1,11,14]:level*=.84
   B.at(bass(note(n),d/6-.018,note(k) if k else None,d<.9),i,j+.04,u(.88,1.05)*level,0,.002)
 # Groove arranged to alternate solid downbeats with spaces for tactile Foley.
 beatmap=[
 ([0,10],[12],[3,6,7,10,14]),
 ([0,7,10],[4,12],[0,2,5,6,8,10,14]),
 ([0,6,9,14],[4,12],[0,2,3,6,8,10,13,14]),
 ([0,7,10],[4,11.9],[0,2,6,7,8,10,12,14,15]),
 ([0,8,14],[4,12],[2,4,6,10,13]),
 ([0,3,8,11],[4,12],[0,2,3,4,6,8,10,11,14]),
 ([0,6,9,14],[4,12],[0,2,4,6,7,8,10,12,13,14]),
 ([0,7,10,13],[4,12],[0,2,4,5,6,8,10,12,14,15]),
 ([0,3,6,10],[4,12],[0,2,3,4,6,8,10,11,14]),
 ([0,6,9,11],[4,12],[0,2,4,6,7,8,10,12,14]),
 ([0,7,10],[4,12],[0,2,4,5,6,8,10,12,13]),
 ([0,9],[],[2,6,10]),
 ([0,6,10],[4,12],[0,2,5,8,10,14]),
 ([0,6,9,13],[4,12],[0,2,6,7,8,10,12]),
 ([0,10],[],[2,6])]
 for i,(k,c,h) in enumerate(beatmap):
  for a in k:D.at(kick(a),i,a,.30*(1 if not a else u(.66,.93)),0,.002)
  for a in c:
   if i in (0,4,8,12):
    S.at(rim(71+u(-.43,.44)),i,a+.056,.096,-.13)
    S.at(shaker(),i,a+.104,.068,.25)
   else:
    D.at(clap(u(.53,.98)),i,a+.057,u(.152,.199),-.026)
    S.at(clap(.073),i,a+.106,.094,u(-.57,.58))
    if i in (3,6,9,10,13):S.at(clap(.21),i,a+.17,.061,-.53)
  if i in (2,6,9,13,14):RV.at(swish(699,.982),i,0,u(.064,.098),.57)
  if i in (1,5,8,11,13):RV.at(swish(580,.473)[::-1],i,13.07,u(.048,.078),-.67)
  for j,a in enumerate(h):
   loose=(a==14 and i in [1,3,5,7,8,10]) or (i==13 and a==12)
   S.at(hat(loose),i,a+.056,(.048 if a%2 else .073)*u(.75,1.2),u(-.39,-.23))
  for a in (list(range(16)) if i in [2,3,6,7,8,9,10,12,13] else [2,6,10,14] if i in (1,5) else []):
   S.at(shaker(),i,a-.056,u(.04,.067)*([.7,.56,1,.39][a%4]),.36+u(-.055,.16))
  if i in [1,2,4,6,8,10,12,13]:
   for a in ([3,7,9,15] if i%2 else [5,11,14]):
    S.at(rim(69+u(-1.6,2)),i,a+.021,u(.032,.066),u(-.31,.37))
 # Anacrusis, motif, replies and resolving mnemonic. A few bars are left empty.
 melody=[
 '0A4:1.6 2D5:1.9 5E5:1.3 7F#5:2 12B4:1.5',
 '2A4:2.4 9E4:1 10F#4:1 12C#5:1.9',
 '0B4:2 3F#4:1 11D4:1.9',
 '8G#4:1 10B4:1 13F#5:1 14E5:1',
 '0D5:3.4 10A#4:1 13C#5:1.6',
 '0B4:2.7 6A4:1.2 12C#5:1 14B4:1.4',
 '0A4:1.81 2D5:1.2 5E5:.95 7F#5:2 12D5:1 14A4:1',
 '2B4:1.7 5A4:1.02 9F#4:1.32 11A4:1 14E4:1.74',
 '0G4:1.5 3B4:1.2 6C#5:1 9E5:2.5 14A4:.84',
 '0F#5:1.8 3D5:1.26 6E5:1.16 10B4:1.87 13F#4:1.86',
 '0G#4:1.5 3B4:1.56 7C#5:1 10B4:1.22 12A4:1.85',
 '0F#4:2.8 10E4:2.13',
 '0B4:2 3A4:1 9G4:1.15 11F4:1 13E4:2',
 '0D4:2.56 5E4:1.7 9A4:1.32 11B4:1 13C#5:1.22',
 '0D5:3.1 5A4:1.8 8E5:1.3 10F#5:2.7']
 for i,row in enumerate(melody):
  for pos,token in enumerate(row.split()):
   if i in (1,2,4,5,7,10,11,12) and pos in (0,2):continue
   if i==8 and pos in [1,2,4]:continue
   j,n,d=re.match(r'([.\d]+)([^:]+):([.\d]+)',token).groups();j=float(j);d=float(d)/6
   a=note(n);level=[.78,.5,.4,.52,.45,.55,.92,.79,.78,.85,.72,.43,.53,.82,.93][i]*u(.84,1.07)
   p=.12+.09*np.sin(j)
   if i in (0,5,6,8,9,10,12,13,14):
    L.at(silk(a,d+.122,.174,u(-.04,.04)),i,j+.081,.115*level,-.22)
    if pos%3==1:L.at(silk(a-12,d+.081,.165,u(-.04,.04)),i,j+.161,.088*level,.31)
   L.at(guitar(a,d,.22,.23,u(-.03,.02)),i,j+.032,.101*level,p)
   L.at(key(a,d,'mallet'),i,j+.073,.039*level,-.16)
   if (i in [0,6,9,14] and pos in [0,3]) or i in [3,8] and pos==3:
    E.at(key(a,.54,'carillon'),i,j+.081,.050*level,-.37)
    E.at(key(a+12,.57,'carillon'),i,j+.141,.022*level,.46)
 # Bells re-enter in the opposite ear, slightly duller each time.
 bell=E.x+.19*np.roll(E.x[:,::-1],round(R*.326),axis=0)
 wood=EQ(G.x+H.x,low=148,high=9560,peaks=[(329,.47,-2.4),(2020,.85,-2.)])
 melodic=EQ(L.x,low=231,high=7550,peaks=[(675,.58,-1.7)])
 box=hall(wood+melodic+P.x*.83,.74,.145)
 box+=hall(bell,1.21,.192)
 drums=EQ(D.x,low=35,high=16000,peaks=[(241,.5,-1.5)])+hall(S.x,.48,.082)
 picked=hall(EQ(T.x,low=209,high=13600,peaks=[(3400,1.,-2.8)]),.89,.216)
 box=stereo_open(box,1.31)
 lift=curve([(0,1),(21.54,1),(22.58,.91),(22.79,.138),(23.89,.16),(23.98,1.04),(26.53,1.0),(26.89,.63),(27.1,.94),(28.13,.77),(29.2,.95),(30.0,1),(40,1)])[:,None]
 drop=curve([(0,1),(22.49,1),(22.89,.36),(23.91,.54),(24.13,1.0),(40,1)])[:,None]
 combined=box*(.48+.52*drop)+.93*EQ(B.x,low=34,high=4700)*lift+drums*lift+1.12*picked*(.66+.34*drop)+hall(RV.x,.93,.35)
 combined*=curve([(0,.85),(1.2,.73),(5.15,.84),(5.4,.97),(10.2,1),(10.7,.83),(14.6,.87),(16.0,1),(27.5,1.03),(29.2,.8),(31.95,.93),(35.2,1),(37.4,.94),(38.7,.84),(39.28,.6),(39.8,0),(40,0)])[:,None]
 return combined
if __name__=='__main__':
 x=score();x*=vol(-1.8-db(peak(x)))
 write('musik.wav',x)
 print('Musik',loud(x),'LUFS',db(peak(x)),'dBFS')
