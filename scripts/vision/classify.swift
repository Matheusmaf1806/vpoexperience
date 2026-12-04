// Classifica fotos com o Vision do macOS (offline, grátis). Uso: classify <arquivo>...
// Saída: uma linha JSON por foto: {"file": "...", "labels": {"bedroom": 85, ...}}
import Vision
import Foundation

for path in CommandLine.arguments.dropFirst() {
  let req = VNClassifyImageRequest()
  let handler = VNImageRequestHandler(url: URL(fileURLWithPath: path))
  var labels: [String: Int] = [:]
  if (try? handler.perform([req])) != nil {
    for o in (req.results ?? []) where o.confidence >= 0.08 { labels[o.identifier] = Int((o.confidence * 100).rounded()) }
  }
  let obj: [String: Any] = ["file": (path as NSString).lastPathComponent, "labels": labels]
  if let data = try? JSONSerialization.data(withJSONObject: obj), let s = String(data: data, encoding: .utf8) { print(s) }
}
