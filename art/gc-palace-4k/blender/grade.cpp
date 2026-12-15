// Display-referred finishing pass for the Glasshouse light and camera.
#include <cmath>
#include <algorithm>
#include <vector>
using namespace std;
inline unsigned char clip(float p){return (unsigned char)clamp(p+.5f,0.f,255.f);}
extern "C" void finish(unsigned char *data,int w,int h,float t){
 const int a=16, nx=w/a, ny=h/a;
 vector<float> small(nx*ny),tmp(nx*ny);
 for(int y=0;y<ny;y++)for(int x=0;x<nx;x++){
    int val=0;
    for(int v=0;v<a;v+=2){
        auto p=data+((y*a+v)*w+x*a)*3;
        for(int i=0;i<a;i+=2,p+=6)val+=max(0,p[0]+p[1]*2+p[2]-650);
    }
    small[y*nx+x]=float(val)/(a*a*370.f);
 }
 for(int n=0;n<3;n++)for(int d=0;d<2;d++){
   for(int y=0;y<ny;y++)for(int x=0;x<nx;x++){
       float sum=0;
       for(int r=-3;r<=3;r++)sum+=small[clamp(y+r*d,0,ny-1)*nx+clamp(x+r*(1-d),0,nx-1)];
       tmp[y*nx+x]=sum/7;
   }
   swap(tmp,small);
 }
 float sx=.834+.045*sin(t*.75+.28),sy=.09+.032*cos(.96*t);
 float warmth=.68+.32*(t/20.);
 for(int y=0;y<h;y++){
   float fy=float(y)/h,py=fy-.51f;
   float by=clamp((y+.5f)/a-.5f,0.f,ny-1.01f);int j=int(by);by-=j;
   float *v=&small[j*nx];
   for(int x=0;x<w;x++){
      float fx=float(x)/w,px=fx-.50f;
      auto p=data+(y*w+x)*3;
      float bx=clamp((x+.5f)/a-.5f,0.f,nx-1.01f);int i=int(bx);bx-=i;
      float blur=(1-by)*(v[i]+bx*(v[i+1]-v[i]))+by*(v[i+nx]+bx*(v[i+nx+1]-v[i+nx]));
      float r=p[0],g=p[1],b=p[2];
      float q=px*px*1.38f+py*py;
      float vig=1.029f-.61f*q*q-.128f*q;
      float dr=(fx-sx)+.38f*(fy-sy);
      float d=(fx-sx)*(fx-sx)*2.8f+(fy-sy)*(fy-sy);
      float haz=warmth*(.32f/(1+25*d)+.077f/(1+340*dr*dr)+.065f/(1+1320*(dr+.13f)*(dr+.13f)));
      float bloom=.235f*blur;
      float lift=(r+g+b)*.00130719f;
      float k=vig*(1-.52f*haz-.53f*bloom);
      p[0]=clip((1.057f*r-6+lift*11)*k+242*(haz+bloom));
      p[1]=clip((1.028f*g-4+lift*3)*k+185*(haz+bloom));
      p[2]=clip((.965f*b+3-lift*5)*k+99*(haz+bloom));
   }
 }
}
