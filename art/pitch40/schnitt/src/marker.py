def tool(p,red):
 # Oriented along local Y, the contact surface is at the origin.
 a=group('Korrekturstift' if red else 'Filzschreiber',p)
 C='#e12b34' if red else '#f67a1b'
 if red:
  profile=[(0,.007,'#132747'),(.089,.035,'#2b1d32'),(.091,.036,'#e6b360'),(.31,.095,'#ffdea4'),(.312,.096,'#e43239'),(1.94,.096,'#cc1724'),(1.942,.099,'#a9b5b4'),(1.968,.1,'#D6EEE9'),(2.07,.096,'#8293ac'),(2.113,.098,'#BCCFDF'),(2.119,.09,'#f95969'),(2.23,.089,'#ef4d54'),(2.265,.065,'#f47c73'),(2.267,.001,'#fc7366')]
 else:
  profile=[(0,.012,'#fa7f17'),(.052,.065,'#fa7b14'),(.177,.065,'#d7560c'),(.18,.108,'#e96d12'),(.209,.12,C),(.452,.12,C),(.454,.124,'#fffdf7'),(.56,.126,'#ffffff'),(1.61,.126,'#fffef9'),(1.62,.128,'#f9761a'),(2.00,.126,C),(2.035,.10,'#fc9236'),(2.037,.001,C)]
 N=28 if not red else 10
 v=[];faces=[];cols=[]
 for j,(y,r,c) in enumerate(profile):
  for i in range(N):
   phi=2*pi*i/N
   v.append((r*cos(phi),y,r*sin(phi)))
   g=.73-.2*cos(phi)+.184*sin(phi)
   hi=.34*max(0,cos(phi-2.21))**16+.29*max(0,cos(phi-.37))**16
   cols.append(tuple(min(1,g*u+hi) for u in rgb(c)))
   if j:
    k=(j-1)*N+i;l=(j-1)*N+(i+1)%N
    faces.append((k,k+N,l+N,l))
 mesh('Lack',v,faces,C,a,colors=cols)
 return a
