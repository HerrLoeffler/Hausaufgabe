"""Close rim, folded paper, typewriter, felt and stylus. No samples, no voice surrogates."""
from palette import *
plan=json.load(open('cues.json'))
y=zeros()
for e in plan['fx']:
    k=e['old']
    if k==5:continue
    g=np.random.default_rng(67640+({1091:561,895:842}.get(k,k)))
    d=(e['end']-e['start']+1)/30
    t=tline(d);l=len(t);u=t/d
    x=np.zeros_like(t);p=e['pan']
    def air(lo,hi):return band(g,l,lo,hi,.36)
    def bump(start,width):
        return np.exp(-.5*((u-start)/width)**2)
    def bed(a,b,c,r=.013):
        return fade((u-a)/r)*fade((b-u)/c)
    def thud(at,level,bases=(121,182,285,381),dec=45,noisy=.2,att=.002,top=2400):
        v=np.maximum(t-at,0);gain=fade(v/att)*level
        for j,f in enumerate(bases):
            ph=TAU*f*v*(1+0.039*np.exp(-v*110)) + g.uniform(-1,1)
            x[:]+=gain*(.74**j)*np.sin(ph)*np.exp(-dec*(1+.25*j)*v)
        x[:]+=gain*air(bases[0],top)*noisy*np.exp(-dec*2*v)
    def paper(s,w,vol=1,thin=.4):
        tex=.60+.27*air(20,86)+.085*air(120,287)
        edge=air(720,5500)*thin+.52*air(220,1620)+.29*air(120,451)
        x[:]+=vol*bump(s,w)*edge*tex
    def pen(s,w,vol=1):
        texture=(.65+.19*air(24,60)+.14*air(250,706))*air(1630,8700)
        x[:]+=vol*bump(s,w)*(.20*air(500,1800)+.40*texture+.081*air(350,900))
    def whoosh(s,w,vol):
        x[:]+=vol*bump(s,w)*(.65*air(72,235)+.31*air(156,540)+.1*air(320,1300))
        paper(s+.013,.43*w,.24,.14)
    def glass(full=1):
        thud(.001,.81,(462,743,1530,2703),102,.73,.0006,6940)
        thud(.0014,.49*full,(202,325,530),61,.14,.0012,2750)
        thud(.003,.41,(903,1641,2677),85,.45,.0012,5000)
    if k in [42,428]:
        x=bump(.37,.19)*(.13*air(1100,4400)+.43*air(300,830)+.05*air(150,480))*(1+.24*air(25,84))
    if k==67:
        paper(.2,.061,.9);paper(.45,.16,.32);thud(.019,.48,(309,647,782),74)
    if k in [76,157,579,931]:
        paper(.46,.22,.73,.081);paper(.62,.10,.39,.45)
        if k==157:thud(.019,.44,(140,268,320),25);x*=.73+.24*sine(31,t)
        if k==931:thud(.67*d,.67,(102,191,376),34)
    if k in [103,265,391,1111]:
        whoosh({103:.62,265:.48,391:.51,1111:.39}[k],.149,1)
        if k==391:x*=fade((d-2/30-t)/.11)
        if k==103:p=.04+.40*fade(u)
        if k==1111:
            p=-.26+.26*fade(u*1.52)
            x*=fade((.92-u)/.2)
            thud(.47*d,.26,(122,301,501),25)
    if k==121:
        whoosh(.18,.24,.61)
    if k==127:
        paper(.21,.105,.27)
        thud(.007,1,(102,178,251),27,.22,.005)
    if k==148:thud(.011,.85,(98,228,319,549),31,.11,.008)
    if k in [181,188,232]:
        thud(.0003,1.08,(673,957,1742,2734),121,.95,.00075,7430)
        thud(.0071,1,(154,302,542,713,1055,1433),31,.52,.0016,3890)
        thud(.0158,.5,(184,673,932,1286),52,.67,.0011,4100)
        thud(.093 if k==232 else .053,.44,(341,712,1215,1631),65,.52,.002)
        if k==232:
            thud(.014,.83,(114,195,388,573),21,.39,.002)
            x+=.12*sine(1611,t)*np.exp(-21*t) + .09*sine(3122,t)*np.exp(-17*t)
    if k==196:thud(.001,.46,(103,243,430,611),28,.19,.007);thud(.021,.18,(921,1131,1590),62,.4)
    if k in [245,255,278,299,361]:
        if k==245:paper(.27,.16,.65,.14);thud(.01,.9,(123,234,345),26,.12,.011)
        if k==255:paper(.23,.18,.8);paper(.61,.13,.31,.22)
        if k==278:paper(.22,.09,.62);paper(.48,.11,.8);thud(.17,.48,(198,345,527),43)
        if k==299:paper(.32,.08,.51);thud(.03,.62,(255,359,517),63)
        if k==361:
            p=.14-.46*u
            for z in [.17,.44,.72]:paper(z,.118,.3,.11);whoosh(z,.16,.55)
    if k==315:thud(.008,.94,(211,482,665),67,.48);paper(.26,.11,.41)
    if k==340:pen(.46,.16);p=(u-.5)*.24
    if k==409:thud(.002,1,(171,275,593,829),32,.4);paper(.17,.074,.4);pen(.23,.10,.44)
    if k==467:pen(.26,.106);paper(.32,.12,.18,.53)
    if k==491:
        pen(.34,.21);pen(.68,.12,.52);thud(.014,.19,(288,397,731),43)
        p=-.31+.46*fade(u)
    if k==518:thud(.011,1,(164,227,355,634),26,.29,.003);thud(.021,.31,(198,265,419),53)
    if k in [561,1091]:thud(.001,.97,(252,531,831,1291),48,.39,.002);thud(.003,.57,(157,373,704),35,.21,.003)
    if k==588:
        paper(.31,.17,.62,.27);whoosh(.48,.17,.51);pen(.71,.14,.45)
    if k in [636,702,720,769,807,842,867,895,921,657,681,743]:
        glass({702:1.28,636:.72,867:.76,769:1.19,720:1.13}.get(k,1))
        if k in [657,681,743]:pen(.41,.19,.63)
        if k in [842,895]:thud(.002,.29,(358,773,1421),41,.12)
        if k==921:thud(.004,.68,(117,238,366),33,.26,.004)
    if k==1003:
        pen(.29,.18,.84);pen(.53,.19,.68);thud(.008,.21,(441,624,933),66)
    assert np.max(np.abs(x))>.001,k
    x*=fade(t/.0008)*fade((d-t)/min(.03,d*.1))
    # Pan with constant energy. Cue sheet peak refers to the source before stereo panning.
    trim={491:-3.3,1003:-3.7,255:-2.,278:-1.6,340:-1.8,181:1.9,188:1.9,636:.8,702:.9}.get(k,0)
    tap(y,x,(e['start']-1)/30,p,e['peak']+trim)
np.save('effects.npy',filt(impulse(y,.34,.101,size=.76),69,16000))
