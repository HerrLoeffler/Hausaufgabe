import AppKit
import PDFKit
import UniformTypeIdentifiers
import WebKit

@MainActor final class PaperLab: NSObject, NSApplicationDelegate, WKScriptMessageHandlerWithReply, WKNavigationDelegate {
    private var window: NSWindow?
    private var web: WKWebView?
    private var ocrAccess: PaperOCR.Access?
    private var attemptedOCR = Set<String>()
    private let projectType = UTType(filenameExtension: "gcpaper") ?? .json

    func applicationDidFinishLaunching(_ notification: Notification) {
        let controller = WKUserContentController()
        controller.addScriptMessageHandler(self, contentWorld: .page, name: "paper")
        let configuration = WKWebViewConfiguration()
        configuration.userContentController = controller
        configuration.websiteDataStore = .nonPersistent()
        let browser = WKWebView(frame: .zero, configuration: configuration)
        browser.navigationDelegate = self
        let window = NSWindow(contentRect: NSRect(x:0,y:0,width:1280,height:910),
            styleMask:[.titled,.closable,.miniaturizable,.resizable], backing:.buffered, defer:false)
        window.title = "GradeCrew Korrekturlabor"
        window.minSize = NSSize(width:400,height:560)
        window.contentView = browser
        window.center()
        self.window = window
        self.web = browser
        guard let root = Bundle.main.resourceURL?.appendingPathComponent("web", isDirectory: true) else { return }
        browser.loadFileURL(root.appendingPathComponent("index.html"), allowingReadAccessTo: root)
        installMenu()
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps:true)
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }

    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        let allowed = navigationAction.request.url?.standardizedFileURL == Bundle.main.resourceURL?
            .appendingPathComponent("web/index.html").standardizedFileURL
        decisionHandler(allowed ? .allow : .cancel)
    }

    private func installMenu() {
        let menu = NSMenu()
        let app = NSMenuItem()
        let appMenu = NSMenu()
        appMenu.addItem(withTitle:"Korrekturlabor beenden", action:#selector(NSApplication.terminate(_:)), keyEquivalent:"q")
        menu.addItem(app)
        app.submenu = appMenu
        let edit = NSMenuItem()
        let editing = NSMenu(title:"Bearbeiten")
        editing.addItem(withTitle:"Ausschneiden", action:#selector(NSText.cut(_:)), keyEquivalent:"x")
        editing.addItem(withTitle:"Kopieren", action:#selector(NSText.copy(_:)), keyEquivalent:"c")
        editing.addItem(withTitle:"Einfügen", action:#selector(NSText.paste(_:)), keyEquivalent:"v")
        editing.addItem(withTitle:"Alles auswählen", action:#selector(NSText.selectAll(_:)), keyEquivalent:"a")
        menu.addItem(edit)
        edit.submenu = editing
        NSApp.mainMenu = menu
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage,
                               replyHandler: @escaping (Any?, String?) -> Void) {
        guard message.frameInfo.isMainFrame,
              message.frameInfo.request.url?.isFileURL == true,
              let payload = message.body as? [String:Any], let op = payload["op"] as? String else {
            replyHandler(nil, PaperError.invalid.localizedDescription); return
        }
        Task { @MainActor in
            do { replyHandler(try await resolve(op,payload), nil) }
            catch { replyHandler(nil, (error as? PaperError)?.localizedDescription ?? (error as? PaperOCR.Failure)?.brief ?? publicError(op)) }
        }
    }

    private func publicError(_ operation: String) -> String {
        switch operation {
        case "ocr": "Die lokale Texterkennung hat diese Seite nicht gelesen. Du kannst direkt aus dem Scan abschreiben."
        case "load", "save": "Die Projektdatei konnte nicht gelesen oder geschrieben werden. Prüfe Speicherort und Zugriffsrechte."
        default: "Der Vorgang konnte nicht abgeschlossen werden. Prüfe die ausgewählte Datei und versuche es erneut."
        }
    }

    private func resolve(_ op: String, _ payload: [String:Any]) async throws -> Any? {
        switch op {
        case "import":
            let panel = NSOpenPanel()
            panel.allowedContentTypes = [.pdf,.jpeg,.png,.heic,.tiff,.webP]
            panel.allowsMultipleSelection = true
            guard panel.runModal() == .OK else { return [] }
            let sizes = try panel.urls.map { try $0.resourceValues(forKeys:[.fileSizeKey]).fileSize ?? 0 }
            guard sizes.reduce(0,+) <= 100 * 1024 * 1024 else { throw PaperError.tooLarge }
            return try object(panel.urls.map(PaperEngine.importFile))
        case "ocr":
            guard let image = payload["image"] as? String else { throw PaperError.invalid }
            let lines = try await Task.detached(priority:.userInitiated) { try PaperEngine.recognize(image) }.value
            return try object(lines)
        case "ocrAccess":
            let panel = NSOpenPanel()
            panel.allowedContentTypes = [.json]
            guard panel.runModal() == .OK, let url = panel.url else { return false }
            guard (try url.resourceValues(forKeys: [.fileSizeKey]).fileSize ?? 0) <= 16_384,
                  let access = try? JSONDecoder().decode(PaperOCR.Access.self, from: Data(contentsOf: url)),
                  access.validated() else {
                throw PaperOCR.Failure.access
            }
            ocrAccess = access
            return true
        case "ocrPair":
            guard let access = ocrAccess else { throw PaperOCR.Failure.access }
            guard payload["approved"] as? Bool == true,
                  let image = payload["image"] as? String, image.count <= 8_100_000,
                  let bytes = Data(base64Encoded: image), bytes.starts(with: [0xff, 0xd8, 0xff]) else {
                throw PaperError.invalid
            }
            let key = PaperOCR.digest(bytes)
            guard !attemptedOCR.contains(key) else {
                throw PaperOCR.Failure.response
            }
            attemptedOCR.insert(key)
            return try object(await PaperOCR.compare(bytes, access: access))
        case "ocrPageHash":
            guard let image = payload["image"] as? String, image.count <= 8_100_000,
                  let bytes = Data(base64Encoded: image) else { throw PaperError.invalid }
            return PaperOCR.digest(bytes)
        case "ocrSamples":
            return try object(readOCRSamples())
        case "ocrRemember":
            guard let raw = payload["sample"],
                  let sample = try? JSONDecoder().decode(OCRSample.self, from: JSONSerialization.data(withJSONObject: raw)),
                  sample.valid else { throw PaperError.invalid }
            var samples = try readOCRSamples()
            if let existing = samples.first(where: { $0.id == sample.id }) {
                guard existing == sample else { throw PaperError.invalid }
                return true
            }
            guard samples.count < 1500 else { throw PaperError.tooLarge }
            samples.append(sample)
            try saveOCRSamples(samples)
            return true
        case "ocrForget":
            guard let id = payload["id"] as? String, UUID(uuidString: id) != nil else { throw PaperError.invalid }
            try saveOCRSamples(readOCRSamples().filter { $0.id != id })
            return true
        case "evaluate": return try object(await PaperEngine.evaluate(payload))
        case "copy":
            guard let text = payload["text"] as? String else { throw PaperError.invalid }
            NSPasteboard.general.clearContents()
            return NSPasteboard.general.setString(text, forType:.string)
        case "wilma":
            guard let url = URL(string:"https://gradecrew-staging-2026.web.app/wilma/workspace.html") else { throw PaperError.invalid }
            return NSWorkspace.shared.open(url)
        case "save":
            guard let text = payload["project"] as? String else { throw PaperError.invalid }
            let data = Data(text.utf8)
            guard data.count <= PaperEngine.maxProjectBytes else { throw PaperError.tooLarge }
            return try save(data,type:projectType,name:"Korrekturen.gcpaper")
        case "load":
            let panel = NSOpenPanel()
            panel.allowedContentTypes = [projectType,.json]
            guard panel.runModal() == .OK, let url = panel.url else { return NSNull() }
            guard try url.resourceValues(forKeys:[.fileSizeKey]).fileSize ?? 0 <= PaperEngine.maxProjectBytes else { throw PaperError.tooLarge }
            return try String(contentsOf:url, encoding:.utf8)
        case "pdf", "print":
            guard let raw = payload["record"] else { throw PaperError.invalid }
            let record = try JSONDecoder().decode(CorrectionPDF.self, from:JSONSerialization.data(withJSONObject:raw))
            let data = try record.data()
            if op == "pdf" {
                let cleaned = record.title.replacingOccurrences(of:"/",with:"-")
                return try save(data,type:.pdf,name:"\(cleaned) – Korrektur.pdf")
            }
            guard let document = PDFDocument(data:data) else { throw PaperError.pdf }
            let info = NSPrintInfo.shared.copy() as! NSPrintInfo
            info.paperSize = NSSize(width:595.28,height:841.89)
            guard let operation = document.printOperation(for:info, scalingMode:.pageScaleToFit, autoRotate:true) else { throw PaperError.pdf }
            operation.showsPrintPanel = true
            return operation.run()
        default: throw PaperError.unsupported
        }
    }

    private struct OCRSample: Codable, Equatable {
        let id: String
        let pageHash: String
        let glyph: String?
        let shape: String?
        let issue: String

        var valid: Bool {
            let kinds = ["faint", "margin", "strike", "correction", "gap", "order", "umlaut", "spacing", "direction", "punctuation"]
            guard UUID(uuidString: id) != nil, pageHash.count == 64,
                  pageHash.allSatisfy("0123456789abcdef".contains), kinds.contains(issue) else { return false }
            if let glyph, let shape {
                return glyph.count == 1 && ".,!?…:;–-„“”‚‘’()«»".contains(glyph) &&
                    shape.count == 576 && shape.allSatisfy("01".contains) && shape.contains("1")
            }
            return glyph == nil && shape == nil
        }
    }

    private func ocrMemoryURL() throws -> URL {
        let root = try FileManager.default.url(for: .applicationSupportDirectory, in: .userDomainMask,
                                               appropriateFor: nil, create: true)
        let directory = root.appendingPathComponent("GradeCrew Korrekturlabor", isDirectory: true)
        try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true,
                                                attributes: [.posixPermissions: 0o700])
        return directory.appendingPathComponent("OCRMemory-v1.json")
    }

    private func readOCRSamples() throws -> [OCRSample] {
        let url = try ocrMemoryURL()
        guard FileManager.default.fileExists(atPath: url.path) else { return [] }
        let samples = try JSONDecoder().decode([OCRSample].self, from: Data(contentsOf: url))
        guard samples.count <= 1500, samples.allSatisfy(\.valid) else { throw PaperError.invalid }
        return samples
    }

    private func saveOCRSamples(_ samples: [OCRSample]) throws {
        let url = try ocrMemoryURL()
        try JSONEncoder().encode(samples).write(to: url, options: .atomic)
        try FileManager.default.setAttributes([.posixPermissions: 0o600], ofItemAtPath: url.path)
    }

    private func save(_ data: Data, type: UTType, name: String) throws -> Bool {
        let panel = NSSavePanel()
        panel.allowedContentTypes = [type]
        panel.nameFieldStringValue = name
        panel.canCreateDirectories = true
        guard panel.runModal() == .OK, let url = panel.url else { return false }
        try data.write(to:url, options:.atomic)
        if type == projectType {
            try FileManager.default.setAttributes([.posixPermissions:0o600], ofItemAtPath:url.path)
        }
        return true
    }

    private func object<T:Encodable>(_ value:T) throws -> Any {
        try JSONSerialization.jsonObject(with:JSONEncoder().encode(value))
    }
}

@main struct Launch {
    @MainActor static func main() throws {
        let arguments = CommandLine.arguments
        if arguments.count >= 3 && arguments[1] == "--verify-ocr-pdf" {
            for path in arguments.dropFirst(2) {
                let work = try PaperEngine.importFile(URL(fileURLWithPath: path))
                var pagesWithLines = 0
                var failures = 0
                for page in work.pages {
                    do {
                        if !(try PaperEngine.recognize(page.image)).isEmpty { pagesWithLines += 1 }
                    } catch { failures += 1 }
                }
                print("\(work.kind) · Seiten: \(work.pages.count), mit lokal erkannten Zeilen: \(pagesWithLines), Vision-Aufruffehler: \(failures)")
            }
            return
        }
        if arguments.count == 3 && arguments[1] == "--verify-google-ocr-replay" {
            let raw = try Data(contentsOf: URL(fileURLWithPath: arguments[2]))
            guard raw.count <= 20_000_000,
                  let object = try JSONSerialization.jsonObject(with: raw) as? [String: Any] else {
                throw PaperError.invalid
            }
            let payload = object["document"] == nil ? ["document": object] : object
            let result = try PaperOCR.parseGoogle(JSONSerialization.data(withJSONObject: payload),resource:"synthetic-replay")
            guard result.lines.map(\.text) == ["IM GARTEN", "LAG EIN BALL."],
                  result.lines.allSatisfy({ $0.box != nil }) else { throw PaperError.invalid }
            print("Google-Antwort der fiktiven Referenzseite im Laborkonverter geprüft: 2/2 Sollzeilen und 2/2 Fundstellen.")
            return
        }
        if arguments.count == 2 && arguments[1] == "--verify-ocr-contract" {
            let azure = Data(#"{"status":"succeeded","analyzeResult":{"apiVersion":"2024-11-30","modelId":"prebuilt-read","pages":[{"width":1700,"height":2200,"lines":[{"content":"weis,","polygon":[170,440,510,440,510,660,170,660]}]}]}}"#.utf8)
            let google = Data(#"{"document":{"text":"Äußerung: weis,\n","pages":[{"lines":[{"layout":{"textAnchor":{"textSegments":[{"startIndex":"10","endIndex":"16"}]},"boundingPoly":{"normalizedVertices":[{"x":0.1,"y":0.2},{"x":0.3,"y":0.2},{"x":0.3,"y":0.3},{"x":0.1,"y":0.3}]}}}]}]}}"#.utf8)
            guard let first = try PaperOCR.parseAzure(azure) else { throw PaperError.invalid }
            let second = try PaperOCR.parseGoogle(google,resource:"fiction/processorVersions/test")
            guard first.lines.first?.text == "weis,", second.lines.first?.text == "weis,",
                  first.lines.first?.box?.width == second.lines.first?.box?.width,
                  first.lines.first?.box?.x == 0.1 else { throw PaperError.invalid }
            print("OCR-Vertrag: Schriftfehler, Satzzeichen, Unicode-Zeichenanker und Position stimmen.")
            return
        }
        if arguments.count == 4 && arguments[1] == "--verify-export" {
            do {
                FileHandle.standardError.write(Data("Prüfe Import\n".utf8))
                let file = try PaperEngine.importFile(URL(fileURLWithPath:arguments[2]))
                let pages = file.pages.map { page in
                    ["image":page.image,"marks":[["x":0.27,"y":0.28,"text":"Satzanfang prüfen."]]] as [String:Any]
                }
                let object:[String:Any] = ["title":"Fiktive Federprobe","date":"09.12.2026","lines":[["title":"Bewertungsbogen","text":"27,5 von 30 Punkten"],["title":"Rückmeldung","text":"Schlüssiger Aufbau. Überprüfe den Übergang."]],"pages":pages]
                let record = try JSONDecoder().decode(CorrectionPDF.self, from:JSONSerialization.data(withJSONObject:object))
                FileHandle.standardError.write(Data("Rendere Druckfassung\n".utf8))
                let data = try record.data()
                FileHandle.standardError.write(Data("Prüfe gerendertes PDF\n".utf8))
                try data.write(to:URL(fileURLWithPath:arguments[3]), options:.atomic)
                guard let provider = CGDataProvider(data:data as CFData), let pdf = CGPDFDocument(provider),
                      pdf.numberOfPages == pages.count + 1 else { throw PaperError.pdf }
                print("A4 PDF erfolgreich · \(pdf.numberOfPages) Seiten · Originalbyte-Nachweis: \(Data(base64Encoded:file.source.data)?.count ?? 0) Byte")
            } catch {
                print("PDF verification: \(type(of:error)) · \(error.localizedDescription)")
                exit(2)
            }
            return
        }
        if arguments.count == 3 && arguments[1] == "--verify-ocr" {
            let file = try PaperEngine.importFile(URL(fileURLWithPath:arguments[2]))
            do { print(try PaperEngine.recognize(file.pages[0].image).map(\.text).joined(separator:" / ")) }
            catch { print("Vision in diesem Lauf nicht verfügbar (\(type(of:error)))"); exit(2) }
            return
        }
        if arguments.count == 2 && arguments[1] == "--verify-model" {
            do {
                let sample:[String:Any] = ["texts":["Mina entdeckte einen Vogel am Zaun."],"task":"Schreibe eine Bildgeschichte.","rubric":["criteria":[["id":"einstieg","title":"Einstieg","points":2]]]]
                let result = try awaitResult { try await PaperEngine.evaluate(sample) }
                print(result.criteria.count)
            } catch { print(error.localizedDescription); exit(2) }
            return
        }
        let app = NSApplication.shared
        let delegate = PaperLab()
        app.delegate = delegate
        app.setActivationPolicy(.regular)
        withExtendedLifetime(delegate) { app.run() }
    }

    @MainActor private static func awaitResult<T>(_ operation: @escaping @MainActor () async throws -> T) throws -> T {
        var result: Result<T, Error>?
        Task { @MainActor in
            do { result = .success(try await operation()) }
            catch { result = .failure(error) }
        }
        while result == nil { RunLoop.main.run(until: Date(timeIntervalSinceNow: 0.02)) }
        return try result!.get()
    }
}
