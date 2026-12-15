"""Geräusche der Gartentafel. Alle Ereignisse und Zufallsfolgen sind reproduzierbar."""
from klang import *
rng=np.random.default_rng(42)
u=rng.uniform
s=stereo()
events=[]
def place(t,clip,what,dbfs,pan=0):
 events.append({'at_s':round(t,4),'label':what,'pan':round(pan,3),'peak_before_bus_dbfs':round(dbfs,1)})
 put(s,norm(clip),t,vol(dbfs),pan)
def flight(t,d,what,dbfs,panL,panR,lo=260,hi=2400):
 x=time(d)
 # Wind in grass and a soft passing cloth.
 base=bnoise(x,lo,hi)*np.sin(x*np.pi/d)**1.62
 hiss=bnoise(x,1950,9300)*np.sin(x*np.pi/d)**2
 z=norm(.85*base+.18*hiss)*vol(dbfs)
 p=panL+(panR-panL)*smooth(x/d)
 events.append({'at_s':round(t,3),'label':what,'pan':[panL,panR],'peak_before_bus_dbfs':dbfs})
 for j,fun in enumerate([np.cos,np.sin]):
  a=round(t*R);s[a:a+len(z),j]+=z*fun(np.pi/4*(1+p))
def bee(t,d,out=False):
 # A very short flutter, no stable oscillator or synthetic buzz.
 a=time(d)
 x=bnoise(a,680,3600)
 ph=np.cumsum(32+13*np.cos(tau*a/d)+5*np.sin(tau*(1.9*a/d)))
 x*=.43+.57*np.sin(ph*tau/R)**2
 x*=np.sin(np.pi*a/d)**1.7
 z=norm(x)*vol(-28 if out else -28.1)
 p=.93*np.sin(np.pi*(a/d-.5))
 events.append({'at_s':t,'label':'Flügelschlag zur Marke' if out else 'Vorbeiflug','pan':[-.9,.9]})
 for j,fun in enumerate([np.cos,np.sin]):
  i=round(t*R);s[i:i+len(z),j]+=z*fun(np.pi/4*(1+p))
def impact(f,d=.12,glass=.2,accent=.35,weight=.25):
 t=time(d)
 q=np.sin(tau*(f*t+.127*(1-np.exp(-t*149))))*np.exp(-5.4*t/d)
 q+=np.sin(tau*(f*1.52*t+.036))*np.exp(-9*t/d)*.52
 q+=np.sin(tau*f*3.029*t)*np.exp(-15*t/d)*glass
 q+=np.sin(tau*t*(176+u(-17,22)))*np.exp(-9*t/d)*weight
 q+=bnoise(t,1170,6450)*np.exp(-422*t)*accent
 return norm(q*env(t,.0009,.006))
def chirp(f,d=.185,up=1.,kind=0):
 t=time(d)
 freq=f*(1-.46*up*np.exp(-t/.016)+.023*np.sin(29*t))
 a=tau*np.cumsum(freq)/R
 wave=np.sin(a)+.21*np.sin(2*a+.065)+.13*np.sin(3.045*a+.19)*np.exp(-42*t)
 if kind==1:wave+=bnoise(t,3200,6750)*.061*np.exp(-42*t)
 if kind==2:wave*=.8+.2*np.sin(tau*t*19)
 return norm(wave*np.exp(-t*3.8/d)*env(t,.002,.023))
def scratch(d,lo=860,hi=7200):
 t=time(d)
 z=bnoise(t,lo,hi)*np.sin(t*np.pi/d)**.81
 a=np.interp(t,np.linspace(0,d,max(5,int(145*d))),rng.random(max(5,int(145*d))))
 return z*(.14+.92*a)
