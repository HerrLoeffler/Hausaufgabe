// Soft visibility from a dome of directional depth maps in each character's rest pose.
#include <vector>
#include <cstdio>
#include <cmath>
#include <algorithm>
using namespace std;
struct Pt {float x,y,z;
 Pt operator-(Pt b)const{return {x-b.x,y-b.y,z-b.z};}
 Pt operator+(Pt b)const{return {x+b.x,y+b.y,z+b.z};}
 Pt operator*(float f)const{return {x*f,y*f,z*f};}
 float dot(Pt b)const{return x*b.x+y*b.y+z*b.z;}
 Pt cross(Pt b)const{return {y*b.z-z*b.y,z*b.x-x*b.z,x*b.y-y*b.x};}
 Pt unit()const{return *this*(1.f/sqrtf(max(.0000001f,dot(*this))));}
};
struct tri{int a,b,c;};
constexpr int S=896;
int main(){
 int N,T;if(fread(&N,4,1,stdin)!=1||fread(&T,4,1,stdin)!=1)return 1;
 vector<Pt> p(N),n(N),q(N),occ(N);
 vector<tri> tt(T);vector<float>d(S*S);
 if(fread(p.data(),12,N,stdin)!=N||fread(n.data(),12,N,stdin)!=N||fread(tt.data(),12,T,stdin)!=T)return 2;
 const Pt key=Pt{-.74f,-.79f,1.08f}.unit();
 const int M=84;
 for(int view=0;view<M;view++){
  float f=(view+.5f)/M;
  float z=1-2*f,r=sqrt(1-z*z),theta=view*2.399963f;
  Pt w={r*cosf(theta),r*sinf(theta),z};
  Pt u=Pt{0,0,1}.cross(w).unit(),v=w.cross(u);
  float scale=S/3.5f;
  fill(d.begin(),d.end(),-1000.f);
  for(int j=0;j<N;j++){
   Pt t=p[j]-Pt{0,0,1};q[j]={u.dot(t)*scale+S*.5f,v.dot(t)*scale+S*.5f,w.dot(t)};
  }
  for(auto face:tt){
   Pt a=q[face.a],b=q[face.b],c=q[face.c];
   int x0=max(0,int(ceil(min(a.x,min(b.x,c.x))))),y0=max(0,int(ceil(min(a.y,min(b.y,c.y)))));
   int x1=min(S-1,int(max(a.x,max(b.x,c.x)))),y1=min(S-1,int(max(a.y,max(b.y,c.y))));
   if (x1<x0||y1<y0)continue;
   b=b-a;c=c-a;float div=b.x*c.y-c.x*b.y;if(abs(div)<1e-7)continue;float inv=1.f/div;
   for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){
    float s=((x-a.x)*c.y-(y-a.y)*c.x)*inv;
    float t=((y-a.y)*b.x-(x-a.x)*b.y)*inv;
    if(s>=0&&t>=0&&s+t<=1) d[y*S+x]=max(d[y*S+x],a.z+b.z*s+c.z*t);
   }
  }
  for(int j=0;j<N;j++){
   float dp=w.dot(n[j]);if(dp<.02)continue;
   auto a=q[j];int x=int(a.x+.5f),y=int(a.y+.5f);
   if(x<0||x>=S||y<0||y>=S)continue;
   float gap=d[y*S+x]-a.z;
   float shadow=clamp((gap-.007f/dp)*140.f,0.f,1.f);
   if(w.z<0&&p[j].z<-.15*w.z)shadow=max(shadow,1.f-p[j].z/(-.15f*w.z));
   occ[j].x+=shadow*dp;occ[j].y+=dp;
   occ[j].z+=shadow*dp*powf(max(0.f,w.dot(key)),5.f);
  }
 }
 fwrite(occ.data(),12,N,stdout);
}
