// Dialogue edit for Anheben. Use the approved GradeCrew mono 48kHz PCM assets.
// clang++ -O3 -std=c++17 mix.cpp -o mix && ./mix
#include <algorithm>
#include <array>
#include <cassert>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstring>
#include <string>
#include <vector>
using namespace std;
constexpr int R=48000, N=30*R;
constexpr double tau=6.283185307179586;
double smooth(double t){t=min(1.,max(0.,t));return t*t*(3-2*t);}
double db(double x){return 20*log10(max(1e-10,x));}
double lin(double x){return pow(10.,x/20.);}
struct Filter {
    double b0,b1,b2,a1,a2,x1=0,x2=0,y1=0,y2=0;
    double run(double x){
        double y=b0*x+b1*x1+b2*x2-a1*y1-a2*y2;
        x2=x1;x1=x;y2=y1;y1=y;return y;
    }
};
Filter hp(double freq){
    double p=tau*freq/R,c=cos(p),a=sin(p)/sqrt(2.);
    return {(.5+c*.5)/(1+a),-(1+c)/(1+a),(.5+c*.5)/(1+a),-2*c/(1+a),(1-a)/(1+a)};
}
Filter peak(double freq,double q,double level){
    double p=tau*freq/R,c=cos(p),a=sin(p)/(2*q),k=lin(level*.5),d=1+a/k;
    return {(1+a*k)/d,-2*c/d,(1-a*k)/d,-2*c/d,(1-a/k)/d};
}
struct K {
    Filter f{1.53512485958697,-2.69169618940638,1.19839281085285,-1.69065929318241,.73248077421585};
    Filter g{1,-2,1,-1.99004745483398,.99007225036621};
    double run(double x){double y=g.run(f.run(x));return y*y;}
};
vector<double> read(const char* path,int channels){
    FILE *f=fopen(path,"rb");assert(f);
    unsigned char h[44];
    if(fread(h,1,44,f)!=44)abort();
    assert(memcmp(h,"RIFF",4)==0 && memcmp(h+36,"data",4)==0 && h[20]==1 && h[22]==channels && h[24]+256*h[25]==R && h[34]==16);
    vector<double> x;int16_t k;
    while(fread(&k,2,1,f)==1)x.push_back(k/32768.);
    fclose(f);return x;
}
vector<double> voice(N),duck(N);
void talk(string id,double position,double target,double lead,double tail,double level){
    auto v=read(("../assets/"+id+".wav").c_str(),1);
    int n=v.size(),origin=lround(position*R);
    bool emmi=id=="emmi",remy=id=="remy";
    Filter cut=hp(remy?84:110),box=peak(remy?345:510,1.1,remy?-1.35:-.72),
    clarity=peak(3010,.72,remy?1.55:emmi?.62:1.04),sibilance=peak(7530,.92,emmi?-1.9:-1.);
    // Anticipate large vowels and level quiet endings before broad-band compression.
    vector<double> p(n+1);
    for(int i=0;i<n;++i){
        double t=double(i)/R,ride=0;
        if(emmi)ride=-3.3*smooth((t-1.08)/.19)+5.2*smooth((t-1.52)/.13)+3.6*smooth((t-1.84)/.23);
        if(remy)ride=1.6*smooth((t-1.33)/.14)-1.6*smooth((t-1.68)/.14);
        if(!remy&&!emmi)ride=1.5*smooth((t-1.16)/.18);
        v[i]=sibilance.run(clarity.run(box.run(cut.run(v[i]))))*lin(ride)*smooth(i/390.)*smooth((n-i)/640.);
        p[i+1]=p[i]+v[i]*v[i];
    }
    K k; double loudness=0,coeff=1;
    for(int i=0;i<n;i++){
        int a=max(0,i-1680),b=min(n,i+900);
        double rms=sqrt((p[b]-p[a])/(b-a));
        double g=lin(-.55*max(0.,db(rms)+31.));
        coeff+=(g-coeff)*(g<coeff?.0038:.00038);
        v[i]*=coeff;
        loudness+=k.run(v[i]);
    }
    double l=-.691+10*log10(2*loudness/n),gain=lin(target-l);
    for(int i=0;i<n;i++)voice[origin+i]+=gain*v[i];
    printf("%s at %.3f, %.2f LUFS to %.2f LUFS\n",id.c_str(),position,l,target);
    // Downbeat rolls through before each phrase, return to full level by the next shot.
    for(int i=origin-R;i<origin+n+R;i++){
        double t=double(i-origin)/R;
        double e=smooth((t-lead+.225)/.225)*smooth((tail+.398-t)/.398);
        duck[i]=max(duck[i],e*level);
    }
}
int main(){
    auto track=read("score.wav",2);assert(track.size()==2*N);
    talk("remy",3.2,-14.5,.117,2.707,1.);
    talk("emmi",11.1,-14.8,.047,2.57,1.03);
    talk("wilma-points",22.,-14.65,.066,1.88,.97);
    // Retain low-end movement and a little more width while carving room for speech.
    Filter high=hp(162),low=hp(5680);
    K left,right;
    double peak=0,loud=0,local=0;
    for(int i=0;i<N;i++){
        double l=track[2*i],r=track[2*i+1],m=(l+r)*.5,s=(l-r)*.5;
        double bass=m-high.run(m),air=low.run(m),center=m-bass-air,d=duck[i];
        double main=bass*lin(-6.9*d)+air*lin(-9.75*d)+center*lin(-11.45*d)+voice[i];
        s*=lin(-7.6*d);
        // Gentle rounded peak protection, transparent below -4 dBFS.
        auto soft=[](double x){return abs(x)<.63?x:copysign(.63+.20*tanh((abs(x)-.63)/.20),x);};
        l=track[2*i]=soft(main+s); r=track[2*i+1]=soft(main-s);
        peak=max({peak,abs(l),abs(r)});
        double z=left.run(l)+right.run(r);
        local+=z;loud+=z;
        if((i+1)%R==0){printf("%02d %.1f  ",(i+1)/R,-.691+10*log10(local/R));if((i+1)%(5*R)==0)printf("\n");local=0;}
    }
    FILE *input=fopen("score.wav","rb"),*out=fopen("mix.wav","wb");
    unsigned char h[44];if(fread(h,1,44,input)!=44)abort();fwrite(h,1,44,out);fclose(input);
    for(double x:track){int16_t k=lround(x*32768);fwrite(&k,2,1,out);}
    fclose(out);
    printf("Peak %.2f dBFS, integrated (ungated) %.2f LUFS\n",db(peak),-.691+10*log10(loud/N));
}
