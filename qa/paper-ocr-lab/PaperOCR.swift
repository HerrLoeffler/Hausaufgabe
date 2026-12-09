import Foundation
import CryptoKit

enum PaperOCR {
    struct Access: Decodable, Sendable {
        let azureEndpoint: String
        let azureKey: String
        let googleProcessor: String
        let googleToken: String

        var azureURL: URL? {
            guard let url = URL(string: azureEndpoint), url.scheme == "https",
                  let host = url.host, host.hasSuffix(".cognitiveservices.azure.com"), url.port == nil,
                  url.user == nil, url.password == nil, url.query == nil, url.fragment == nil,
                  url.path.isEmpty || url.path == "/" else { return nil }
            return url
        }

        func validated() -> Bool {
            let resource = #"^projects/[a-zA-Z0-9-]+/locations/eu/processors/[0-9a-f]+(/processorVersions/[a-zA-Z0-9._-]+)?$"#
            return azureURL != nil && googleProcessor.range(of: resource, options: .regularExpression) != nil
                && [azureKey, googleToken].allSatisfy {
                    !$0.isEmpty && $0.utf8.count <= 4096 && !$0.contains(where: { $0.isWhitespace })
                }
        }
    }

    struct Box: Encodable, Sendable {
        let x: Double
        let y: Double
        let width: Double
        let height: Double

        init?(_ points: [(Double, Double)]) {
            guard points.count >= 4, points.allSatisfy({ (0...1).contains($0.0) && (0...1).contains($0.1) }),
                  let x = points.map(\.0).min(), let right = points.map(\.0).max(),
                  let y = points.map(\.1).min(), let bottom = points.map(\.1).max(),
                  right > x, bottom > y else { return nil }
            self.x = x
            self.y = y
            width = right - x
            height = bottom - y
        }
    }

    struct Line: Encodable, Sendable {
        let text: String
        let box: Box?
    }

    struct Result: Encodable, Sendable {
        let engine: String
        let version: String?
        let lines: [Line]
        let error: String?
    }

    enum Failure: Error {
        case access, response, timeout, http(Int)

        var brief: String {
            switch self {
            case .access: "Zugänge fehlen oder sind ungültig."
            case .response: "Die Antwort enthält keine verwendbare Einzelseite."
            case .timeout: "Zeitlimit erreicht. Beim Anbieter prüfen, ob der Auftrag verarbeitet wurde."
            case .http(let code): "Anbieter antwortet mit HTTP \(code). Zugang, Region und Kontingent prüfen."
            }
        }
    }

    private final class NoRedirect: NSObject, URLSessionTaskDelegate {
        func urlSession(_ session: URLSession, task: URLSessionTask,
                        willPerformHTTPRedirection response: HTTPURLResponse,
                        newRequest request: URLRequest,
                        completionHandler: @escaping @Sendable (URLRequest?) -> Void) {
            completionHandler(nil)
        }
    }

    static func digest(_ data: Data) -> String {
        SHA256.hash(data: data).map { String(format: "%02x", $0) }.joined()
    }

    static func compare(_ image: Data, access: Access) async -> [Result] {
        let config = URLSessionConfiguration.ephemeral
        config.timeoutIntervalForRequest = 25
        config.timeoutIntervalForResource = 35
        let session = URLSession(configuration: config, delegate: NoRedirect(), delegateQueue: nil)
        defer { session.finishTasksAndInvalidate() }
        async let azure = attempt("Azure") { try await azureRead(image, access: access, session: session) }
        async let google = attempt("Google") { try await googleRead(image, access: access, session: session) }
        return await [azure, google]
    }

    private static func attempt(_ name: String, run: () async throws -> Result) async -> Result {
        do { return try await run() }
        catch {
            let reason = (error as? Failure)?.brief ?? "Der Aufruf ist fehlgeschlagen. Den Anbieterstatus vor einem neuen Start prüfen."
            return Result(engine: name, version: nil, lines: [], error: reason)
        }
    }

    private static func send(_ request: URLRequest, session: URLSession, status: Int) async throws -> (Data, HTTPURLResponse) {
        let (data, response) = try await session.data(for: request)
        guard let http = response as? HTTPURLResponse else { throw Failure.response }
        guard http.statusCode == status else { throw Failure.http(http.statusCode) }
        guard data.count <= 20_000_000 else { throw Failure.response }
        return (data, http)
    }

    private struct AzureResponse: Decodable {
        let status: String
        let analyzeResult: Report?
        struct Report: Decodable {
            let apiVersion: String
            let modelId: String
            let pages: [Page]
            struct Page: Decodable {
                let width: Double
                let height: Double
                let lines: [Row]?
                struct Row: Decodable { let content: String; let polygon: [Double]? }
            }
        }
    }

    static func parseAzure(_ data: Data) throws -> Result? {
        let response = try JSONDecoder().decode(AzureResponse.self, from: data)
        if response.status == "notStarted" || response.status == "running" { return nil }
        guard response.status == "succeeded", let report = response.analyzeResult, report.pages.count == 1,
              let page = report.pages.first, page.width > 0, page.height > 0 else { throw Failure.response }
        let lines = (page.lines ?? []).map { row in
            let polygon = row.polygon ?? []
            let points = stride(from: 0, to: max(0, polygon.count - 1), by: 2)
                .map { (polygon[$0] / page.width, polygon[$0 + 1] / page.height) }
            return Line(text: row.content, box: Box(points))
        }
        return try pageResult("Azure", version: "\(report.modelId) / \(report.apiVersion)", lines: lines)
    }

