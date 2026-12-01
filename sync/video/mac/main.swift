// 칠판만 보정(⑥ 강 · 차분한 색) — 맥미니용, 4K 그대로, 그래픽 칩(Core Image/Metal) 사용.
//
//   boardfix 원본.mov 결과.mov --cubes 폴더 [--start 초] [--dur 초] [--debug mask|sdr]
//
// 하는 일 (프레임마다):
//   1) HDR(HLG) → 일반 색 : 애플 기본 변환(읽을 때) — 인물·벽이 자연스럽다. (hable 방식은 인물이 허옇게 떠서 버림)
//   2) 초록 칠판 영역 찾기 : mask.cube → 구멍 메우기·잡티 지우기·경계 흐리기
//   3) 칠판 안만: 바탕 밝기를 고르게 편 뒤(빔 불빛 얼룩 제거) 곡선·채도 board.cube, 선명화
//   4) 사람·벽은 1)의 결과 그대로
// 소리는 다루지 않는다(영상만 쓴다). 소리는 ffmpeg 로 따로 붙인다 — process.sh 참고.
// 색 관리는 끈다(값을 OpenCV 와 똑같이 «감마가 걸린 숫자 그대로» 다루려고).

import AVFoundation
import CoreImage
import Foundation
import Metal

func die(_ s: String) -> Never { FileHandle.standardError.write((s + "\n").data(using: .utf8)!); exit(1) }

var args = Array(CommandLine.arguments.dropFirst())
var opts: [String: String] = [:]
var pos: [String] = []
var i = 0
while i < args.count {
    if args[i].hasPrefix("--") { opts[String(args[i].dropFirst(2))] = i + 1 < args.count ? args[i + 1] : ""; i += 2 }
    else { pos.append(args[i]); i += 1 }
}
guard pos.count == 2, let cubeDir = opts["cubes"] else { die("usage: boardfix in.mov out.mov --cubes DIR [--start s] [--dur s] [--debug mask|sdr] [--mbps 20]") }
let inURL = URL(fileURLWithPath: pos[0]), outURL = URL(fileURLWithPath: pos[1])
let startSec = Double(opts["start"] ?? "0") ?? 0
let durSec = opts["dur"].flatMap { Double($0) }
let debug = opts["debug"]
let mbps = Double(opts["mbps"] ?? "20") ?? 20

func loadCube(_ name: String) -> (Data, Int) {
    let u = URL(fileURLWithPath: cubeDir).appendingPathComponent(name)
    guard let d = try? Data(contentsOf: u) else { die("cube 없음: \(u.path)") }
    let n = Int((Double(d.count / 16)).squareRoot().rounded())   // 임시
    var dim = 2
    while dim * dim * dim * 16 < d.count { dim += 1 }
    guard dim * dim * dim * 16 == d.count else { die("cube 크기 이상: \(name) \(d.count) \(n)") }
    return (d, dim)
}
func cubeFilter(_ name: String) -> CIFilter {
    let (d, dim) = loadCube(name)
    let f = CIFilter(name: "CIColorCube")!
    f.setValue(dim, forKey: "inputCubeDimension")
    f.setValue(d, forKey: "inputCubeData")
    return f
}
let fMask = cubeFilter("mask.cube"), fBoard = cubeFilter("board.cube")

let asset = AVURLAsset(url: inURL)
guard let track = try await asset.loadTracks(withMediaType: .video).first else { die("영상 트랙 없음") }
let size = try await track.load(.naturalSize)
let xform = try await track.load(.preferredTransform)
let fps = try await track.load(.nominalFrameRate)
let total = try await asset.load(.duration).seconds
let W = Int(size.width), H = Int(size.height)
let k = Double(W) / 3840.0

let reader = try AVAssetReader(asset: asset)
let rout = AVAssetReaderTrackOutput(track: track, outputSettings: [
    kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_420YpCbCr8BiPlanarVideoRange,
    kCVPixelBufferMetalCompatibilityKey as String: true,
    AVVideoColorPropertiesKey: [
        AVVideoColorPrimariesKey: AVVideoColorPrimaries_ITU_R_709_2,
        AVVideoTransferFunctionKey: AVVideoTransferFunction_ITU_R_709_2,
        AVVideoYCbCrMatrixKey: AVVideoYCbCrMatrix_ITU_R_709_2,
    ],
])
rout.alwaysCopiesSampleData = false
reader.add(rout)
let t0 = CMTime(seconds: startSec, preferredTimescale: 600)
let span = durSec.map { CMTime(seconds: $0, preferredTimescale: 600) } ?? CMTime.positiveInfinity
reader.timeRange = CMTimeRange(start: t0, duration: span)

