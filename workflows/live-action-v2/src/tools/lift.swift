// Lifts the subject out of a photo with macOS Vision (VNGenerateForegroundInstanceMaskRequest, macOS 14+): every
// foreground instance, cropped to their extent, transparent elsewhere. Works on objects (trains), not only people.
// usage: lift <in.jpg> <out.png>
import Vision
import CoreImage
import CoreImage.CIFilterBuiltins
import AppKit
let a = CommandLine.arguments
let url = URL(fileURLWithPath: a[1]); let out = URL(fileURLWithPath: a[2])
let ci = CIImage(contentsOf: url)!
let h = VNImageRequestHandler(ciImage: ci)
let r = VNGenerateForegroundInstanceMaskRequest()
try h.perform([r])
guard let res = r.results?.first else { print("no subject"); exit(1) }
print("instances:", res.allInstances.count)
let pb = try res.generateMaskedImage(ofInstances: res.allInstances, from: h, croppedToInstancesExtent: true)
let img = CIImage(cvPixelBuffer: pb)
let ctx = CIContext()
try ctx.writePNGRepresentation(of: img, to: out, format: .RGBA8, colorSpace: CGColorSpace(name: CGColorSpace.sRGB)!)
print("ok", img.extent)
