// Gives a cutout the trial's sticker edge: scaled to a target width, a white edge (whiteRadius px) and an ink
// hairline (#121212, inkWidth px) round its silhouette, baked into the PNG.
import CoreImage
import CoreImage.CIFilterBuiltins
import Foundation
// sticker <in.png> <out.png> <targetWidth> <whiteRadius> <inkWidth>
let a = CommandLine.arguments
var img = CIImage(contentsOf: URL(fileURLWithPath: a[1]))!
let tw = Double(a[3])!, wr = Double(a[4])!, iw = Double(a[5])!
let s = tw / img.extent.width
img = img.transformed(by: CGAffineTransform(scaleX: s, y: s))
let pad = wr + iw + 4
img = img.transformed(by: CGAffineTransform(translationX: pad - img.extent.minX, y: pad - img.extent.minY))
let canvas = CGRect(x: 0, y: 0, width: (img.extent.maxX + pad).rounded(.up), height: (img.extent.maxY + pad).rounded(.up))
func solid(_ r: Double, _ c: CIColor) -> CIImage {
  // hard-edged alpha silhouette dilated by r, filled with c
  let alpha = img.applyingFilter("CIColorMatrix", parameters: ["inputRVector": CIVector(x:0,y:0,z:0,w:0), "inputGVector": CIVector(x:0,y:0,z:0,w:0), "inputBVector": CIVector(x:0,y:0,z:0,w:0), "inputAVector": CIVector(x:0,y:0,z:0,w:1), "inputBiasVector": CIVector(x:1,y:1,z:1,w:0)])
  let thr = alpha.applyingFilter("CIColorClamp").applyingFilter("CIColorMatrix", parameters: ["inputAVector": CIVector(x:0,y:0,z:0,w:8), "inputBiasVector": CIVector(x:0,y:0,z:0,w:-2)]).applyingFilter("CIColorClamp")
  let dil = r > 0 ? thr.applyingFilter("CIMorphologyMaximum", parameters: ["inputRadius": r]) : thr
  let smooth = dil.applyingFilter("CIGaussianBlur", parameters: ["inputRadius": 0.8]).cropped(to: canvas)
  let fill = CIImage(color: c).cropped(to: canvas)
  return fill.applyingFilter("CIBlendWithAlphaMask", parameters: ["inputBackgroundImage": CIImage.empty().cropped(to: canvas), "inputMaskImage": smooth])
}
let ink = solid(wr + iw, CIColor(red: 0.07, green: 0.07, blue: 0.07))
let white = solid(wr, CIColor(red: 1, green: 1, blue: 1))
let out = img.composited(over: white.composited(over: ink)).cropped(to: canvas)
try CIContext().writePNGRepresentation(of: out, to: URL(fileURLWithPath: a[2]), format: .RGBA8, colorSpace: CGColorSpace(name: CGColorSpace.sRGB)!)
print("ok", canvas.size)