    private static func azureRead(_ image: Data, access: Access, session: URLSession) async throws -> Result {
        guard let endpoint = access.azureURL,
              let submit = URL(string: "/documentintelligence/documentModels/prebuilt-read:analyze?api-version=2024-11-30", relativeTo: endpoint)?.absoluteURL else {
            throw Failure.access
        }
        var request = URLRequest(url: submit)
        request.httpMethod = "POST"
        request.setValue("application/octet-stream", forHTTPHeaderField: "Content-Type")
        request.setValue(access.azureKey, forHTTPHeaderField: "Ocp-Apim-Subscription-Key")
        request.httpBody = image
        let (_, accepted) = try await send(request, session: session, status: 202)
        guard let location = accepted.value(forHTTPHeaderField: "Operation-Location"), let poll = URL(string: location),
              poll.scheme == "https", poll.host == endpoint.host, poll.port == nil, poll.user == nil,
              poll.password == nil, poll.fragment == nil,
              poll.path.hasPrefix("/documentintelligence/documentModels/prebuilt-read/analyzeResults/") else {
            throw Failure.response
        }
        request = URLRequest(url: poll)
        request.setValue(access.azureKey, forHTTPHeaderField: "Ocp-Apim-Subscription-Key")
        for _ in 0..<18 {
            try await Task.sleep(for: .seconds(2))
            let (body, _) = try await send(request, session: session, status: 200)
            if let result = try parseAzure(body) { return result }
        }
        throw Failure.timeout
    }

    private struct GoogleResponse: Decodable {
        let document: Document
        struct Document: Decodable {
            let text: String
            let pages: [Page]
            struct Page: Decodable {
                let dimension: Dimension?
                let lines: [Row]?
                struct Dimension: Decodable { let width: Double; let height: Double }
                struct Row: Decodable {
                    let layout: Layout
                    struct Layout: Decodable {
                        let textAnchor: Anchor
                        let boundingPoly: Polygon?
                        struct Anchor: Decodable {
                            let textSegments: [Segment]
                            struct Segment: Decodable { let startIndex: String?; let endIndex: String }
                        }
                        struct Polygon: Decodable {
                            let normalizedVertices: [Vertex]?
                            let vertices: [Vertex]?
                            struct Vertex: Decodable { let x: Double?; let y: Double? }
                        }
                    }
                }
            }
        }
    }

    static func parseGoogle(_ data: Data, resource: String) throws -> Result {
        let doc = try JSONDecoder().decode(GoogleResponse.self, from: data).document
        guard doc.pages.count == 1, let page = doc.pages.first else { throw Failure.response }
        let characters = Array(doc.text.unicodeScalars)
        let lines = try (page.lines ?? []).map { row in
            let segments = try row.layout.textAnchor.textSegments.map { span in
                guard let start = Int(span.startIndex ?? "0"), let end = Int(span.endIndex),
                      start >= 0, end >= start, end <= characters.count else { throw Failure.response }
                return String(String.UnicodeScalarView(characters[start..<end]))
            }
            let polygon = row.layout.boundingPoly
            var box = Box((polygon?.normalizedVertices ?? []).map { ($0.x ?? 0, $0.y ?? 0) })
            if box == nil, let size = page.dimension, size.width > 0, size.height > 0 {
                box = Box((polygon?.vertices ?? []).map { (($0.x ?? 0) / size.width, ($0.y ?? 0) / size.height) })
            }
            let text = segments.joined().replacingOccurrences(of: #"\r?\n$"#, with: "", options: .regularExpression)
            return Line(text: text, box: box)
        }
        let version = resource.contains("/processorVersions/") ? resource.split(separator: "/").last.map(String.init) : nil
        return try pageResult("Google", version: version, lines: lines)
    }

    private static func pageResult(_ name: String, version: String?, lines: [Line]) throws -> Result {
        guard lines.count <= 400, lines.reduce(0, { $0 + $1.text.utf16.count }) <= 20_000 else { throw Failure.response }
        return Result(engine: name, version: version, lines: lines, error: lines.isEmpty ? "Keine Textzeile erkannt." : nil)
    }

    private static func googleRead(_ image: Data, access: Access, session: URLSession) async throws -> Result {
        guard access.validated(), let url = URL(string: "https://eu-documentai.googleapis.com/v1/\(access.googleProcessor):process") else {
            throw Failure.access
        }
        var request = URLRequest(url: url)
        request.httpMethod = "POST"
        request.setValue("Bearer \(access.googleToken)", forHTTPHeaderField: "Authorization")
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.httpBody = try JSONSerialization.data(withJSONObject: [
            "rawDocument": ["mimeType": "image/jpeg", "content": image.base64EncodedString()],
            "fieldMask": "text,pages.dimension,pages.lines"
        ])
        let (body, _) = try await send(request, session: session, status: 200)
        return try parseGoogle(body, resource: access.googleProcessor)
    }
}
