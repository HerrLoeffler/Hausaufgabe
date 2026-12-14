#pragma once
#include <CoreGraphics/CoreGraphics.h>
#include <cmath>

static inline void palm(CGContextRef c, double x, double y, double s, int variant, double t) {
    if (std::abs(s) < .008) return;
    CGContextSaveGState(c);
    CGContextTranslateCTM(c,x,y);
    CGContextScaleCTM(c,(variant&1)?-s:s,s);
    auto ink=[&](unsigned rgb, double alpha=1.) {
        CGContextSetRGBFillColor(c,(rgb>>16)/255.,((rgb>>8)&255)/255.,(rgb&255)/255.,alpha);
    };
    auto oval=[&](double u,double v,double a,double b) {
        CGContextFillEllipseInRect(c,CGRectMake(u-a,v-b,2*a,2*b));
    };
    auto m=[&](double u,double v){CGContextMoveToPoint(c,u,v);};
    auto l=[&](double u,double v){CGContextAddLineToPoint(c,u,v);};
    auto q=[&](double a,double b,double u,double v){CGContextAddQuadCurveToPoint(c,a,b,u,v);};
    auto fill=[&](){CGContextClosePath(c);CGContextFillPath(c);};
    ink(0x073f39,.15);oval(-6,-1,76,9);
    ink(0x073f39,.23);oval(0,-2,49,6);
    const double sw=std::sin(t*1.35+variant*1.625);
    const double ax=-17+2.35*sw, ay=-239+(variant%3)*8;
    auto stem=[&](double a,double b,double k,double w) {
        ink(0x3d633b);m(k-w,-74);q(k-w+7,b*.74,a-2,b);l(a+3,b);q(k+w+6,b*.74,k+w,-74);fill();
        ink(0xb8bd66);m(k+2,-74);q(k+w+1,b*.74,a+2,b);q(k+w+6,b*.74,k+w,-74);fill();
    };
    stem(ax,ay,1,7);stem(34,-160,15,4);
    // Arching midribs and tapered, alternating leaflets.
    auto frond=[&](double a,double b,double dx,double dy,double lift,int shade,int count) {
        const unsigned leaf[]={0x0d4b46,0x126056,0x308374,0x559b71,0x80ae78,0xadc681};
        double h=.5*dx+std::copysign(lift*.155,dx), k=.5*dy-lift;
        const double wind=sw*1.7+std::sin(t*1.58+dx)*1.3;
        dx+=wind;dy+=wind*.35;
        const double span=std::sqrt(dx*dx+dy*dy)+.36*lift;
        ink(leaf[shade]);m(a-1.6,b);q(a+h-2,b+k,a+dx,b+dy);q(a+h+2,b+k+1,a+1.6,b+1);fill();
        if(std::abs(s)<.18) count=4;
        for(int side=-1;side<=1;side+=2) {
            ink(leaf[shade+(side<0?1:0)]);
            for(int i=0;i<count;i++){
                double f=.035+(.87*i+.17*(side+1))/count;
                double u=a+f*(2*(1-f)*h+f*dx), v=b+f*(2*(1-f)*k+f*dy);
                double tx=h+f*(dx-2*h),ty=k+f*(dy-2*k);
                double z=1./std::sqrt(tx*tx+ty*ty+1.);
                tx*=z;ty*=z;
                double len=span*(.145+.162*std::sin(3.141593*(f+.075)))*(1-.32*f);
                double nx=-ty*side,ny=tx*side;
                double px=u+len*((.46+.47*f)*tx+.67*nx);
                double py=v+len*((.46+.47*f)*ty+.67*ny+.38);
                double w=(.14+.025*(count<6))*len;
                double bx=(u+px)*.5,by=(v+py)*.5-.21*len;
                m(u-.7*nx,v-.7*ny);
                q(bx+w*(nx-tx*.47),by+w*(ny-ty*.47),px,py);
                q(bx-w*(nx-tx*.47),by-w*(ny-ty*.47),u-.7*nx,v-.7*ny);
                CGContextClosePath(c);
            }
            CGContextFillPath(c);
        }
    };
    frond(ax,ay,-98,-124,83,2,7);
    frond(ax,ay,49,-154,61,4,7);
    frond(ax,ay,157,-59,112,3,7);
    frond(ax,ay,-144,14,106,1,7);
    frond(ax,ay,157,24,90,1,7);
    frond(ax,ay,-104,96,59,0,6);
    frond(ax,ay,43,87,64,2,6);
    frond(34,-160,110,-12,69,3,5);
    frond(34,-160,92,56,48,1,5);
    frond(34,-160,-99,32,63,2,5);
    frond(34,-160,-14,68,33,0,4);
    // Glazed earthenware with gilt rim, reflected skylight and fluted foot.
    ink(0x803e32);m(-57,-76);l(57,-76);l(39,-7);q(0,6,-39,-7);fill();
    ink(0xc05b3a);m(-49,-73);l(57,-73);l(39,-7);q(16,0,-15,-4);fill();
    ink(0xe88750);m(-6,-72);l(53,-74);l(37,-9);q(23,-5,4,-5);fill();
    ink(0xf4af62);m(26,-70);l(39,-70);l(28,-9);l(20,-8);fill();
    ink(0x854039);m(-58,-80);l(58,-80);l(54,-64);q(0,-54,-54,-64);fill();
    ink(0xd78838);m(-62,-88);l(62,-88);l(60,-73);q(0,-61,-60,-73);fill();
    ink(0xfad786);m(-21,-84);l(62,-88);l(60,-73);q(31,-67,-21,-68);fill();
    ink(0xffe7a5);oval(0,-88,62,7);
    ink(0x673b2a);oval(0,-88,55,4);
    ink(0x155747);oval(0,-89,28,4);
    ink(0xecaf53);m(-42,-14);q(0,-6,42,-14);l(41,-9);q(0,0,-41,-9);fill();
    CGContextRestoreGState(c);
}