def skim(t,d,pan,step):
 # Four grain profiles. Each pass has a different object weight and a different sliding speed.
 f=[285,408,335,261][step]
 place(t,impact(f*.72,.122,.18,.42,.42),'Schiene · anlegen',-24+u(-1,.5),-.40)
 # Distinct friction surfaces, with inertia under the weight of the device.
 x=time(d);q=x/d
 v=np.sin(np.pi*q**[1.16,.71,1.26,.90][step])**[3.1,1.8,2.4,1.96][step]
 grain=np.cumsum([102,168,131,114][step]*v+47)/R
 dust=bnoise(x,151+step*79,[541,1168,2048,807][step])*[.282,.197,.16,.148][step]
 air=bnoise(x,[1310,2020,750,2500][step],[4520,8830,2970,7110][step])*.056
 wood=np.sin(tau*grain)*.031+.031*np.sin(tau*grain*1.94)+np.sin(tau*grain*2.82)*.02
 flow=(.75*dust+.96*air+wood)*v*(.83+.105*np.cos(x*[42,31,76,98][step])+.08*np.sin(x*52))
 for j,fun in enumerate([np.cos,np.sin]):
  a=round(t*R);z=norm(flow)*vol([-27.8,-28.3,-29.4,-28.8][step]);s[a:a+len(x),j]+=z*fun((1+(x/d-.5)*1.2)*np.pi/4)
 events.append({'at_s':t,'label':'Holzschiene · Fahrt '+str(step+1),'pan':[-.6,.6]})
 if step==0:
  for i,phase in enumerate([.33,.525,.66]):
   place(t+d*phase,impact(f*(1.16+.225*i),.062,.17,.22,.33),'Rolle '+str(i+1),-26.5+i,-.17+.19*i)
 elif step==1:
  flight(t+.25,.405,'Blatt im Fahrtwind',-30,-.46,.01,610,5630)
  place(t+.32,scratch(.152,2100,4680),'Stiftkontakt',-28,.04)
  place(t+d*.81,scratch(.105,475,1860),'Aufgestelltes Ohr',-34.4,.27)
 elif step==2:
  flight(t+.095,d*.475,'Übergang zum Glas',-29,-.61,.71,207,4709)
  for i,n in enumerate([69,74,78]):
   place(t+.33+i*.126,key(n,.29,'carillon'),'Spiegelung',-32.5+i,-.32+.25*i)
 else:
  place(t+d*.59,scratch(.174,1800,3900),'Deckfedern',-28.6,.3)
  place(t+d*.72,scratch(.130,2800,6400),'Flügelspitze',-34.9,.23)
 place(t+d*.62,scratch(.096,1900,7320),'Kontakt '+['Dickhaut','Pfote','Ärmel','Federkleid'][step],-31.8,.31)
 place(t+d*.75,impact(f,.085,.31,.26,.56),'Anschlag '+str(step+1),-20.2,.42)
 place(t+d*.77+.041,impact(f*1.78,.086,.36,.19,.53),'Nachklang am Holz',-29.4,.43)
def letters(t,w,positions,mech):
 for i,portion in enumerate(positions):
  freq=(770 if mech else 977)*u(.68,1.08)
  pan=(-.13+.27*portion) if not mech else -.23+.45*portion
  if mech:
   z=time(.095)
   rattle=bnoise(z,350,4810)*np.exp(-z*71)*env(z,.0005,.023)
   place(t+w*portion+.005,rattle,'Schlag an der Walze',u(-29,-25.1),pan)
  place(t+w*portion,impact(freq,u(.036,.068),.33,1.42 if mech else .44,.57),'Typenhebel' if mech else 'Tastenanschlag',u(-26,-21.5) if mech else u(-32,-26),pan)
  if mech:
   place(t+w*portion+u(.029,.05),impact(u(205,338),u(.069,.106),.19,1.12,.34),'Rückfeder',u(-32.8,-28.3),pan+.068)
def action(t,f,pan,name,strength=-21.8,bright=.45):
 place(t,impact(f,.105,bright,.24,.8),name,strength,pan)
 place(t+.018,impact(f*2.19,.09,.31,.15,.1),'Glaskante · '+name,strength-7.9,pan)
def page(t,pan,b):
 action(t,b,pan,'Weiter',-23.9)
 flight(t+.034,.30,'Seitenwechsel',-27,pan,-.46,320,2450)
 place(t+.082,scratch(.132,1540,4800),'Fingerkuppe',-34,.22)