try? FileManager.default.removeItem(at: outURL)
let writer = try AVAssetWriter(outputURL: outURL, fileType: .mov)
let win = AVAssetWriterInput(mediaType: .video, outputSettings: [
    AVVideoCodecKey: AVVideoCodecType.hevc,
    AVVideoWidthKey: W, AVVideoHeightKey: H,
    AVVideoColorPropertiesKey: [
        AVVideoColorPrimariesKey: AVVideoColorPrimaries_ITU_R_709_2,
        AVVideoTransferFunctionKey: AVVideoTransferFunction_ITU_R_709_2,
        AVVideoYCbCrMatrixKey: AVVideoYCbCrMatrix_ITU_R_709_2,
    ],
    AVVideoCompressionPropertiesKey: [
        AVVideoAverageBitRateKey: Int(mbps * 1_000_000),
        AVVideoExpectedSourceFrameRateKey: Int(fps.rounded()),
        AVVideoMaxKeyFrameIntervalKey: Int(fps.rounded()) * 2,
    ],
])
win.expectsMediaDataInRealTime = false
win.transform = xform
let adaptor = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: win, sourcePixelBufferAttributes: [
    kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA,
    kCVPixelBufferWidthKey as String: W, kCVPixelBufferHeightKey as String: H,
    kCVPixelBufferMetalCompatibilityKey as String: true,
])
writer.add(win)

let ctx = CIContext(mtlDevice: MTLCreateSystemDefaultDevice()!, options: [
    .workingColorSpace: NSNull(), .outputColorSpace: NSNull(), .cacheIntermediates: false,
])

// 선명화: 2x - 흐림 (OpenCV addWeighted(x,2,blur,-1) 과 같다)
guard let sharpK = CIColorKernel(source: "kernel vec4 k(__sample a, __sample b, float s){ return vec4(clamp(a.rgb + s*(a.rgb - b.rgb), 0.0, 1.0), 1.0); }") else { die("선명화 커널을 만들지 못했다") }

func morph(_ img: CIImage, _ name: String, _ r: Double) -> CIImage {
    img.applyingFilter(name, parameters: ["inputRadius": r])
}

// 칠판 바탕 밝기 지도 만들기용: 칠판인 곳만 남긴다(알파 = 칠판 여부)
guard let maskedK = CIColorKernel(source: "kernel vec4 k(__sample a, __sample m){ return vec4(a.rgb * m.r, m.r); }") else { die("커널 실패") }
// 밝기 고르게 펴기: 그 자리 바탕색(L)을 기준 바탕색(ref)으로 맞춘다. 글씨는 바탕 대비 비율이 유지된다
guard let flatK = CIColorKernel(source: """
kernel vec4 k(__sample a, __sample L, vec3 ref, float maxGain){
  vec3 bg = L.rgb / max(L.a, 0.0001);
  vec3 g = min(ref / max(bg, vec3(0.02)), vec3(maxGain));
  return vec4(clamp(a.rgb * g, 0.0, 1.0), 1.0);
}
""") else { die("커널 실패") }
let refBG = CIVector(x: CGFloat(Double(opts["refr"] ?? "0.45")!), y: CGFloat(Double(opts["refg"] ?? "0.53")!), z: CGFloat(Double(opts["refb"] ?? "0.43")!))
let sharpAmt = Double(opts["sharp"] ?? "1.0")!

