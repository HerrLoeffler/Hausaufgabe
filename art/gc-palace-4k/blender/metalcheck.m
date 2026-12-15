#import <Foundation/Foundation.h>
#import <Metal/Metal.h>
int main(){ @autoreleasepool {
    id<MTLDevice> dev = MTLCreateSystemDefaultDevice();
    NSArray *gpu=MTLCopyAllDevices();
    printf("Default device: %s. Visible devices: %lu\n",dev && dev.name ? dev.name.UTF8String : "(nil)",(unsigned long)gpu.count);
    return 0;
} }
