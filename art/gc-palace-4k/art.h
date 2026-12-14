#import <CoreText/CoreText.h>
#include "palms.h"
using P=CGPoint;
using C=unsigned;
const C teal=0x103e42,dark=0x0a3036,brass=0xc48b46,gold=0xfada91,paper=0xfffaeb,red=0xe75436,mint=0xace2c4;
thread_local CGContextRef g;
void color(C a,double f=1){double r=(a>>16)/255.,v=(a>>8&255)/255.,b=(a&255)/255.;CGContextSetRGBFillColor(g,r,v,b,f);CGContextSetRGBStrokeColor(g,r,v,b,f);}
void rect(double x,double y,double w,double h,C a,double rad=0,double opacity=1){color(a,opacity);auto r=CGRectMake(x,y,w,h);if(!rad)CGContextFillRect(g,r);else{auto p=CGPathCreateWithRoundedRect(r,rad,rad,0);CGContextAddPath(g,p);CGContextFillPath(g);CGPathRelease(p);}}
void ell(double x,double y,double w,double h,C a,double f=1){color(a,f);CGContextFillEllipseInRect(g,CGRectMake(x-w,y-h,w*2,h*2));}
void poly(initializer_list<P> p,C a,double f=1){color(a,f);CGContextAddLines(g,p.begin(),p.size());CGContextClosePath(g);CGContextFillPath(g);}
void ln(P a,P b,C c,double w=2,double alpha=1){color(c,alpha);CGContextSetLineWidth(g,w);CGContextMoveToPoint(g,a.x,a.y);CGContextAddLineToPoint(g,b.x,b.y);CGContextStrokePath(g);}
void save(double x=0,double y=0,double s=1,double angle=0){CGContextSaveGState(g);CGContextTranslateCTM(g,x,y);CGContextRotateCTM(g,angle);CGContextScaleCTM(g,s,s);}
void pop(){CGContextRestoreGState(g);}
void words(NSString *str,double x,double y,double size,C a,int weight=1,double align=.5,double kern=0){
 save(x,y);CGContextScaleCTM(g,1,-1); CGContextSetTextMatrix(g,CGAffineTransformIdentity);color(a);
 auto font=CTFontCreateWithName(weight==2?CFSTR("AvenirNext-Bold"):weight==1?CFSTR("AvenirNext-DemiBold"):CFSTR("AvenirNext-Medium"),size,NULL);
 NSDictionary *attrs=@{(__bridge id)kCTFontAttributeName:(__bridge id)font,(__bridge id)kCTForegroundColorFromContextAttributeName:@YES,(__bridge id)kCTKernAttributeName:@(kern)};
 auto txt=CTLineCreateWithAttributedString((__bridge CFAttributedStringRef)[[NSAttributedString alloc] initWithString:str attributes:attrs]);
 CGContextSetTextPosition(g,-align*CTLineGetTypographicBounds(txt,NULL,NULL,NULL),0);CTLineDraw(txt,g);CFRelease(txt);CFRelease(font);pop();
}
double sat(double u){return clamp(u,0.,1.);}
double smooth(double u){u=sat(u);return u*u*(3-2*u);}
void gradient(double y,double yy,C a,C b){
 CGFloat v[8];int i=0;for(auto c:{a,b}){for(int j:{16,8,0})v[i++]=((c>>j)&255)/255.;v[i++]=1;}
 auto cs=CGColorSpaceCreateDeviceRGB();auto d=CGGradientCreateWithColorComponents(cs,v,NULL,2);
 CGContextDrawLinearGradient(g,d,{0,y},{0,yy},2);CGGradientRelease(d);CGColorSpaceRelease(cs);
}
void flight(double x,double y,double s,double rot,double bank){
 save(x,y,s,rot);
 P tip={156,-18},tail={-70,16},low={-77,65},left={-148,-56-22*bank},right={-118,78+12*bank};
 poly({left,tip,tail},0xff8051);poly({tail,tip,low},0xa23224);poly({low,{-51,35},tip},0xcf4430);poly({right,tip,{-51,35}},0xf65b35);ln(left,tip,0xffcf8a,2.4);ln(tail,tip,0xffb184,1.8);ln(right,tip,0xff9f64,2);pop();
}
void hall(double t){
 double h=563+32*cos(t*.62),x=960+88*sin(t*.79),speed=2+1.48*t+.48*sin(t*1.57-1.57);
 gradient(0,h,0x6bb6c5,0xffedbd);
 ell(1420,h-300,125,125,0xffefb8,.83);
 save(x,h);
 for(int j=0;j<90;j++){double p=-1300+j*30;double r=60+35*sin(j*91.);ell(p,-24+12*sin(j*4.),r,r*1.5,0x82a788,.7);ell(p,0,r*.82,r,0x417e70,.85);}
 gradient(0,640,0xffedc6,0xc38963);
 // Central aisle and polished limestone
 for(int i=14;i>=0;i--){
 double a=1.8/(i+1-fmod(speed,1.)),b=1.8/(i+2-fmod(speed,1.));
 if(b>3)continue;
 for(int k=-6;k<6;k++){double u=k*160,v=u+160;poly({{u*a,314*a},{v*a,314*a},{v*b,314*b},{u*b,314*b}},(k+i+int(floor(speed)))%2?0xd4b898:0xffe6bd);}
 }
 for(int d:{-1,1}){
 for(double r:{293.,316.,690.,706.})ln({0,0},{d*r*2.7,848},brass,3);
 poly({{0,0},{d*285.,0},{d*1500.,1270}},0xffe9bd,.18);
 }
 // Skylight mullions
 auto roof=[](double z,double a){return P{790*z*cos(a),z*(-214-550*sin(a))};};
 for(int i=0;i<=24;i++){double a=i*M_PI/24;ln({0,0},roof(4,a),i%4?0x477470:teal,i%4?2:6); }
 for(int d:{-1,1})for(double y:{-200.,-181.,-31.,64.,138.,186.,258.,301.})ln({0,0},{d*3160.,y*4},teal,5);
 for(int j=16;j>=0;j--){
 double z=1.8/(j+1-fmod(speed,1.));if(z>3)continue;
 save(0,0,z);
 for(int d:{-1,1}){
 save();CGContextScaleCTM(g,d,1);
 rect(727,-219,67,533,teal);rect(733,-219,7,533,0x568277);rect(773,-219,7,533,brass);
 for(double yy:{-230.,-209.,-175.,179.,266.,290.}){rect(710,yy,103,23,dark);rect(712,yy+1,99,5,gold);}
 for(int k=0;k<8;k++){double xx=590+k*18;ln({xx,-315+(k*18.)},{747,-302.+k*24},teal,5);}
 ln({555,-365},{735,-81},teal,17);ln({560,-365},{738,-84},gold,3);
 // suspended lanterns
 if((j+int(floor(speed)))%2==0){
 ln({597,-562},{597,-208},teal,3);rect(578,-212,38,12,brass,4);ell(597,-176,22,28,0xfff0b5);ell(596,-177,13,22,0xfffbe0);rect(586,-151,22,8,brass,4);
 }
 pop();
 }
 for(int q=0;q<3;q++){color(q==1?brass:teal);CGContextSetLineWidth(g,q==0?25:q==1?6:9);for(int k=0;k<=48;k++){auto v=roof(1-q*.031,k*M_PI/48);if(!k)CGContextMoveToPoint(g,v.x,v.y);else CGContextAddLineToPoint(g,v.x,v.y);}CGContextStrokePath(g);}
 for(int k=0;k<24;k++)ln(roof(.99,k*M_PI/24),roof(.935,(k+1)*M_PI/24),teal,5);
 poly({{-742,312},{-634,312},{462,180},{383,180}},0x41574e,.14);
 if(z>.225)for(int d:{-1,1}){
 ell(d*590,310,122,16,dark,.24);palm(g,d*590,310,.82+.12*d,(j+int(floor(speed))+d+2)%5,t);
 }
 pop();
 }
 poly({{388,-720},{914,-667},{-210,801},{-1034,850}},0xfff1b1,.14);
 poly({{1002,-640},{1135,-620},{98,640},{-72,660}},0xfff3cf,.18);
 pop();
}
void board(int j,double u,double t){
 bool cover=j==0||j==4;
 double enter=smooth(u/.66),leave=j==4?0:smooth((u-3.32)/.68);
 double z=(.46+.47*enter+.042*u+.56*leave);
 if(j==0)z=.81+.16*smooth(u/1.5)+.03*u+.53*leave;
 save(960+26*sin(t*1.1),492+13*cos(t*1.6)-leave*1120-(j?1-enter:0)*83,z,.017*sin(t*1.87));
 double h=cover?188:236;
 for(int d:{-1,1}){
 rect(d*350.-5,-1450,10,1450,teal);rect(d*350.-2,-1450,4,1450,gold);
 ell(d*350,-h,19,19,brass);ell(d*350,-h,10,10,dark);
 }
 rect(-495,-h+12,1000,h*2,dark,43);
 rect(-500,-h,1000,h*2,brass,43);rect(-497,-h+2,994,h*2-7,gold,41);rect(-490,-h+9,980,h*2-18,teal,36);
 rect(-478,-h+21,956,h*2-42,0xb79859,28);rect(-476,-h+23,952,h*2-46,cover?teal:paper,26);
 for(int d:{-1,1})for(int a:{-1,1}){ell(d*453,a*(h-45),5,5,brass);ell(d*453-1,a*(h-45)-1,2,2,gold);}
 if(cover){
 words(j?@"GRADECREW.DE":@"DIGITALE LEISTUNGSNACHWEISE",0,-90,23,gold,2,.5,5);
 words(@"GradeCrew",0,42,144,paper,2,.5,-6);
 words(j?@"Du entscheidest über die Note.":@"Eine Matheprobe auf Reisen",0,115,40,mint,1);
 }else{
 NSString *cap=@[@"",@"01   /   REMY",@"02   /   LIVE",@"03   /   WILMA"][j];
 words(cap,-399,-143,26,0xa44328,2,0,3);
 words(@[@"",@"Probe erstellen",@"Klasse 7a begleiten",@"Korrektur prüfen"][j],-402,-50,73,teal,2,0,-2.5);
 ln({-400,-12},{400,-12},0xd8cead,2);
 if(j==1){
 words(@"Wie viel sind 25 % von 80 €?",-398,62,47,dark,1,0,-1);
 for(int k=0;k<4;k++){double a=smooth((u-.62-k*.19)/.5);if(a>0)rect(-398+201*k,105,190*a,45,k?0xd4e4d7:red,7);}
 }else if(j==2){
 int n=min(24,7+int(17*smooth((u-.49)/2.65)));
 words([NSString stringWithFormat:@"%d von 24",n],-400,82,69,dark,2,0,-2);
 words(@"abgegeben",-397,147,36,teal,1,0);
 for(int k=0;k<24;k++){double xx=73+46*(k%8),yy=42+46*(k/8);ell(xx,yy,17,17,k<n?0x218270:0xcdded2);if(k<n){ln({xx-7,yy},{xx-2,yy+5},paper,3);ln({xx-2,yy+5},{xx+8,yy-6},paper,3);}}
 }else{
 words(@"80 € × 0,25 = 20 €",-399,70,53,dark,1,0,-1);
 words(@"Wilmas Vorschlag",-397,145,35,teal,1,0);
 double f=smooth((u-.65)/.75);if(f>.01){save(270,91,f);rect(-130,-62,260,124,0xc8ead6,20);words(@"2 / 2",0,4,60,teal,2);words(@"PUNKTE",0,40,22,teal,2,.5,3);pop();}
 }
 }
 pop();
}
void paint(CGContextRef c,double t){
 g=c;CGContextSetLineCap(g,kCGLineCapRound);hall(t);
 double u=fmod(t,4.);int j=int(t/4);
 board(j,u,t);
 for(int i=0;i<100;i++){double f=.5+.5*sin(13*i+t*1.1),x=960+1030*sin(i*35.+t*.046),y=fmod(i*569.+t*24,1140)-24;ell(x,y,1+2*f,1+2*f,0xffefb5,.65*f);}
 double px=-220+2360*u/4,py=858+52*sin(2.4*u)-164*pow((u-2)/2,4);
 double s=.78+.22*cos(t*1.57);
 if(j==4){px=-250+1210*smooth(u/2.5);py=830+37*sin(2*u);s=.87;}
 for(int i=1;i<21;i++){double k=i*23.+84;ell(px-k,py+20*sin(i*.36-t*3)+8,3.8,3.8,paper,(1-i/21.)*.95);}
 flight(px,py,s,.2*cos(2.4*u)-.08,sin(t*4.8));
}
