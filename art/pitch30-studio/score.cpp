// GradeCrew pitch — "Anheben". Original music and motion sounds, 120 BPM.
// clang++ -O3 -std=c++17 score.cpp -o score && ./score
// No samples, external effects or libraries. 48 kHz, stereo, 16-bit PCM.
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <vector>

using namespace std;
constexpr int R=48000, N=30*R;
constexpr double tau=6.283185307179586;
double clip(double x){return min(1.,max(0.,x));}
double smooth(double x){x=clip(x);return x*x*(3-2*x);}
double hz(double k){return 440.*exp2((k-69)/12.);}
double sin1(double p){return sin(p*tau);}
uint32_t seed=0x1af293u;
double noise(){seed^=seed<<13;seed^=seed>>17;seed^=seed<<5;return double(seed)/2147483648.-1;}
double rand1(){return .5*noise()+.5;}
struct LP {
    double state=0.;
    double run(double x,double f){state+=(x-state)*f;return state;}
};
struct Stereo {
    double l=0,r=0;
    Stereo operator*(double k) const {return {l*k,r*k};}
    Stereo operator+(Stereo b) const {return {l+b.l,r+b.r};}
    Stereo& operator+=(Stereo b){l+=b.l;r+=b.r;return *this;}
};
struct Bus {vector<Stereo> buf; Bus():buf(N){} };
Bus kit,bass,keys,top,atmos,effects,room,echo,mix;
template <class F> void sound(Bus& bus,double start,double len,double gain,double pan,double space,double repeat,F fun){
    int i0=lround(start*R),n=min(N-i0,(int)lround(len*R));
    double l=gain*sqrt(1-pan),r=gain*sqrt(1+pan);
    for(int i=max(0,-i0);i<n;i++){
        int j=i0+i;
        double x=fun(double(i)/R)*smooth((n-i)/(R*.005));
        Stereo v={l*x,r*x};
        bus.buf[j]+=v;
        room.buf[j]+=v*space;
        echo.buf[j]+=v*repeat;
    }
}
// Soft electric felt keyboard. Three filaments, a short resonant bridge and irregular partials.
void chime(double at,int note,double len,double vol,double pan=0,bool motif=true){
    double f=hz(note),d=pow(330./f,.18);
    LP tone,body;
    double phi=noise();
    sound(motif?top:keys,at,len*3+.4,vol,pan,motif?.21:.27,motif?.17:.065,[&](double t){
        
        double p=f*t+.012*(1-exp(-120*t))+.0025*sin1(t*4);
        double h=t/d,q=t/len;
        double bloom=.07*sin1(p*2.002)*exp(-6*h)+.026*sin1(p*3.01)*exp(-20*h);
        double a=sin1(p+bloom)*.62+sin1(p*.9987+bloom)*.22+sin1(p*1.0015)*.16;
        double b=.3*sin1(p*2.00055-.03)*exp(-4*h)+.18*sin1(p*3.0018)*exp(-6*h)+.115*sin1(p*4.006+.13)*exp(-11*h);
        double glass=.10*sin1(p*5.012+phi)*exp(-10*h)+.042*sin1(p*6.86)*exp(-16*h)+.04*sin1(p*8.01)*exp(-24*h);
        double tap=.095*(tone.run(noise(),.36)-body.run(tone.state,.045))*exp(-58*t);
        double partials=a*(.78*exp(-2*q)+.22*exp(-.82*q))+b*exp(-q)+glass*exp(-2*q);
        return (partials*(.57+.43*exp(-17*h))+tap)*smooth(t/.005)*exp(-2.2*max(0.,q-1));
    });
}
// 3-oscillator, slowly detuned wide string bed, partials have nonidentical attack curves.
void bed(double at,int note,double len,double amp,double pan){
    double f=hz(note); double phase=noise(), z=noise()*3;
    sound(atmos,at,len+1.35,amp,pan,.145,0,[&](double t){
        double e=(.56+.44*smooth(t/.42)) * smooth(t/.088)*exp(-3.9*max(0.,t-len+.17));
        double p=t*f+.01*sin1(t*.46+phase);
        double p2=p*1.0043+phase,p3=p*.9952+z;
        double y=.47*sin1(p)+.36*sin1(p2)+.32*sin1(p3);
        double y2=.2*sin1(2*p2)+.125*sin1(3*p3)+.09*sin1(4*p)+.052*sin1(5*p3)+.028*sin1(6*p2);
        return (y+y2*(.64+.29*sin1(t*.12+phase)))*e;
    });
}
// Muted syncopated pulse forward in the stereo field
void pulse(double at,int note,double amp,double pan,double len=.17){
    double f=hz(note);
    sound(keys,at,len*3,amp,pan,.12,.17,[&](double t){
        double p=f*t+.015*(1-exp(-80*t));
        double a=sin1(p)+.34*sin1(p*1.004);
        double b=(.42*sin1(2*p)+.31*sin1(3*p)+.19*sin1(4*p)+.08*sin1(5*p)+.05*sin1(7*p))*exp(-22*t);
        return smooth(t/.0018)*exp(-2.4*t/len)*(a+b);
    });
}
void low(double at,int midi,double dur,double amp,double glide=0){
    double f=hz(midi);
    sound(bass,at,dur+.12,amp,0,0,0,[&](double t){
        double p=f*t+.012*(1-exp(-90*t))+glide*.027*(1-exp(-37*t));
        double x=.88*sin1(p)+.23*sin1(2*p)+(.13*sin1(3*p)+.13*sin1(4*p)+.07*sin1(6*p))*(.36+.64*exp(-7*t));
        return tanh(x*1.3)*smooth(t/.011)*(.84+.16*exp(-6*t))*exp(-30*max(0.,t-dur));
    });
}
vector<pair<int,double>> kicks;
void kick(double at,double vel=1.){
    kicks.push_back({int(round(at*R)),vel});
    LP p,b;
    sound(kit,at,.52,.65*vel,0,0,0,[&](double t){
        double f=51.2*t+1.14*(1-exp(-48*t))+.34*(1-exp(-270*t));
        double sub=sin1(f-.04)+.2*sin1(f*2)*exp(-24*t);
        double transient=(p.run(noise(),.55)-b.run(p.state,.07))*.36*exp(-311*t);
        return smooth(t/.0009)*(tanh(sub*1.49)*exp(-9*t)*exp(-24*max(0.,t-.19))+transient);
    });
}
void snap(double at,double vel=1.){
    LP hi,mid,lo;
    sound(kit,at,.24,.25*vel,.04,.14,0,[&](double t){
        double x=noise();
        double v=hi.run(x,.58)-mid.run(x,.16);
        double midband=mid.state-lo.run(mid.state,.09);
        double body=sin1(184*t+.84*(1-exp(-64*t)))*.61*exp(-29*t);
        double click=sin1(825*t+.09*(1-exp(-85*t)))*.27*exp(-105*t);
        return smooth(t/.0005)*(body+click+(1.15*v+1.5*midband)*exp(-25*t));
    });
    for(int i=0;i<4;i++){
        LP a,b;
        double len=i==3?.106:.019;
        sound(kit,at-.012+i*.0094+noise()*.001,len*3,.16*vel,(i%2?.54:-.54),.23,0,[&](double t){
            double x=noise(),m=a.run(x,.38)-b.run(x,.13);
            return m*(i==3?.88:1.55)*exp(-2.4*t/len)*smooth(t/.0008);
        });
    }
}
void hat(double at,double vel=1.,double len=.067,double pan=.33){
    LP a,b; double r=rand1()*100;
    sound(kit,at,len*2,.104*vel,pan,.11,0,[&](double t){
        double v=noise(),x=a.run(v,.91)-b.run(v,.62);
        double ring=.2*(sin1(t*(7405+r))*sin1(4321*t)+sin1(t*5290)*sin1(t*(3420-r)))*exp(-34*t);
        return (x+ring)*smooth(t/.0016)*exp(-3*t/len);
    });
}
void shake(double at,double amp,double pan){
    LP a,b;
    sound(kit,at,.11,.08*amp,pan,.12,0,[&](double t){
        double x=noise();
        return (a.run(x,.91)-b.run(x,.55))*smooth(t/.016)*exp(-40*max(0.,t-.012));
    });
}
// Close-up haptic movement — resonant mechanical attack and release.
void tap(double at,double vol,double pan=0,double pitch=1,bool release=false){
    for(int i=0;i<(release?1:2);i++){
        LP a,b;
        double tune=pitch*(i?.84:1);
        sound(effects,at+i*.054,.14,vol*(i?.089:.173),pan,.095,0,[&](double t){
            double p=t*tune;
            double n=noise();
            double clack=sin1(667*p+.052*(1-exp(-200*p)))*.64*exp(-95*t)+.5*sin1(1170*p)*exp(-125*t)+.21*sin1(2503*p)*exp(-140*t)+.22*sin1(345*p)*exp(-70*t);
            return smooth(t/.00044)*(clack+1.2*(a.run(n,.7)-b.run(n,.11))*exp(-176*t));
        });
    }
}
void lift(double apex,double width,double amp,int note,double dir=1){
    for(int i=0;i<2;i++){
        LP a,b,c;
        double f=hz(note)*(i==0?1.:1.5);
        double phase=0;
        sound(effects,apex-width,width+.77,.146*amp,(i?-.72:.72)*dir,.36,.04,[&](double t){
            double rel=t-width-.052*(i-.5),u=clip((rel+width)/width);
            double ease=smooth(u);
            double env=smooth(u)*(.2+.8*pow(u,3))*exp(-max(0.,rel)*7.4);
            double top=.035+.42*ease*exp(-5*max(0.,rel));
            double x=noise(),bright=b.run(a.run(x,top),top*.84);
            phase+=f*(.5+.5*ease)/R;
            double silk=(bright-c.run(bright,.023+.031*ease));
            return env*(silk+.133*sin1(phase+.02*sin1(4*t)));
        });
    }
}
void sparkle(double at,int note,double vol,double pan){
    sound(effects,at,1.8,vol,pan,.34,.12,[&](double t){
        double p=hz(note)*t;
        return (.85*sin1(p)+.15*sin1(2*p)*exp(-13*t)+.13*sin1(p*1.002))*exp(-4.9*t)*smooth(t/.0075);
    });
}
void arrive(double at,double amp,int note){
    sound(effects,at,1.26,.24*amp,0,.065,0,[&](double t){
        double p=t*hz(note)+1.2*(1-exp(-14*t));
        return sin1(p)*smooth(t/.007)*exp(-4.3*t);
    });
    for(double pan:{-.76,.76}){
        LP c,d;
        sound(effects,at,1.65,.13*amp,pan,.31,.05,[&](double t){
            double x=noise();
            return (c.run(x,.68)-d.run(x,.075))*smooth(t/.02)*exp(-5.1*t);
        });
    }
}
struct Chord {
    int root,third,fifth,high,ninth,air;
};
// A major. Sub / four spread voices / air.
Chord D={38,50,57,61,64,66},E={40,52,59,61,64,68},Fs={30,49,57,61,64,68},
Cis={37,52,57,59,64,69},B={35,50,57,61,64,66},Es={40,52,57,59,62,66},
A={33,52,57,61,64,71};
void harmony(double at,const Chord &c,double len,double vol,double drive){
    int n[]={c.third,c.fifth,c.high,c.ninth,c.air};
    double pans[]={-.29,.46,-.58,.68,-.46};
    for(int i=0;i<5;i++){
        double v=vol*(1.-.085*i);
        bed(at+.017*i,n[i],len,.075*v,pans[i]);
        bed(at+.044+.011*i,n[i],len,.035*v,-pans[i]*1.3);
        chime(at+.009*i,n[i],len*.81,.095*v,pans[i]*.72,false);
    }
    if(drive==0){
        low(at,c.root,len-.1,.20*vol);
        return;
    }
    low(at,c.root,.587,.328*drive);
    low(at+.749,c.root,.233,.296*drive);
    low(at+1.015,c.root,.297,.289*drive);
    low(at+1.376,c.root+12,.128,.121*drive);
    low(at+1.735,c.root,.16,.245*drive);
    int ix[]={2,1,3,2,4,0,1,3,2,1,4,2,1,4,3,1};
    double stress[]={.44,.37,.98,.15,.25,.72,1.0,.48,.34,.6,.87,.27,.25,.9,.72,.36};
    for(int i=0;i<16;i++){
        int mid=n[ix[i]]+(ix[i]==0?12:0);
        pulse(at+i*.125+(i%2?.011:0),mid,.074*stress[i]*drive,(i%2?-.4:.4)+.09*noise(),.192);
    }
}
void beat(double at,int form,double vol){
    kick(at,vol);
    kick(at+1.,vol*.91);
    if(form==0){
        kick(at+.754,vol*.65);kick(at+1.628,vol*.50);
    }else if(form==1){
        kick(at+.5,vol*.83);kick(at+1.5,vol*.75);
    }else if(form==2){
        kick(at+.757,vol*.66);kick(at+1.375,vol*.58);
    }else if(form==3){
        kick(at+.5,vol*.77);
    }
    snap(at+.506,vol*1.02);
    snap(at+1.506,vol*1.08);
    for(int i=0;i<8;i++){
        hat(at+i*.25+.002*noise(),vol*((i%2)?1.:.45),(i%4==3)?.165:.084,(i%2?.41:-.16));
        shake(at+i*.25+.119+.005*noise(),vol*(i%2?.85:.41),-.41);
    }
    if(form==0||form==2) {
        snap(at+1.875,.24*vol);
        hat(at+1.884,.68*vol,.063,-.28);
    }
}
void motif(double at,int n1,int n2,int n3,int n4,double volume){
    chime(at+.006,n1,.77,.145*volume,-.16);
    chime(at+.384,n2,.42,.13*volume,.19);
    chime(at+.757,n3,1.12,.154*volume,-.065);
    chime(at+1.516,n4,.54,.11*volume,.12);
}
void arrange(){
    // One-bar pickup plus a breath. Intro signature mirrored by the closing mark.
    arrive(0,.69,38);
    harmony(0,D,2,.92,0);
    motif(0,69,76,73,71,.94);
    harmony(2,Es,1,.75,0);
    pulse(2.24,64,.058,-.41);pulse(2.502,66,.055,.39);pulse(2.755,68,.05,-.3);
    tap(2.4,.94,.13);lift(3,.86,1.16,69);
    kick(2.754,.42);
    // Remy, text entry and confirmation.
    harmony(3,Fs,2,.83,.88); beat(3,0,.78);
    harmony(5,E,2,.79,.92); beat(5,2,.82);
    chime(3.012,69,1.13,.14,-.17);
    chime(3.778,73,.82,.133,.16);
    chime(4.5,76,.48,.105,-.18);
    chime(5.017,71,.95,.132,.16);
    chime(5.762,68,.55,.124,-.18);
    for(double t:{3.936,4.008,4.097,4.194,4.243,4.388,4.537,4.598,4.687,4.829,4.883,5.04,5.122,5.254})
        tap(t,.19+.11*rand1(),noise()*.28,.73+.33*rand1(),true);
    tap(6.35,1.13,.19);lift(7,.71,1.22,73,-1);
    // Test deck: card cascade, then a close-up.
    harmony(7,D,2,1,1);beat(7,1,.95);arrive(7,.72,38);
    harmony(9,Cis,2,.98,1);beat(9,1,.94);
    motif(7,69,76,73,71,1.1);
    chime(9.004,69,.79,.165,-.1);chime(9.375,71,.52,.101,.17);
    chime(9.755,76,1.17,.145,-.12);
    for(int j=0;j<3;j++){
        lift(7.14+j*.148,.172,.34,64+j*2,j==1?-1:1);
        tap(7.126+.148*j,.33,-.46+j*.42,.74+.1*j,true);
    }
    lift(9,.41,.72,76); sparkle(9.045,81,.033,.38);
    lift(11,.66,.92,73,-1);
    // Emmi: accept changes. Alternating melody and interaction tones.
    harmony(11,B,2,.94,.97);beat(11,2,.89);
    harmony(13,Es,2,.88,.95);beat(13,3,.87);
    chime(11.02,74,.86,.132,-.14);chime(11.382,73,.48,.092,.17);
    chime(11.75,69,.84,.112,-.1);
    tap(12.35,.96,-.13);sparkle(12.407,73,.071,.19);
    chime(13.013,71,.94,.135,.09);chime(13.761,69,.61,.112,-.12);
    tap(14.35,1.03,.22);sparkle(14.393,76,.068,.12);
    lift(15,.83,1.13,69);
    // Secure handoff and a restrained two-bar groove for the response.
    harmony(15,Fs,2,.92,.99);beat(15,1,.96);arrive(15,.72,30);
    motif(15,69,76,73,71,.95);
    tap(16.65,1.04,.04); lift(17.1,.38,.77,69,-1);
    harmony(17,Cis,2,.88,.94);beat(17,0,.88);
    chime(17.13,69,.91,.139,-.15); chime(17.76,64,1,.10,.12);
    tap(18.47,.72,-.06,.9);tap(18.623,.65,.14,1.07);
    harmony(19,D,2,.92,.92);beat(19,2,.91);
    chime(19.01,66,.88,.128,-.18);chime(19.386,69,.63,.1,.15);
    chime(19.77,73,.84,.135,-.08);
    tap(20.25,1.05,.12);sparkle(20.32,76,.071,.21);
    lift(21,.65,1.16,73);
    // Wilma: space first, then the result and an ascending final cadence.
    harmony(21,B,2,.84,0);kick(21,.75);arrive(21,.58,35);
    chime(21.024,74,1.23,.154,.03);
    chime(21.774,73,.83,.139,-.18);
    for(int i=0;i<5;i++)pulse(21.99+.188*i,i%2?66:61,.048+.008*i,(i%2?.33:-.33));
    lift(23,1.08,1.22,76,-1);
    harmony(23,D,2,.98,1);beat(23,1,.94);arrive(23,.83,38);
    motif(23,69,76,73,71,1.08);
    sparkle(23.016,81,.04,.25);
    harmony(25,E,2,.91,.89);kick(25,.94);snap(25.507,.95);kick(25.75,.65);kick(26,.78);
    hat(25.26,.86);hat(25.76,.94);hat(26.25,.84,.26);
    chime(25.02,71,.67,.133,-.13);chime(25.39,73,.36,.109,.13);
    tap(25.8,1.15,.09);sparkle(25.846,76,.086,-.14);sparkle(26.013,80,.055,.23);
    lift(27,.94,1.37,76);
    // Brand signature.
    arrive(27,1.1,33);kick(27,.78);harmony(27,A,2.38,1.06,0);
    chime(27.006,69,.84,.168,-.18);
    chime(27.38,76,.85,.156,.21);
    chime(27.757,73,1.87,.179,-.05);
    sparkle(27.762,81,.043,.33);
    sparkle(27.765,76,.045,-.33);
}
struct Allpass {
    vector<double> data;
    int pos=0;
    Allpass(int n):data(n){}
    double run(double x){
        double v=data[pos], y=v-x*.58;
        data[pos]=x+y*.58;
        pos=(pos+1)%data.size();return y;
    }
};
void spaces(){
    // Filtered dotted-eighth reflections. Avoid hard-panning shared transients.
    LP tl,tr,bl,br;
    vector<Stereo> save(N);
    for(int i=0;i<N;i++){
        Stereo r;
        if(i>=18000)r.l=save[i-18000].r;
        if(i>=24000)r.r=save[i-24000].l;
        r.l=tl.run(r.l,.45)-bl.run(r.l,.025);
        r.r=tr.run(r.r,.45)-br.run(r.r,.025);
        save[i]=echo.buf[i]+r*.32;
        mix.buf[i]+=r*.90; room.buf[i]+=r*.39;
    }
    // Eight-line diffuse FDN with pre-delay and a low-cut return.
    int d[]={1373,1597,1777,1873,2027,2213,2467,2729};
    int pos[8]={};
    vector<double> dl[8];
    LP a[8],b[8],lowL,lowR,highL,highR;
    double gain[8];
    for(int j=0;j<8;j++){
        dl[j].resize(d[j]);
        gain[j]=pow(.001,d[j]/(R*1.76));
    }
    Allpass l1(361),l2(263),l3(173),r1(401),r2(229),r3(157);
    for(int i=770;i<N;i++){
        Stereo in=room.buf[i-770];
        double l=l3.run(l2.run(l1.run(in.l-lowL.run(in.l,.019))));
        double r=r3.run(r2.run(r1.run(in.r-lowR.run(in.r,.019))));
        double v[8],sum=0;
        for(int j=0;j<8;j++){
            double x=dl[j][pos[j]];
            v[j]=a[j].run(x,.56)-b[j].run(x,.006);
            sum+=v[j];
        }
        for(int j=0;j<8;j++){
            dl[j][pos[j]]=(v[j]-.25*sum)*gain[j]+.49*(j%2?l:r)*(j<4?1:-1);
            pos[j]=(pos[j]+1)%d[j];
        }
        mix.buf[i].l+=highL.run(.43*(v[0]+v[1]-v[2]-v[3]+v[4]+v[5]-v[6]-v[7]),.69);
        mix.buf[i].r+=highR.run(.43*(v[0]-v[1]+v[2]-v[3]-v[4]+v[5]-v[6]+v[7]),.69);
    }
}
struct Bi {
    double b0,b1,b2,a1,a2,x1=0,x2=0,y1=0,y2=0;
    double run(double x){
        double y=b0*x+b1*x1+b2*x2-a1*y1-a2*y2;
        x2=x1;x1=x;y2=y1;y1=y;return y;
    }
};
struct Meter {
    Bi k1{1.53512485958697,-2.69169618940638,1.19839281085285,-1.69065929318241,.73248077421585};
    Bi k2{1,-2,1,-1.99004745483398,.99007225036621};
    double run(double x){double y=k2.run(k1.run(x));return y*y;}
};
void master(){
    vector<double> env(N);
    for(auto e:kicks){
        for(int j=0;j<15000 && e.first+j<N;j++){
            double t=double(j)/R;
            env[e.first+j]=max(env[e.first+j],e.second*exp(-16*max(0.,t-.039)));
        }
    }
    // Slow downward bus compressor with short lookahead, no hard clip.
    double q=sqrt(.5),w=tau*26/R,cs=cos(w),alpha=sin(w)/2/q;
    Bi hl{(1+cs)*.5/(1+alpha),-(1+cs)/(1+alpha),(1+cs)*.5/(1+alpha),-2*cs/(1+alpha),(1-alpha)/(1+alpha)},hr=hl;
    LP airL,airR,detect;
    vector<double> gr(N);double gain=1;
    for(int i=0;i<N;i++){
        double d=env[i];
        Stereo y=kit.buf[i] + bass.buf[i]*(1-.69*d) + keys.buf[i]*(1-.29*d)+ top.buf[i]*(1-.11*d)
            +atmos.buf[i]*(.97-.4*d)+ effects.buf[i]*1.05+mix.buf[i]*(1.235-.24*d);
        y.l=hl.run(y.l);y.r=hr.run(y.r);
        y.l+=(y.l-airL.run(y.l,.34))*.27;
        y.r+=(y.r-airR.run(y.r,.34))*.27;
        double side=(y.l-y.r)*.282; y.l+=side;y.r-=side;
        y=y*(smooth(i/(R*.006))*smooth((N-i)/(R*.86)));
        double rms=sqrt(detect.run(.5*(y.l*y.l+y.r*y.r),.0014));
        double target=pow(max(1.,rms/.142),-.48);
        gain+=(target-gain)*(target<gain?.0039:.000164);
        gr[i]=gain;
        mix.buf[i]=y;
    }
    for(int i=0;i<N;i++){
        Stereo y=mix.buf[i]*(gr[min(N-1,i+170)]*1.22);
        mix.buf[i]={.934*tanh(y.l/.934),.934*tanh(y.r/.934)};
    }
}
void out(){
    FILE *fd=fopen("score.wav","wb");
    auto w16=[&](uint16_t x){fputc(x&255,fd);fputc(x>>8,fd);};
    auto w32=[&](uint32_t x){w16(x&65535);w16(x>>16);};
    fwrite("RIFF",1,4,fd);w32(36+N*4);fwrite("WAVEfmt ",1,8,fd);
    w32(16);w16(1);w16(2);w32(R);w32(R*4);w16(4);w16(16);fwrite("data",1,4,fd);w32(N*4);
    double pk=0,sq=0,loud=0,corr=0,local=0;
    Meter l,r;
    for(int i=0;i<N;i++){
        auto v=mix.buf[i];
        double m=l.run(v.l)+r.run(v.r);
        loud+=m;local+=m;corr+=v.l*v.r;
        for(double x:{v.l,v.r}){
            pk=max(pk,abs(x)); sq+=.5*x*x;
            int k=lround(32767*x+.5*(noise()+noise()));w16(uint16_t(k));
        }
        if((i+1)%R==0){printf("%02d %.1f  ",(i+1)/R,-.691+10*log10(local/R));if((i+1)%(5*R)==0)printf("\n");local=0;}
    }
    fclose(fd);
    printf("Peak %.2f dBFS, RMS %.2f dBFS, ungated %.2f LUFS, stereo correlation %.3f\n",20*log10(pk),10*log10(sq/N),-.691+10*log10(loud/N),corr/sq);
}
int main(){arrange();spaces();master();out();}