func process(_ src: CIImage) -> CIImage {
    let ext = src.extent
    let sdr = src
    if debug == "sdr" { return sdr }

    // 칠판 영역: 절반 크기에서 찾는다(경계는 어차피 흐린다)
    let half = sdr.transformed(by: CGAffineTransform(scaleX: 0.5, y: 0.5))
    fMask.setValue(half, forKey: kCIInputImageKey)
    var mb = fMask.outputImage!.clampedToExtent()
    let rc = 12.5 * k / 2, ro = 7.5 * k / 2
    mb = morph(mb, "CIMorphologyMaximum", rc); mb = morph(mb, "CIMorphologyMinimum", rc)   // 구멍 메우기
    mb = morph(mb, "CIMorphologyMinimum", ro); mb = morph(mb, "CIMorphologyMaximum", ro)   // 잡티 지우기
    let m = mb.applyingFilter("CIGaussianBlur", parameters: ["inputRadius": max(0.75, 3 * k)])
        .transformed(by: CGAffineTransform(scaleX: 2, y: 2)).cropped(to: ext)
    if debug == "mask" { return m }

    // 칠판 바탕 밝기 지도: 1/4 크기에서 글씨를 지우고(최솟값), 칠판 안쪽만 모아 넓게 흐린다
    let qs = CGAffineTransform(scaleX: 0.5, y: 0.5)
    let q = half.transformed(by: qs)
    let qext = q.extent
    let er = morph(q.clampedToExtent(), "CIMorphologyMinimum", 5 * k)
    let mq = morph(mb.transformed(by: qs), "CIMorphologyMinimum", 7 * k)
    var L = maskedK.apply(extent: qext, arguments: [er, mq])!
    L = L.transformed(by: CGAffineTransform(scaleX: 0.25, y: 0.25))
        .applyingFilter("CIGaussianBlur", parameters: ["inputRadius": 5 * k])
        .transformed(by: CGAffineTransform(scaleX: 16, y: 16))
    if debug == "illum" { return L.cropped(to: ext).applyingFilter("CIColorMatrix", parameters: ["inputAVector": CIVector(x: 0, y: 0, z: 0, w: 0), "inputBiasVector": CIVector(x: 0, y: 0, z: 0, w: 1)]) }
    let flat = flatK.apply(extent: ext, arguments: [sdr, L, refBG, 6.0])!
    if debug == "flat" { return flat.applyingFilter("CIBlendWithRedMask", parameters: [kCIInputBackgroundImageKey: sdr, kCIInputMaskImageKey: m]) }

    // 칠판 안: 곡선·채도 → 선명화
    fBoard.setValue(flat, forKey: kCIInputImageKey)
    let x = fBoard.outputImage!
    let bl = x.clampedToExtent().applyingFilter("CIGaussianBlur", parameters: ["inputRadius": max(1.0, 3 * k)]).cropped(to: ext)
    let sharp = sharpK.apply(extent: ext, arguments: [x, bl, sharpAmt])!
    return sharp.applyingFilter("CIBlendWithRedMask", parameters: [kCIInputBackgroundImageKey: sdr, kCIInputMaskImageKey: m])
}

guard reader.startReading() else { die("읽기 실패: \(String(describing: reader.error))") }
guard writer.startWriting() else { die("쓰기 실패: \(String(describing: writer.error))") }
writer.startSession(atSourceTime: .zero)

let began = Date()
var n = 0
var firstPTS: CMTime? = nil
let expect = Int(((durSec ?? (total - startSec)) * Double(fps)).rounded())
while let sb = rout.copyNextSampleBuffer() {
    guard let pb = CMSampleBufferGetImageBuffer(sb) else { continue }
    let pts = CMSampleBufferGetPresentationTimeStamp(sb)
    if pts < t0 { continue }
    if firstPTS == nil { firstPTS = pts }
    autoreleasepool {
        let src = CIImage(cvPixelBuffer: pb, options: [.colorSpace: NSNull()])
        let out = process(src)
        var ob: CVPixelBuffer?
        CVPixelBufferPoolCreatePixelBuffer(nil, adaptor.pixelBufferPool!, &ob)
        guard let ob else { die("버퍼 없음") }
        ctx.render(out, to: ob, bounds: CGRect(x: 0, y: 0, width: W, height: H), colorSpace: nil)
        while !win.isReadyForMoreMediaData { usleep(1000) }
        if !adaptor.append(ob, withPresentationTime: pts - t0) { die("append 실패: \(String(describing: writer.error))") }
    }
    n += 1
    if n % 300 == 0 {
        let el = Date().timeIntervalSince(began)
        FileHandle.standardError.write(String(format: "\r%d/%d 프레임  %.1f fps  (%.0f초 경과)", n, expect, Double(n) / el, el).data(using: .utf8)!)
    }
}
win.markAsFinished()
await writer.finishWriting()
let el = Date().timeIntervalSince(began)
if writer.status != .completed { die("\n끝맺기 실패: \(String(describing: writer.error))") }
let lead = firstPTS.map { ($0 - t0).seconds } ?? 0
print(String(format: "\nframes=%d seconds=%.1f fps=%.1f first_frame_offset=%.4f", n, el, Double(n) / el, lead))
