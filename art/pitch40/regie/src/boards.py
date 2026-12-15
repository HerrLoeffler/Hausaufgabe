"""Orthographic composition drawings for the director. UHD point coordinates are the layout contract."""
from regie import *
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor
from reportlab.pdfbase import pdfmetrics as pm
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.utils import ImageReader
from PIL import Image
import pypdfium2 as pdfium
from functools import lru_cache
import sys
FONT=Path('/System/Library/Fonts/Supplemental')
for name,file in [('A','Arial'),('B','Arial Bold'),('H','Arial Black'),('I','Georgia Italic'),('N','DIN Alternate Bold'),('M','Andale Mono')]:
 pm.registerFont(TTFont(name,str(FONT/(file+'.ttf'))))
INK='#102045';BLUE='#285AC9';OR='#B76319';GR='#13775F';WH='#FFFFFF';GL='#CCDCF8';V='#6333EB';PALE='#EAF0FC';G='#526487';LIGHT='#B5CBF0'
def co(c):return HexColor(c)
def txt(c,x,y,v,z=70,font='B',col=INK,align=0,w=None):
    if not c:return
    if w:z=min(z,z*w/max(.1,pm.stringWidth(v,font,z)))
    c.setFillColor(co(col));c.setFont(font,z)
    c.drawString(x-align*pm.stringWidth(v,font,z),2160-y-z*.32,v)
def rect(c,x,y,w,h,rad=20,col=WH):
    if not c or w<=0 or h<=0:return
    c.setFillColor(co(col));c.roundRect(x,2160-y-h,w,h,min(rad,w/2,h/2),fill=1,stroke=0)
def line(c,x0,y0,x1,y1,w=4,col=INK):
    if not c:return
    c.setLineCap(1);c.setLineWidth(w);c.setStrokeColor(co(col));c.line(x0,2160-y0,x1,2160-y1)
def dot(c,x,y,z,col):
    if not c:return
    c.setFillColor(co(col));c.circle(x,2160-y,z,fill=1,stroke=0)
def poly(c,arr,color):
    if not c:return
    c.setFillColor(co(color));p=c.beginPath();p.moveTo(arr[0][0],2160-arr[0][1])
    for u,v in arr[1:]:p.lineTo(u,2160-v)
    p.close();c.drawPath(p,fill=1,stroke=0)
@lru_cache(None)
def im(n):
    p=assets/(n+'.png');a=Image.open(p)
    return ImageReader(str(p)),a.width/a.height
def pic(c,n,x,y,w,h):
    if c:c.drawImage(im(n)[0],x,2160-y-h,w,h,mask='auto')
def back(c):
    if not c:return
    c.saveState();c.linearGradient(100,2150,3800,290,[co('#143953'),co('#101F40'),co('#1C1B42')],[0,.54,1],extend=True)
    for j in range(5):
        c.setStrokeColor(co('#233B60'));c.setLineWidth(4+j*1.1);c.circle(3570,2740,2010+j*90,fill=0,stroke=1)
    c.restoreState()
