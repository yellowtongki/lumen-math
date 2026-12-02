// 스캔본 교재 PDF 를 쪽마다 글자 인식해서 JSONL 로 적는다 (macOS Vision, 한국어).
//   pdfocr 교재.pdf 결과.jsonl [시작쪽 끝쪽]
// 한 줄 = PDF 한 쪽: {"pdf":쪽, "lines":[{"t":글자,"x":,"y":,"w":,"h":}]}  좌표는 0~1, y 는 위가 0.
// 이미 한 쪽은 건너뛴다(중간에 끊겨도 이어서 가능).
import PDFKit
import Vision
import AppKit

let a = CommandLine.arguments
guard a.count >= 3, let doc = PDFDocument(url: URL(fileURLWithPath: a[1])) else { print("usage: pdfocr in.pdf out.jsonl [from to]"); exit(1) }
let from = a.count > 3 ? Int(a[3])! : 1
let to = a.count > 4 ? min(Int(a[4])!, doc.pageCount) : doc.pageCount
var done = Set<Int>()
if let old = try? String(contentsOfFile: a[2], encoding: .utf8) {
    for l in old.split(separator: "\n") {
        if let o = try? JSONSerialization.jsonObject(with: Data(l.utf8)) as? [String: Any], let p = o["pdf"] as? Int { done.insert(p) }
    }
} else { FileManager.default.createFile(atPath: a[2], contents: nil) }
let fh = FileHandle(forWritingAtPath: a[2])!
fh.seekToEndOfFile()
let t0 = Date()
for i in from...to where !done.contains(i) {
    autoreleasepool {
        guard let page = doc.page(at: i - 1) else { return }
        var lines: [[String: Any]] = []
        if let s = page.string, s.count > 200 {                       // 글자 정보가 있는 PDF 면 그대로
            lines = s.split(whereSeparator: { $0.isNewline }).map { ["t": String($0)] }
        } else {
            let b = page.bounds(for: .mediaBox)
            let k = 2000 / max(b.width, b.height)
            let img = page.thumbnail(of: NSSize(width: b.width * k, height: b.height * k), for: .mediaBox)
            guard let cg = img.cgImage(forProposedRect: nil, context: nil, hints: nil) else { return }
            let req = VNRecognizeTextRequest()
            req.recognitionLevel = .accurate
            req.recognitionLanguages = ["ko-KR", "en-US"]
            req.usesLanguageCorrection = true
            try? VNImageRequestHandler(cgImage: cg).perform([req])
            for o in req.results ?? [] {
                guard let c = o.topCandidates(1).first else { continue }
                let r = o.boundingBox
                func q(_ v: CGFloat) -> Double { (Double(v) * 1000).rounded() / 1000 }
                lines.append(["t": c.string, "x": q(r.minX), "y": q(1 - r.maxY), "w": q(r.width), "h": q(r.height)])
            }
        }
        let d = try! JSONSerialization.data(withJSONObject: ["pdf": i, "lines": lines], options: [.sortedKeys, .withoutEscapingSlashes])
        fh.write(d); fh.write(Data("\n".utf8))
    }
    if i % 20 == 0 { print("\(i)/\(to)  \(Int(Date().timeIntervalSince(t0)))s"); fflush(stdout) }
}
print("done \(to)  \(Int(Date().timeIntervalSince(t0)))s")
