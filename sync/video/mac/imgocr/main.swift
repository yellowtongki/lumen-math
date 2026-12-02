// 그림 파일들의 글자를 읽어 한 줄에 하나씩 JSON 으로 낸다 (맥 Vision, 한국어).
//   imgocr a.jpg b.jpg …   →  {"file":…, "lines":[{"t":글자,"x":,"y":,"w":,"h":}]}   좌표 0~1, y 는 위가 0
import Vision
import AppKit
for path in CommandLine.arguments.dropFirst() {
    autoreleasepool {
        guard let img = NSImage(contentsOfFile: path), let cg = img.cgImage(forProposedRect: nil, context: nil, hints: nil) else { return }
        let req = VNRecognizeTextRequest()
        req.recognitionLevel = .accurate
        req.recognitionLanguages = ["ko-KR", "en-US"]
        req.usesLanguageCorrection = true
        try? VNImageRequestHandler(cgImage: cg).perform([req])
        var lines: [[String: Any]] = []
        for o in req.results ?? [] {
            guard let c = o.topCandidates(1).first else { continue }
            let r = o.boundingBox
            func q(_ v: CGFloat) -> Double { (Double(v) * 1000).rounded() / 1000 }
            lines.append(["t": c.string, "x": q(r.minX), "y": q(1 - r.maxY), "w": q(r.width), "h": q(r.height)])
        }
        let d = try! JSONSerialization.data(withJSONObject: ["file": (path as NSString).lastPathComponent, "lines": lines], options: [.sortedKeys, .withoutEscapingSlashes])
        print(String(data: d, encoding: .utf8)!)
    }
}
