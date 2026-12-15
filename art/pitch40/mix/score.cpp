// "Pausenfunk" • original GradeCrew pitch cue at 120 BPM. All instruments are synthesized here.
// clang++ -O3 -std=c++17 -ffast-math score.cpp -o score && ./score
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <vector>
using namespace std;
constexpr int R=48000, N=R*40;
constexpr double tau=6.283185307179586;
double clip(double x){return min(1.,max(0.,x));}
double ramp(double x){x=clip(x);return x*x*(3-2*x);}
double hz(double k){return 440.*exp2((k-69)/12.);}
double sn(double p){return sin(p*tau);}
uint32_t seed=720319;
double ns(){seed^=seed<<13;seed^=seed>>17;seed^=seed<<5;return double(seed)/2147483648.-1;}
struct LP {
 double z=0.;
 double run(double x,double f){z+=f*(x-z);return z;}
};
struct Pair{
 double l=0,r=0;
 Pair operator*(double k) const {return {l*k,r*k};}
 Pair operator+(Pair x)const{return {l+x.l,r+x.r};}
 Pair& operator+=(Pair x){l+=x.l;r+=x.r;return *this;}
};
Pair drum[N], low[N], git[N], horn[N],perc[N],aux[N],echo1[N],tail[N],mix[N];
double side[N];
template<class F> void play(Pair* dest,double at,double len,double gain,double pan,double fx,double delay,F wave){
 int st=round(at*R),n=min(int(round(len*R)),N-st);
 Pair a={gain*sqrt(1-pan),gain*sqrt(1+pan)};
 for(int i=max(0,-st);i<n;i++){
   double x=wave(i/double(R))*ramp((n-i)/(R*.004));
   Pair p=a*x;
   dest[st+i]+=p;aux[st+i]+=p*fx;echo1[st+i]+=p*delay;
 }
}
void kick(double at,double v){
 LP b;
 play(drum,at,.34,v*.82,0,.053,0,[&](double t){
  double q=sn(51*t+1.15*(1-exp(-130*t))+.87*(1-exp(-22*t))+.12);
  double tick=ns()*.62*exp(-495*t)+.21*sn(1420*t)*exp(-780*t);
  double p=.93*q*exp(-15*t)*ramp(t/.0014)+.12*sn(137*t)*exp(-47*t);
  return tanh(1.7*p)*.78+b.run(tick,.64);
 });
 for(int j=round(at*R);j<min(N,int((at+.24)*R));j++)if(j>=0){
    double t=j/double(R)-at;side[j]=max(side[j],v*ramp(t/.003)*exp(-16*t));
 }
}
void snare(double at,double v,bool clap){
 double k=1+ns()*.03;
 LP b,h,s;
 play(drum,at,.38,v*.77,-.08,.22,0,[&](double t){
   double q=ns(), low=b.run(q,.125),mid=h.run(q,.69);
   double r=mid-low+.33*(q-mid);
   double tone=.63*sn(192*k*t+.26*(1-exp(-500*t)))*exp(-25*t)+.26*sn(329*t)*exp(-37*t)+.15*sn(535*t)*exp(-44*t);
   return .76*tanh(1.43*(tone+1.18*r*exp(-15.8*t)+.26*sn(982*t)*exp(-124*t)));
 });
 if(!clap)return;
 for(int j=0;j<3;j++){
   LP t1,t2;
   double d=at-.01+j*.013;
   play(perc,d,.28,v*(j==2?.70:.47),.39*ns(),.34,0,[&](double t){
     double a=ns(),p=t1.run(a,.40)-t2.run(a,.084);
     return p*ramp(t/.0006)*(exp(-125*t)+.58*(j==2)*exp(-24*t));
   });
 }
}
void cym(double at,double v,double len,double pan,bool crash=false){
 LP hi,mid,lo;
 play(perc,at,len*5+.05,v*(crash?.36:.29),pan,.14,0,[&](double t){
    double w=ns();
    double grain=0.;
    for(double f:{3557.,4671.,5419.,6873.,7358.,8591.})grain+=sn(f*t+.53*sn((f*1.7+113)*t));
    double x=.138*grain+w;
    double a=mid.run(x,.90)-hi.run(x,crash?.29:.59);
    return (a*.66+.31*(w-lo.run(w,.64)))*ramp(t/.0007)*(.34*exp(-309*t)+.85*exp(-t/len));
 });
}
void tom(double at,int note,double v,double pan){
 LP l;
 play(drum,at,.41,v*.56,pan,.22,0,[&](double t){
   return .79*tanh(1.38*(sn(hz(note)*t+.54*(1-exp(-89*t)))+.24*sn(1.43*hz(note)*t))*exp(-12*t))+l.run(ns(),.72)*exp(-228*t);
 });
}
void shaker(double t,double v,double pan){
 LP h;
 play(perc,t,.127,.106*v,pan,.13,0,[&](double s){
   double x=ns();return (x-h.run(x,.55))*ramp(s/.019)*exp(-max(0.,s-.019)*38);
 });
}
void slap(double at,int k,double len,double v,bool pop=false,double slide=0){
 double f=hz(k);
 LP l,h,mid;
 play(low,at,len+.13,.492*v,0,.019,0,[&](double t){
  double q=f*(t + .00082*(1-exp(-260*t)) + .019*(exp2(slide/12.)-1)*(1-exp(-t/.019)));
  q+=.0013*sn(t*4.4);
  double y=.74*sn(q)+.34*sn(q*2.0006+.08)+.12*sn(q*3.001)+.068*sn(q*4.003);
  double noise=ns(),x=noise-h.run(noise,.14);
  double growl=.22*sn(q*5.01)+.18*sn(q*7.023+.18)+.14*sn(10.03*q+.14*sn(q*1.997));
  double p=l.run(y+growl*exp(-15*t)*(pop?2.:1),.115)+x*exp(-295*t)*(pop?.32:.12);
  double gate=ramp(t/.0013)*exp(-1.67*t)*exp(-max(0.,t-len)*(pop?57:47));
  return .9*tanh(1.55*p)*gate;
 });
}
// Plucked pickups at bridge and neck. A short inharmonic attack with damped string and fret release.
void stringnote(double at,double k,double len,double v,double pan,bool mute,bool lead=false){
 double f=hz(k+ns()*.018),pluck=.118+ns()*.029,pickup=.26+ns()*.022;
 array<double,18> a{};
 for(int j=1;j<=18;j++)a[j-1]=sin(j*3.14159265358979*pluck)*sin(j*3.14159265358979*pickup)*pow(j,-.91);
 LP lp,hp,g;
 play(git,at,len+.20,v*(mute?.154:.181),pan,lead?.24:.126,lead?.22:.031,[&](double t){
   double p=f*t+.09*(1-exp(-48*t))*(mute?1.:.44)+.003*sn(t*4.3);
   double y=0.;
   for(int j=1;j<=18;j++)y+=a[j-1]*sn(p*j*(1+.000018*j*j))*exp(-(1.8+j*.92)*t);
   double q=ns();
   double x=(y+(q-hp.run(q,.16))*exp(-185*t)*(mute?.39:.18))*ramp(t/.0008);
   x*=exp(-max(0.,t-len)*(mute?125.:(lead?27.:52.)));
   double y1=g.run(tanh(x*2.36),.425);
   return y1-lp.run(y1,.016);
 });
}
struct Chord{int bass;array<int,4> notes;};
const Chord E={28,{55,62,66,71}}, A={33,{55,61,64,71}}, D={38,{54,60,64,71}}, C={36,{55,59,62,64}}, G={31,{54,59,62,69}}, B={35,{57,62,66,71}}, Em={28,{55,59,62,66}};
void strum(double at,const Chord &ch,double len,double v,double pan,bool mute=false,bool up=false){
 for(int i=0;i<4;i++)stringnote(at+i*(.00335+ns()*.00058),ch.notes[up?3-i:i],len,v*(.94+.08*ns()),pan,mute);
}
void chop(double at,double gain,double pan){
 LP hp,lp;
 play(git,at,.067,.4*gain,pan,.149,0,[&](double t){
  double v=ns();double u=lp.run(v,.431)-hp.run(v,.069);
  return u*ramp(t/.002)*exp(-68*t)*(1+sn(143*t)*.46);
 });
}
// Three horn voices: close harmony, deliberate stagger, brass edge opens on the accent.
void sax(double at,double k,double len,double v,double pan,double bright){
 double f=hz(k+ns()*.041);
 LP l,m;double phase0=ns()*.15;
 play(horn,at,len+.27,v*.156,pan,.226,.083,[&](double t){
  double e=ramp(t/.016)*exp(-max(0.,t-len)*30);
  double q=f*t+phase0-f*.00176*(1-exp(-56*t))+.037*sn(5.2*t)*ramp((t-.05)/.2);
  q-=min(.28,max(0.,t-len))*1.36;
  double y=0.,open=.48+.42*e+.14*exp(-24*t);
  for(int j=1;j<=13;j++){
    double x=f*j;
    double tone=(1+.32*exp(-pow((x-955)/274,2.))+bright*.4*exp(-pow((x-1700)/440,2.)));
    y+=sn(q*j+.025*sn(5*q))*tone*pow(open*.913,j-1)/pow(j,.9);
  }
  return tanh(l.run(y+.042*ns(),.272)*1.45)*e*(.71+.28*exp(-19*t));
 });
}
void brass(double at,int k,int third,double len,double v){
 sax(at-.006,k-12,len*.93,v*.82,-.24,.32);
 sax(at+.005,k-third,len*.91,v*.78,.24,.63);
 sax(at,k,len,v*.94,.01,.95);
}
void organ(double at,const Chord &ch,double len,double v){
 for(int k:ch.notes){
  double f=hz(k-12),phase=ns();
  play(git,at,len+.26,v*.052,ns()*.38,.3,.06,[&](double t){
    double p=f*t+phase+.019*sn(4.86*t);
    return (sn(p)+.72*sn(p*2)+.32*sn(p*3)+.21*sn(p*4.01)+.12*sn(6*p))*ramp(t/.05)*exp(-max(0.,t-len)*17)*(.87+.09*sn(5.04*t));
  });
 }
}
double grid(int n){return n*.125+(n%2?.014:0);}
void band(double t,const Chord &ch,int p,double v,bool fill=false){
 bool odd=p%2;
 int root=ch.bass;
 for(int i=0;i<16;i++){
   if(fill&&i>=12)break;
   double at=t+grid(i);
   if(i==0||i==6||i==8||i==(odd?11:13)||(!odd&&i==3))
     kick(at,v*((i%4==0)?1.:.81));
   if(i==4||i==12)snare(at+.007,v,i==12||p>=2);
   if(i==(odd?3:7)||i==14)snare(at+.008,v*.18,false);
   if(i%2==0||i==3||i==11){
       bool open=(i==14&&odd)||(i==6&&p>1);
       cym(at+ns()*.005,v*(open?.85:(i%4==2?.86:i%4==0?.66:.43)),open?.094:.026,-.34);
   }
   if(i%2&&p>0)shaker(at-.015+ns()*.005,v*(i%4==3?1.:.58),.46);
 }
 if(fill){
   snare(t+1.51,v,true);
   tom(t+1.651,53,.81*v,-.45);tom(t+1.751,48,.84*v,.04);tom(t+1.876,41,.93*v,.56);
 }
 double g=(root>=35?.89:1)*v;
 slap(t,root,odd?.25:.30,g,0,odd?0:-2);
 slap(t+grid(3),root+12,.070,.74*g,true);
 slap(t+grid(5),root+7,.080,.67*g);
 slap(t+.75,root,.15,g);
 slap(t+1,root+12,.136,.82*g,true);
 slap(t+grid(10),root+7,.141,.71*g);
 if(!fill){
  if(odd)slap(t+grid(11),root,.157,.82*g);
  else slap(t+grid(13),root,.089,.88*g);
  slap(t+grid(14),root+10,.069,.61*g,true);
  slap(t+grid(15),root+12,.052,.77*g,true);
 }
 double a=.89*v;
 if(!odd)strum(t+.004,ch,.108,.82*a,-.49);
 strum(t+.249,ch,.078,a,-.57,false,true);
 chop(t+.396,.84*a,-.48);
 strum(t+grid(5),ch,.039,a*.73,-.6,true,true);
 if(odd)strum(t+.742,ch,.117,.92*a,-.55);
 else strum(t+grid(7),ch,.093,a,-.46,false,true);
 strum(t+1.25,ch,.083,a,-.57);
 if(!fill){
   chop(t+1.51,a,-.42);strum(t+grid(14),ch,.061,.9*a,-.51,false,true);
 }
 if(p>0){
    strum(t+grid(3)+.009,ch,.079,.76*a,.61,true);
    strum(t+grid(6)+.012,ch,.135,.63*a,.53,false,true);
    strum(t+1.019,ch,.063,.76*a,.57,true);
    if(!fill)strum(t+grid(13),ch,.106,.76*a,.55,false,true);
 }
}
void theme(double t,double v){
 brass(t,71,4,.176,v);
 brass(t+.374,74,3,.104,v*.87);
 brass(t+.753,76,5,.284,v);
 brass(t+1.254,79,3,.109,v*.90);
 brass(t+1.626,76,5,.107,v*.84);
 brass(t+1.878,74,3,.081,v*.75);
 brass(t+2,73,4,.242,v);
 brass(t+2.5,71,4,.13,v*.84);
 brass(t+2.87,69,5,.28,v*.92);
}
void answer(double t,double v,int transpose=0){
 for(auto [i,k]:vector<pair<int,int>>{{0,64},{3,67},{5,69},{6,71},{9,74},{11,71},{12,69},{14,67}})
   stringnote(t+grid(i),k+transpose,.125,v*(i%2?.91:1.04),.27,false,true);
}
void arrange(){
 // Freeze frame into a two-beat count-in.
 for(int i=0;i<4;i++){chop(1+.25*i,.88,-.25);cym(1+.25*i,.69,.029,.22);}
 snare(1.51,.85,true);snare(1.75,.65,false);snare(1.89,.5,false);
 slap(1.75,35,.074,.84);slap(1.89,38,.071,.76);
 band(2,E,2,.98);band(4,A,3,1,true);theme(2,1.10);cym(2, .95,.49,.35,true);
 band(6,C,0,.84);band(8,D,1,.87,true);organ(6,C,1.44,.76);organ(8,D,1.41,.84);
 // Three cards enter to the answering horn section.
 band(10,E,2,1);band(12,A,3,1);theme(10,1.12);
 cym(10,.93,.49,.48,true);stringnote(13.45,64,.114,1.05,.34,false,true);
 stringnote(13.643,67,.082,1.08,.27,false,true);stringnote(13.76,69,.15,.98,.30,false,true);
 band(14,C,0,.87);band(16,D,1,.91,true);
 organ(14,C,1.48,.63);organ(16,D,1.26,.74);
 brass(17.39,69,5,.091,.72);brass(17.77,71,5,.15,.87);
 kick(18,1);slap(18,31,.32,1);strum(18,G,.28,1.11,-.44);
 brass(18,74,3,.53,1.12);cym(18,1,.4,.32,true);snare(18.5,.87,true);
 // Take a breath for the second bell. Drum break to launch the classroom sequence.
 cym(19.25,.67,.085,-.33);snare(19.51,.9,true);snare(19.77,.68,false);
 kick(19.75,.73);tom(19.891,44,.95,.23);
 band(20,E,3,1);band(22,A,2,.99);cym(20,.84,.35,.36,true);
 answer(20,1.43);brass(21.86,76,5,.1,.79);brass(22,73,4,.19,1);brass(22.36,71,4,.19,.91);brass(22.75,69,5,.36,.91);
 band(24,G,2,.97);band(26,C,3,.99,true);organ(24,G,1.62,.87);answer(24,1.44,-5);
 brass(25.88,71,4,.11,.91);brass(26,72,5,.21,1);brass(26.39,76,4,.13,.8);
 brass(26.75,79,3,.29,.88);brass(27.27,76,4,.154,.72);
 band(28,E,2,1);band(30,A,3,1,true);theme(28,1.03);cym(28,.92,.4,.41,true);
 band(32,C,0,.84);band(34,D,1,.89,true);organ(32,C,1.46,.75);organ(34,D,1.35,.85);
 // Syncopated ascent and the final G6 lockup.
 brass(34.85,69,5,.14,.63);brass(35.26,71,5,.13,.85);
 kick(36,.97);snare(36.255,.67,true);kick(36.495,.97);
 cym(36.75,.83,.089,-.24);
 for(int i=0;i<4;i++){int k[]={38,40,42,45};slap(36+.25*i,k[i],.14,.91);strum(36+.25*i,D,.074,.79,-.43);}
 brass(36,69,5,.144,.86);brass(36.49,71,5,.14,.81);brass(36.75,72,6,.16,.9);
 kick(37,1);slap(37,31,.283,1);strum(37,G,.286,1,-.38);
 cym(37,1,.45,.37,true);brass(37,74,3,.164,1.07);
 snare(37.39,.87,true);strum(37.375,G,.138,.93,.4,true,true);slap(37.375,43,.119,.8,true);
 brass(37.38,76,4,.128,.86);
 kick(37.75,.96);snare(37.763,.96,true);slap(37.75,31,1.33,1.02);
 brass(37.75,79,5,.61,1.0);cym(37.75,.98,.45,-.49,true);
 strum(37.75,G,.76,1.17,-.41);strum(37.769,G,.75,.91,.38,false,true);organ(37.763,G,1.13,.97);
}
void finish(){
 // Eight-tap feedback delay network and two high-passed dotted-eighth echoes.
 int t[8]={1459,1667,1789,1987,2099,2309,2557,2897};double line[8][3300]={},state[8]={};
 LP left,right,lowleft,lowright,outL,outR;
 for(int j=0;j<N;j++){
    double total=0,l=0,r=0;
    for(int k=0;k<8;k++){
       state[k]+=.57*(line[k][j%t[k]]-state[k]);total+=state[k];
       l+=state[k]*((k&1)?1:-1);r+=state[k]*((k&2)?1:-1);
    }
    double v=(aux[j].l+aux[j].r)*.5;
    for(int k=0;k<8;k++)line[k][j%t[k]]=.672*(state[k]-.25*total)+v*((k&4)?1:-1);
    Pair z=echo1[j];z.l=left.run(z.l-lowleft.run(z.l,.03),.36);z.r=right.run(z.r-lowright.run(z.r,.03),.36);
    if(j+R*3/8<N)tail[j+R*3/8]+=Pair{z.r,z.l}*.77;
    if(j+R*3/4<N)tail[j+R*3/4]+=z*.32;
    tail[j]+=Pair{l,r}*.196;
    Pair p=drum[j]+perc[j]+low[j]*(1.-.44*side[j])+(git[j]+horn[j]+tail[j])*(1.-.19*side[j]);
    p.l-=outL.run(p.l,.0021);p.r-=outR.run(p.r,.0021);
    mix[j]=p;
 }
 // Linked compressor with lookahead, no normalization between sections.
 double env=.27,pk=0;
 for(int j=0;j<N;j++){
   Pair p=mix[min(j+96,N-1)];double s=max(abs(p.l),abs(p.r));
   env+=(s-env)*(s>env?.016:.00030);
   double gain=pow(.37/max(.37,env),.49)*ramp((N-j)/(.69*R));
   p=mix[j]*gain;mix[j]={tanh(1.24*p.l),tanh(1.24*p.r)};
   pk=max(pk,max(abs(mix[j].l),abs(mix[j].r)));
 }
 FILE*f=fopen("music.f32","wb");
 for(auto p:mix){float a[2]={(float)(p.l/pk),(float)(p.r/pk)};fwrite(a,4,2,f);}
 fclose(f);
}
int main(){arrange();finish();}
