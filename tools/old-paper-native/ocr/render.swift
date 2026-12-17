import Foundation
import PDFKit
import AppKit

enum Failure: Error { case unreadable, invalidPage, tooBig }
do {
  guard CommandLine.arguments.count == 3, let doc = PDFDocument(url:URL(fileURLWithPath:CommandLine.arguments[1])), !doc.isLocked, doc.pageCount>0 else {throw Failure.unreadable}
  guard doc.pageCount <= 60 else { throw Failure.tooBig }
  for i in 0..<doc.pageCount {
    try autoreleasepool {
      guard let p = doc.page(at:i) else { throw Failure.invalidPage }
      let size = p.bounds(for:.cropBox).size
      guard size.width > 0, size.height > 0 else { throw Failure.invalidPage }
      let scale = 2750 / max(size.width, size.height)
      let nsImage = p.thumbnail(of:CGSize(width:size.width * scale,height:size.height * scale),for:.cropBox)
      guard let image = nsImage.cgImage(forProposedRect: nil,context:nil,hints:nil), let data=NSBitmapImageRep(cgImage:image).representation(using:.png,properties:[:]) else { throw Failure.invalidPage }
      var gray = [UInt8](repeating: 255, count:image.width * image.height)
      try gray.withUnsafeMutableBytes { bytes in
        guard let ctx=CGContext(data:bytes.baseAddress,width:image.width,height:image.height,bitsPerComponent:8,bytesPerRow:image.width,space:CGColorSpaceCreateDeviceGray(),bitmapInfo:CGImageAlphaInfo.none.rawValue) else { throw Failure.invalidPage }
        ctx.draw(image,in:CGRect(x:0,y:0,width:image.width,height:image.height))
      }
      try Data(gray).write(to:URL(fileURLWithPath:CommandLine.arguments[2]).appendingPathComponent(String(i+1)+".gray"))
      try data.write(to:URL(fileURLWithPath:CommandLine.arguments[2]).appendingPathComponent(String(i+1)+".png"))
    }
  }
} catch {
  FileHandle.standardError.write(Data("Render: \(error)\n".utf8))
  exit(1)
}