def garden():
 # Sparse rustling and brief bird harmonics in the garden, retreating below the product demo.
 for t,d,p in [(0,2.1,-.82),(1.54,2.32,.81),(9.05,1.67,-.39),(12.62,1.81,.56),(20,2.84,.32),(24.1,2.28,-.48),(35,3.8,-.81)]:
  place(t,scratch(d,660,3930),'Laub im Licht',-46,p)
 for t,n,p,l in [(.041,'A6',-.72,-35),(.122,'F#6',-.70,-38),(1.718,'D6',.72,-38),(15.203,'C#6',.56,-40),(15.325,'A5',.36,-41),(37.29,'F#6',.61,-38),(37.41,'E6',.59,-39)]:
  place(t,chirp(hz(note(n)),.119,.36,2),'Gartenruf',l,p)
 bee(.43,.75);bee(38.1,1.226,True)
 flight(1.48,.475,'Auf die Crew',-25.3,-.48,.31,112,1690)
 letters(2.40,1.79,[0,.089,.147,.225,.314,.44,.49,.59,.78,.85,.981],True)
 place(4.163,scratch(.159,370,2300),'Wagenrücklauf',-29,.21)
 for i,(t,d) in enumerate([(4.35,1.18),(10.1,1.445),(16.,1.4),(30.15,1.65)]):skim(t,d,.4,i)
 letters(6.85,.742,[0,.109,.185,.294,.388,.45,.554,.674,.808,.903,1],False)
 action(8.36,550,.31,'Test erstellen',-20.4)
 for j,(t,a,n,p) in enumerate([(8.6,.214,'B4',-.3),(8.81,.207,'D5',.01),(9.025,.224,'F#5',.32)]):
  flight(t-.087,a,'Karte dreht auf',-28.8-j,-.41,p,210,2980)
  place(t,chirp(hz(note(n)),.17,.54,1),'Drei Fächer',-28+.55*j,p)
 action(12.52,662,.32,'Überarbeiten',-21.7)
 for j,at in enumerate([13.0,13.191,13.391,13.592,13.79,13.98]):
  n=['G4','A4','B4','D5','F#5','A5'][j]
  place(at,chirp(hz(note(n)),.151,.68,1),'Beet '+str(j+1),-28.8+1.5*np.sin(j),-.43+.161*j)
  place(at+.019,scratch(.129,2260,6550),'Keimblatt',-37.6,-.38+.157*j)
 action(15.58,382,.29,'Speichern',-22.1)
 place(15.612,key(note('A4'),.19,'carillon'),'Gespeichert',-28,.32)
 # Colour is indicated by two different textures. No hint on whether the selected word is right.
 for j,(at,n,p,t) in enumerate([(17.94,'G4',-.27,'Orange wählen'),(18.59,'B4',.16,'fliegt'),(19.24,'D5',-.12,'sammelt'),(19.99,'F#4',.2,'Blau wählen'),(20.60,'A4',-.22,'kleine'),(21.29,'E5',.26,'süßen')]):
  a=j%3==0
  action(at,hz(note(n))*.774,p,t,-22.7 if a else -24.46,.23)
  place(at+.012,key(note(n)+(-12 if a else 0),.132 if a else .065,'mallet'),t+' · Ton',-26.3 if a else -28.45,p)
  if not a:place(at+.01,scratch(.141+.022*(j%3),1217+j*108,6860),'Markierstrich',-29.2,p+.09)
 page(22.67,.43,418)
 for at,p,t,n in [(23.45,-.29,'A wählen','C#5'),(24.21,-.19,'Sonnenblume','D5'),(25.02,-.28,'B wählen','F#4'),(25.78,.37,'Erdbeere','A4')]:
  sel='wählen' in t
  action(at,hz(note(n)),p,t,-22.5,.36)
  if sel:place(at+.012,scratch(.083),'Auswahl',-30,p)
  else:
   place(at+.011,chirp(hz(note(n)),.273,.25,1),'Wurzel',-25,p)
   place(at+.029,scratch(.244,1730,8820),'Stiel',-29.3,p)
   place(at+.16,key(note(n)+7,.256,'carillon'),'Blüte',-29.85,p+.05)
 page(26.75,.41,460)
 letters(28.0,.431,[0,.236,.475,.628,.961],False)
 action(29.8,392,.31,'Abgabe',-20.4)
 place(29.857,key(69,.19,'carillon'),'Brief liegt vor',-29,.31)
 for i,(t,n,p) in enumerate([(32.67,'B4',-.31),(33.65,'D5',.09),(34.60,'E5',-.18)]):
  place(t-.022,scratch(.152,1240+i*430,4870),'Feder auf Papier',-26.7+i,p)
  place(t+.038,impact(hz(note(n))*.637,.096,.136,.559,.66),'Kriterium '+str(i+1),-24.8,p)
  if i==2:place(t+.067,chirp(hz(note(n)),.239,.37),'Punktvorschlag',-29,p)
 action(36.36,486,.28,'Lehrkraft bestätigt',-19.9,.51)
 place(36.403,key(69,.48,'carillon'),'Freigabe',-26,.31)
 flight(36.78,.621,'Öffnung auf die Gruppe',-23,.43,-.46,139,2200)
 # The final D/F-sharp/A figure passes from left to right with the bee.
 for t,n,p in [(37.078,'A4',-.37),(37.198,'D5',.08),(37.343,'F#5',.37)]:
  place(t,key(note(n),.63,'carillon'),'Signet',-27.4,p)
 x=hall(EQ(s,low=52,high=16000),.44,.09)
 write('geraeusche.wav',x)
 events.sort(key=lambda i:i['at_s'])
 (root/'akzente.json').write_text(json.dumps(events,ensure_ascii=False,indent=2))
 print('Atelier',len(events),'Ereignisse',loud(x),'LUFS',db(peak(x)),'dBFS')
if __name__=='__main__':garden()
