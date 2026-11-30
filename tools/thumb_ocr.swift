// Đọc chữ trên ảnh thumbnail bằng Vision (macOS), in JSON {đường dẫn: "chữ"} ra stdout.
//   swift tools/thumb_ocr.swift a.jpg b.jpg ...
// Dùng cho tools/title_patterns.py. Chỉ đọc file local, không gửi gì ra ngoài.
import Foundation
import Vision
import AppKit

var result: [String: String] = [:]
for path in CommandLine.arguments.dropFirst() {
    guard let img = NSImage(contentsOfFile: path),
          let cg = img.cgImage(forProposedRect: nil, context: nil, hints: nil) else { continue }
    let req = VNRecognizeTextRequest()
    req.recognitionLevel = .accurate
    req.usesLanguageCorrection = false
    let handler = VNImageRequestHandler(cgImage: cg, options: [:])
    try? handler.perform([req])
    let lines = (req.results ?? [])
        .filter { $0.boundingBox.height > 0.06 } // chữ đủ to để đọc ở cỡ feed; bỏ chữ nhỏ (logo, đồng hồ)
        .compactMap { $0.topCandidates(1).first?.string }
    result[path] = lines.joined(separator: " ")
}
let data = try JSONSerialization.data(withJSONObject: result, options: [.sortedKeys])
print(String(data: data, encoding: .utf8)!)
