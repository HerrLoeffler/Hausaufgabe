import Foundation
import CoreGraphics
import CoreText
import ImageIO
import PDFKit

struct CorrectionPDF: Decodable {
    struct Entry: Decodable { let title: String; let text: String }
    struct Mark: Decodable { let x: Double; let y: Double; let text: String }
    struct Page: Decodable { let image: String; let marks: [Mark] }
    let title: String
    let lines: [Entry]
    let pages: [Page]
    let date: String

    func data() throws -> Data {
        let output = NSMutableData()
        let bounds = CGRect(x: 0, y: 0, width: 595.28, height: 841.89)
        var media = bounds
        guard let consumer = CGDataConsumer(data: output as CFMutableData),
              let context = CGContext(consumer: consumer, mediaBox: &media,
                [kCGPDFContextTitle: title, kCGPDFContextCreator: "GradeCrew Korrekturlabor"] as CFDictionary) else {
            throw PaperError.pdf
        }
        let dark = CGColor(red: 0.11, green: 0.21, blue: 0.20, alpha: 1)
        let muted = CGColor(red: 0.30, green: 0.38, blue: 0.40, alpha: 1)
        let red = CGColor(red: 0.60, green: 0.19, blue: 0.15, alpha: 1)
        let white = CGColor(gray: 1, alpha: 1)
        func attrs(_ size: CGFloat, _ color: CGColor, bold: Bool = false) -> [NSAttributedString.Key: Any] {
            let font = CTFontCreateWithName((bold ? "Helvetica-Bold" : "Helvetica") as CFString, size, nil)
            return [NSAttributedString.Key(kCTFontAttributeName as String): font,
                    NSAttributedString.Key(kCTForegroundColorAttributeName as String): color]
        }
        let content = NSMutableAttributedString(string: "")
        func append(_ text: String, _ size: CGFloat, _ color: CGColor, bold: Bool = false) {
            content.append(NSAttributedString(string: text, attributes: attrs(size, color, bold: bold)))
        }
        append("Korrekturbericht\n", 25, dark, bold: true)
        append("\(title) · \(date)\n\n", 12, muted)
        for entry in lines {
            append(entry.title + "\n", 12, dark, bold: true)
            if !entry.text.isEmpty { append(entry.text + "\n", 11, dark) }
            append("\n", 7, dark)
        }
        for (pageIndex, page) in pages.enumerated() where !page.marks.isEmpty {
            append("Korrekturvermerke zu Seite \(pageIndex + 1)\n", 12, red, bold: true)
            for (index, mark) in page.marks.enumerated() {
                append("\(index + 1). \(mark.text)\n", 11, dark)
            }
            append("\n", 7, dark)
        }
        func textLine(_ text: String, x: CGFloat, y: CGFloat, size: CGFloat, color: CGColor, bold: Bool = false) {
            context.textMatrix = .identity
            context.textPosition = CGPoint(x: x, y: y)
            CTLineDraw(CTLineCreateWithAttributedString(NSAttributedString(string: text, attributes: attrs(size, color, bold: bold))), context)
        }
        var reportPage = 0
        var offset = 0
        let layout = CTFramesetterCreateWithAttributedString(content)
        let body = CGPath(rect: CGRect(x: 43, y: 52, width: bounds.width - 86, height: 744), transform: nil)
        while offset < content.length {
            reportPage += 1
            context.beginPDFPage(nil)
            context.setFillColor(white)
            context.fill(bounds)
            let frame = CTFramesetterCreateFrame(layout, CFRange(location: offset, length: 0), body, nil)
            CTFrameDraw(frame, context)
            let range = CTFrameGetVisibleStringRange(frame)
            guard range.length > 0 else { throw PaperError.pdf }
            offset = range.location + range.length
            textLine("GradeCrew · Korrekturlabor · Bericht \(reportPage)", x: 43, y: 27, size: 9, color: muted)
            context.endPDFPage()
        }
        for (index, page) in pages.enumerated() {
            guard let bytes = Data(base64Encoded: page.image),
                  let source = CGImageSourceCreateWithData(bytes as CFData, nil),
                  let image = CGImageSourceCreateImageAtIndex(source, 0, nil) else { throw PaperError.pdf }
            context.beginPDFPage(nil)
            context.setFillColor(white)
            context.fill(bounds)
            textLine("Originalscan · Seite \(index + 1)", x: 36, y: 796, size: 15, color: dark, bold: true)
            let scale = min((bounds.width - 72) / CGFloat(image.width), 718 / CGFloat(image.height))
            let width = CGFloat(image.width) * scale, height = CGFloat(image.height) * scale
            let rect = CGRect(x: (bounds.width - width) / 2, y: 770 - height, width: width, height: height)
            context.draw(image, in: rect)
            for (number, mark) in page.marks.enumerated() {
                guard (0...1).contains(mark.x), (0...1).contains(mark.y) else { continue }
                let x = rect.minX + rect.width * mark.x, y = rect.maxY - rect.height * mark.y
                context.setFillColor(red)
                context.fillEllipse(in: CGRect(x: x - 10, y: y - 10, width: 20, height: 20))
                let label = String(number + 1)
                textLine(label, x: x - CGFloat(label.count) * 2.7, y: y - 3.2, size: 9, color: white, bold: true)
            }
            textLine("GradeCrew · Vermerke stehen im Korrekturbericht.", x: 36, y: 27, size: 9, color: muted)
            context.endPDFPage()
        }
        context.closePDF()
        return output as Data
    }
}