def draw(c,f):
    sc,_,_=spec(f)
    boxes=[]
    def anchor(name,x,y,w,h):
        if x<3840 and y<2160 and x+w>0 and y+h>0 and min(w,h)>0: boxes.append([name,*[round(t) for t in (x,y,w,h)]])
    def D(n,x,y,h):
        w=h*im(n)[1];xx=x-w/2;yy=y-h
        if c:
            c.setFillColor(co('#091935'));c.ellipse(x-w*.4,2160-y-h*.02,x+w*.4,2160-y+h*.058,fill=1,stroke=0)
        anchor(n.title(),xx,yy,w,h);pic(c,n,xx,yy,w,h)
    def brand(x,y,w,inv=False):
        anchor('Marke',x,y,w,.25*w)
        if inv:rect(c,x,y,w*.25,w*.25,w*.047,WH)
        pic(c,'mark',x+w*.013,y+w*.013,w*.224,w*.224)
        txt(c,x+w*.27,y+w*.13,'GradeCrew',w*.129,'H',WH if inv else INK,0,w*.72)
    def card(x,y,w,h,label='Karte',fold=True):
        anchor(label,x,y,w,h);rad=min(w,h)*.049
        rect(c,x+17,y+44,w,h,rad,'#0A1637');rect(c,x+4,y+12,w,h,rad,'#9EB4DE');rect(c,x,y,w,h,rad,WH)
        if fold:poly(c,[(x+w-rad*1.75,y),(x+w-rad*.8,y),(x+w,y+rad*.8),(x+w,y+rad*1.75)],V)
    def button(name,x,y,w,h,t,cl=BLUE,z=65):
        anchor(name,x,y,w,h);rect(c,x,y,w,h,38,cl);txt(c,x+w*.5,y+h*.49,t,z,'B',WH,.5,w-55)
    def cursor(x,y):
        anchor('Mausspitze',x,y,106,140)
        for k,col in [(1.13,WH),(1,INK)]:
            poly(c,[(x+i*k,y+j*k) for i,j in [(0,0),(106,69),(65,78),(96,123),(65,140),(40,91),(7,122)]],col)
    def nib(x,y,col=WH,side=1,length=920):
        anchor('Stiftspitze',x-11,y-11,22,22)
        dx=side*length;dy=length*.64*side
        line(c,x+dx*.078+15,y+dy*.078+36,x+dx+16,y+dy+36,90,'#A7B6D1')
        line(c,x+dx*.07,y+dy*.07,x+dx,y+dy,93,'#9BAAC8');line(c,x+dx*.07,y+dy*.07,x+dx,y+dy,79,col)
        poly(c,[(x,y),(x+dx*.11-23,y+dy*.11+34),(x+dx*.11+23,y+dy*.11-34)],'#8195BB')
        line(c,x+dx*.13,y+dy*.13,x+dx*.16,y+dy*.16,72,col)
    def pencil(x,y,tx,ty,col):
        anchor('Stiftspitze',x-9,y-9,18,18)
        d=hypot(tx-x,ty-y)
        if d<595:
            line(c,x,y,tx,ty,46,'#644535');line(c,x+.065*(tx-x),y+.065*(ty-y),tx,ty,66,col)
        else:
            dot(c,x,y,26,WH);dot(c,x,y,20,col);dot(c,x,y,8,WH)
            if tx<3500:line(c,tx-(tx-x)*390/d,ty-(ty-y)*390/d,tx,ty,48,col)
        if d<595:dot(c,x,y,13,INK)
    def panel(x,y,w,h,head,tag):
        card(x,y,w,h);txt(c,x+115,y+126,head,58,'B',BLUE);txt(c,x+w-135,y+126,tag,51,'A',G,1)
        line(c,x+110,y+222,x+w-110,y+222,4,'#D6E4FB')
    def task(x,y,w,h,f):
        panel(x,y,w,h,'Mathematik','Emmi   /   Überarbeiten')
        is_new=f>=497
        txt(c,x+114,y+356,'Terrasse planen' if is_new else 'Fläche berechnen',107,'B',INK)
        X=x+124;Y=y+515;W=752;H=470
        anchor('Fläche 8 × 5',X,Y,W,H)
        rect(c,X,Y,W,H,7,'#C6DAFA')
        n=round(r(f,(491,0),(501,8)))
        for j in range(n):
            rect(c,X+W*j/8+3,Y,W/8-6,H,4,'#DA935A' if j%2==0 else '#E7AB71')
            line(c,X+W*j/8+30,Y+50,X+W*j/8+30,Y+H-28,3,'#BB763E')
        txt(c,X+W/2,Y+H+56,'8 m',59,'B',G,.5);txt(c,X+W+30,Y+H/2,'5 m',59,'B',G)
        lines=['Die Terrasse ist 8 m lang','und 5 m breit.','Eine Packung reicht für 4 m².','Wie viele Packungen','brauchst du?'] if is_new else ['Rechteck, 8 m × 5 m.','Wie groß ist die Fläche?']
        for j,t in enumerate(lines):txt(c,x+1090,y+560+j*112,t,77,'B' if j>=len(lines)-(2 if is_new else 1) else 'A',INK,0,w-1180)
        if 451<=f<497:
            rect(c,x+105,y+1185,w-995,192,42,PALE);txt(c,x+159,y+1280,'Mach eine Alltagsaufgabe daraus.',66,'B',INK,0,w-1080)
            button('Überarbeiten',x+w-812,y+1185,701,192,'Überarbeiten')
            if f>=467:cursor(x+w-275,y+1311)
        elif is_new:
            txt(c,x+118,y+1280,'Überarbeitete Aufgabe',63,'B',GR)
            button('Speichern',x+w-807,y+1185,695,192,'Gespeichert' if f>=561 else 'Speichern',GR if f>=561 else BLUE)
            if 546<=f<571:cursor(*lin(f,[(546,x+w-89,y+1457),(561,x+w-306,y+1290),(570,x+w-359,y+1282)]))
    def stack(j,x,y,w,h):
        subj=['ENGLISCH','DEUTSCH','MATHEMATIK','MATHEMATIK','NATUR UND TECHNIK'][j]
        action=['Paare finden','Wortarten','Punkte setzen','Fläche berechnen','Bäume und Hitze'][j]
        color=[GR,OR,BLUE,V,GR][j]
        card(x,y,w,h,action)
        def T(a,b,t,z,cl=INK,ft='B'):txt(c,x+a*w,y+b*h,t,z*w,ft,cl,0,w*(.94-a))
        T(.08,.106,subj,.046,color);T(.08,.815,action,.08)
        T(.08,.907,['Zuordnen','Markieren','Koordinaten','Rechteck','Offene Antwort'][j],.045,G,'A')
        rect(c,x+.065*w,y+.2*h,.87*w,.51*h,.04*w,['#E4F6F1','#FFF2DB','#ECF3FF','#F0EEFF','#E4F6F1'][j])
        def L(a,b,d,e,q=5,cl=G):line(c,x+a*w,y+b*h,x+d*w,y+e*h,max(1,q*w/1000),cl)
        if j==0:
            for a,b,word in [(.14,.37,'door'),(.14,.55,'book'),(.66,.37,'Buch'),(.66,.55,'Tür')]:T(a,b,word,.071)
            u=r(f,(300,.01),(320,1))
            L(.345,.37,.345+.27*u,.37+.18*u,9,GR)
            for a,b in [(.345,.37),(.615,.55)]:dot(c,x+a*w,y+b*h,.016*w,GR)
        if j==1:
            for t,xx,yy,cl in [('Der',.16,.37,INK),('flinke',.38,.37,BLUE),('Fuchs',.16,.55,INK),('springt',.51,.55,OR)]:T(xx,yy,t,.085,cl)
            L(.38,.425,.612,.425,12,BLUE);L(.51,.605,.83,.605,12,OR)
        if j==2:
            for i in range(6):
                L(.2+.12*i,.26,.2+.12*i,.64,3,'#AEC2E1');L(.2,.26+i*.076,.8,.26+i*.076,3,'#AEC2E1')
            L(.2,.24,.2,.64,6);L(.2,.64,.85,.64,6)
            dot(c,x+.44*w,y+.336*h,.028*w,BLUE);dot(c,x+.8*w,y+.564*h,.028*w,OR)
        if j==3:
            rect(c,x+.18*w,y+.277*h,w*.58,w*.58*.625,6,'#ABC6F4');T(.4,.627,'8 m',.052);T(.78,.422,'5 m',.047)
        if j==4:
            L(.48,.62,.48,.416,34,'#A3653D')
            for i,k,p in [(.38,.43,.115),(.59,.43,.13),(.47,.35,.146)]:dot(c,x+w*i,y+h*k,w*p,GR if i<.55 else '#49A47C')
            L(.22,.625,.78,.625,8,GR)
    def tablet():
        rect(c,301,165,3266,1865,174,'#0A1332');rect(c,282,133,3276,1872,176,'#AEBFD6')
        rect(c,294,145,3252,1848,164,'#111831');rect(c,356,207,3128,1724,106,WH)
        anchor('Tablet',282,133,3276,1872)
        pic(c,'mark',472,278,126,126);txt(c,620,340,'GradeCrew Secure',72,'B')
        txt(c,3280,340,'Prüfungsmodus',55,'B',GR,1)
        line(c,476,462,3355,462,4,'#DBE3F8')
    back(c)
    if sc==1:
        if f<=78:brand(2380,797,1020,True)
        D('coco',r(f,(1,990),(66,1050),(108,1010)),1928,r(f,(1,1660),(65,1730),(120,1660)))
        if f>=43:
            x,y,w,h=lin(f,[(43,3850,990,1110,805),(75,1770,565,1650,1040),(95,1690,537,1740,1080),(102,1740,501,1860,1160),(120,-110,-280,4320,2740)])
            card(x,y,w,h,'Testkarte')
    if sc==2:
        D('remy',2880,1920,r(f,(121,1620),(158,1580),(230,1700),(267,1650)))
        x,y,w,h=lin(f,[(121,-110,-280,4320,2740),(144,254,354,1890,1452),(270,254,354,1890,1452)])
        if f<138:card(x,y,w,h,'Testkarte')
        else:
            panel(x,y,w,h,'Neuer Test','Remy')
            for j,(label,t) in enumerate([('KLASSE','Klasse 7' if f>=156 else ''),('THEMA','Abwechslungsreicher Lerncheck'[:int(r(f,(169,0),(199,31)))])]):
                u=x+110;v=y+391+j*315;txt(c,u,v-74,label,50,'B',G);rect(c,u,v,w-220,192,30,PALE)
                anchor(label.title(),u,v,w-220,192);txt(c,u+49,v+94,t,79,'B',INK,0,w-325)
            button('Test erstellen',x+110,y+1057,w-220,214,'Test erstellen' if f<232 else 'Aufgabenbeispiele',BLUE if f<232 else V,78)
        if f>=251:
            for k in (8,4,0):
                xx,yy,ww,hh=lin(f-k,[(250,1250,1510,420,244),(256,1230,630,1320,1240),(270,-112,-306,4200,2772)])
                card(xx-27*k,yy-7*k,ww,hh,'Blatt '+str(1+k//4))
    if sc==3:
        if f<396:txt(c,1920,239,'Aufgabenbeispiele',93,'B',WH,.5)
        for j in [0,4,1,2,3]:
            start=(j-1)*1148+1920+(480 if j>2 else 0);end=(j-3)*1148+1920-(480 if j<2 else 0)
            x=r(f,(271,1920+(j-1)*340),(300,start),(346,start),(377,end),(390,end),(410,(-3200 if j<3 else 6700 if j>3 else 1355)))
            w=r(f,(271,4200 if j==1 else 1390),(294,1040),(345,1040),(377,1040),(390,1040),(415,1140))
            h=w*1.32
            if j==3 and f>=399:continue
            if x+w/2>0 and x-w/2<3840:stack(j,x-w/2,1150-h/2,w,h)
        if f<286:
            x,y,w,h=lin(f,[(271,-112,-306,4200,2772),(286,1396,460,1040,1373)])
            card(x,y,w,h,'Auftaktblatt')
        if f>=399:
            geom=lin(f,[(399,995,420,1500,1360),(409,211,294,2300,1518),(414,188,294,2300,1518),(420,201,294,2300,1518)])
            task(*geom,f)
            xx=geom[0]+geom[2];pencil(r(f,(399,3980),(409,xx-25),(420,xx-25)),562,xx+427,805,'#E87332')
    if sc==4:
        D('emmi',r(f,(421,4040),(442,3018),(566,3018),(600,4680)),1933,1670)
        geom=lin(f,[(421,201,294,2300,1518),(570,201,294,2300,1518),(600,356,207,3128,1724)])
        task(*geom,f)
        if f<=516:
            xx,yy=lin(f,[(421,2476,562),(450,2300,765),(471,1300,1120),(491,325,809),(499,1077,809),(508,2200,1130),(516,2730,1100)])
            pencil(xx,yy,2732,1190,'#E87332')
        if f>=583:
            back(c)
            card(*geom,'Blattwechsel')
    if sc in (5,6):
        tablet()
        if sc==5:
            txt(c,515,585,'DEUTSCH     /     WORTARTEN',57,'B',BLUE)
            txt(c,515,762,'Markiere die Verben und Adjektive.',104,'B')
            for i,(name,col,bg) in enumerate([('Verben','#9D4211','#FFE2C9'),('Adjektive','#0F56BB','#D9EAFF')]):
                x=1140+920*i;active=(636<=f<702)==(i==0)
                anchor(name,x-410,898,820,184);rect(c,x-410,898,820,184,47,col if active else '#CFD6E6')
                rect(c,x-400,908,800,164,37,bg if active else WH);dot(c,x-254,990,35,col)
                txt(c,x-170,990,name,73,'B',col)
            for word,x,y,w,sel,isblue in [('Der',925,1290,240,0,0),('flinke',1420,1290,495,720,1),('Fuchs',2015,1290,506,0,0),('springt',2670,1290,580,657,0),('und',657,1570,270,0,0),('landet',1190,1570,542,681,0),('im',1650,1570,201,0,0),('weichen',2220,1570,630,743,1),('Gras.',2914,1570,470,0,0)]:
                on=sel and f>=sel
                anchor(word,x-w/2,y-87,w,193)
                if on:
                    rect(c,x-w/2,y-92,w,219,28,'#D9EAFF' if isblue else '#FFE2C9')
                    txt(c,x,y+80,'Adjektive' if isblue else 'Verben',46,'B','#0F56BB' if isblue else '#9D4211',.5)
                txt(c,x,y-15,word,112,'B',INK,.5,w-30)
            button('Weiter',2670,1734,660,152,'Weiter',V if 769<=f<775 else BLUE)
        else:
            txt(c,515,585,'MATHEMATIK     /     KOORDINATEN',56,'B',BLUE)
            txt(c,515,771,'Setze beide Punkte.',99,'B')
            for j,(lab,xv,yv,col) in enumerate([('A',2,4,BLUE),('B',5,1,OR)]):
                yy=1060+336*j;active=(f<867)==(j==0)
                anchor(lab+' setzen',537,yy-126,1090,252);rect(c,537,yy-126,1090,252,42,col if active else '#CBD7EC')
                rect(c,548,yy-115,1068,230,31,'#EEF4FF' if active and not j else '#FFF2E8' if active else WH)
                dot(c,645,yy,41,col);txt(c,745,yy,lab+' setzen',76,'B',col)
                txt(c,1530,yy,'('+str(xv)+' | '+str(yv)+')',75,'B',INK,1)
            ox=1920;oy=1560;step=210
            anchor('Raster',ox,oy-step*5,step*6,step*5)
            for i in range(7):
                x=ox+i*step;line(c,x,oy,x,oy-step*5,5,'#B8C9E6')
                txt(c,x,oy+69,str(i),60,'B',G,.5)
            for j in range(6):
                y=oy-j*step;line(c,ox,y,ox+6*step,y,5,'#B8C9E6')
                if j:txt(c,ox-67,y,str(j),60,'B',G,.5)
            line(c,ox,oy,ox,496,9,INK);line(c,ox,oy,3240,oy,9,INK)
            txt(c,1794,518,'y',61);txt(c,3302,1551,'x',61)
            for n,x,y,sel,col in [('A',2340,720,842,BLUE),('B',2970,1350,895,OR)]:
                if f>=sel:
                    anchor('Punkt '+n,x-50,y-50,100,100)
                    dot(c,x,y,57,WH);dot(c,x,y,50,col);txt(c,x+71,y-61,n,80,'H',col)
            button('Abgeben',2670,1734,660,152,'Abgegeben' if f>=921 else 'Abgeben',GR if f>=921 else BLUE)
        x,y,z=lin(f,PEN)
        if y<2130 and x<3720:
            nib(x,y,length=835+z*2)
    if sc==7:
        D('wilma',3040,1911,1650)
        panel(196,244,2278,1670,'Natur und Technik','Wilma   /   Vorkorrektur')
        txt(c,310,602,'Nenne zwei Gründe, warum Bäume',91,'B');txt(c,310,716,'den Schulhof kühlen.',91,'B')
        if f>=961:
            anchor('Antwort',302,844,2055,244);rect(c,302,844,2055,244,45,PALE)
            txt(c,372,965,'Sie spenden Schatten.',97,'B')
        if 990<=f<=1022:
            x=r(f,(990,2400),(1003,980),(1013,1375),(1022,2690));pencil(x,1037,2730,1360,'#D05444')
        if f>=1003:
            line(c,980,1037,r(f,(1003,980),(1013,1375)),1037,12,GR);txt(c,316,1214,'Schatten erkannt',68,'B',GR)
        if f>=1021:
            txt(c,316,1322,'Zweiter Grund fehlt, z. B. Verdunstung.',65,'B','#89441F')
            txt(c,316,1487,'KI-Vorschlag   ·   1 / 2 P.',86,'B',V)
            rect(c,316,1618,716,165,44,PALE);txt(c,675,1699,'−       1 P.       +',70,'B',INK,.5)
            txt(c,1210,1700,'Später',68,'B',G)
            button('Bestätigen',1540,1618,811,165,'Bestätigen' if f<1091 else 'Bestätigt',BLUE if f<1091 else GR)
        if f>=1064 and f<=1103:cursor(*lin(f,[(1064,2380,1734),(1091,2120,1700),(1103,2170,1770)]))
        if f>=1104:
            back(c);D('wilma',3040,1911,1650)
            x,y,w,h=lin(f,[(1104,196,244,2278,1670),(1110,1207,196,246,641)])
            card(x,y,w,h,'Deckblatt')
    if sc==8:
        for i,(name,x,h) in enumerate([('remy',849,835),('emmi',1557,895),('coco',2241,853),('wilma',2977,916)]):
            D(name,x,1960+r(f,(1111,220),(1129,0),(1200,0)),h)
        w=r(f,(1111,1680),(1135,2130),(1168,2100))
        brand(1920-w*.5,260,w,True);txt(c,1920,908,'gradecrew.de',120,'B','#D1E4FF',.5)
        anchor('Domain',1510,838,820,141)
    return boxes
# Stylus tip on upper glass. z is a physical lift in millimetres. Clamped fifth-order rest-to-rest arcs.
PEN=[(601,3800,1920,36),(624,1130,922,12),(636,1140,990,0),(643,1640,1010,18),(657,2670,1290,0),(666,2290,1450,22),(681,1190,1570,0),(692,2050,966,19),(702,2060,990,0),(710,1727,1077,16),(720,1420,1290,0),(726,1472,1320,12),(743,2220,1570,0),(753,2800,1680,25),(769,3000,1810,0),(780,3680,2010,31),(795,1910,1330,16),(807,1082,1060,0),(819,2320,1550,17),(831,2367,792,11),(842,2340,720,0),(852,1880,957,19),(867,1082,1396,0),(880,2022,1145,23),(895,2970,1350,0),(906,3200,1578,16),(921,3000,1810,0),(930,3880,2280,35)]
def frames():
    ss=load('spiel.json');ton=load('ton.json')
    result=[]
    for f in range(1,1201):
        scene,cam,light=spec(f);sec=(f-1)//30
        bl=0
        for a,b in ss[sec]['blink']:
            if a<=f<=b:bl=round(r(f,(a,0),(a+(b-a)//2,1),(b,0)),3)
        pen=[round(x,2) for x in lin(f,PEN)] if 601<=f<=930 else None
        result.append(dict(f=f,tc=tc(f),sec=sec,scene=scene,cam=cam,light=light,boxes=draw(None,f),pen=pen,blink=bl,actor=ss[sec]['actor']))
    return result
def seconds():
    sec=[]
    acts=load('spiel.json')
    for s,k in enumerate((src/'sekunden.txt').read_text().splitlines()):
        f,title,act,optic,check=k.split('|');f=int(f);assert (f-1)//30==s and acts[s]['sec']==s
        sec.append(dict(**acts[s],title=title,ref=f,action=act,optic=optic,check=check,scene=spec(f)[0]))
    return sec
def proof():
    c=canvas.Canvas(str(work/'boards.pdf'),pagesize=(1152,648),pageCompression=1)
    for d in seconds():
        c.scale(.30,.30);draw(c,d['ref']);c.showPage()
    c.save()
    doc=pdfium.PdfDocument(work/'boards.pdf')
    proof=Image.new('RGB',(4*381,10*217),'#FFF')
    for i,p in enumerate(doc):
        im=p.render(scale=1.25).to_pil().convert('RGB')
        im.save(work/('%02d.jpg'%i),quality=91,subsampling=0)
        proof.paste(im.resize((376,212),Image.Resampling.LANCZOS),(i%4*381,i//4*217))
    proof.save(ROOT/'proof'/'kontakt.jpg',quality=90)
if __name__=='__main__':proof()
