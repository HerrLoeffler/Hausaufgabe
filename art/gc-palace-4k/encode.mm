#import <AVFoundation/AVFoundation.h>
#import <AppKit/AppKit.h>
#include <cmath>
#include <vector>
#include <algorithm>
using namespace std;
void paint(CGContextRef c,double t);
const int W=3840,H=2160;
int main(int argc,char**argv){@autoreleasepool{
 bool test=argc>1; int n=test?10:480;
 auto cs=CGColorSpaceCreateWithName(kCGColorSpaceSRGB); int count=10;
 for(int k=0;k<n;k+=count){ CVPixelBufferRef *buffers=new CVPixelBufferRef[count];
 dispatch_apply(count,dispatch_get_global_queue(QOS_CLASS_USER_INITIATED,0),^(size_t j){@autoreleasepool{
 int i=k+j;CVPixelBufferCreate(NULL,W,H,kCVPixelFormatType_32BGRA,NULL,&buffers[j]);auto b=buffers[j];CVPixelBufferLockBaseAddress(b,0);
 auto c=CGBitmapContextCreate(CVPixelBufferGetBaseAddress(b),W,H,8,CVPixelBufferGetBytesPerRow(b),cs,kCGImageAlphaNoneSkipFirst|kCGBitmapByteOrder32Little);
 CGContextTranslateCTM(c,0,H);CGContextScaleCTM(c,2,-2);paint(c,test?i*2+.1:i/24.);
 if(test){auto im=CGBitmapContextCreateImage(c);NSBitmapImageRep *r=[[NSBitmapImageRep alloc] initWithCGImage:im];[[r representationUsingType:NSBitmapImageFileTypeJPEG properties:@{NSImageCompressionFactor:@0.91}] writeToFile:[NSString stringWithFormat:@"shot%d.jpg",i] atomically:YES];CGImageRelease(im);}
 CGContextRelease(c);CVPixelBufferUnlockBaseAddress(b,0);
 }});
 for(int j=0;j<count;j++){auto b=buffers[j];if(!test){CVPixelBufferLockBaseAddress(b,0);fwrite(CVPixelBufferGetBaseAddress(b),1,4*W*H,stdout);CVPixelBufferUnlockBaseAddress(b,0);}CVPixelBufferRelease(b);}delete[] buffers;if(k%40==0)NSLog(@"%d",k);
 }
}}
#include "art.h"
