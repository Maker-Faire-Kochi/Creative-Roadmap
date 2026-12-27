// The official Make: Makey as an actor on the 3D stage (the user, 2026-12-27: "we are only following official make
// guideline"). The drawing is the fusion workflow's model, unchanged (workflows/make-with-makey-fusion/src/makey/makeyMake.js:
// no mouth, no antennae, no visor); there is no second Makey in this repo. The movement (the wave, the hop, the fall and
// getting up, the glances) is the website's MakeyGait, which only plans numbers: each frame its joints are laid on the
// official body. The website's own drawing of him (model.ts: antennae, visor, amber eyes) is never used.
import * as THREE from 'three'
import type { RobotCommand } from '../../vendor/website/app/three/robots/types'
import { ARM_L, ARM_R, MAKEY_GAIT, MAKEY_STEP, MakeyGait, NQ, lerpPose, newPose, poseJoints } from '../../vendor/website/app/three/robots/makey/gait'
// @ts-expect-error plain JS from the fusion workflow; bundle.mjs maps its browser paths (/three/…) to this package's three
import { buildMakeyMake } from '../../../make-with-makey-fusion/src/makey/makeyMake.js'

/** His height on the stage (m), dome to feet; the model is 4.14 head heights tall. */
export const HEIGHT = 0.26
const S = HEIGHT / 4.14
/** The model's leg, in head heights: hip height, thigh, shin to ankle, ankle to sole, half the hips' width. */
const LEG = { hip: 1.47, thigh: 0.6, shin: 0.64, ankle: 0.2 }
const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x))

/** The website's stage manages colour; the model's shaders write their colours straight to the screen, so they need them as sRGB. */
function screenColours(root: THREE.Object3D, seen: Set<THREE.Material>) {
  root.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined
    if (!m?.isShaderMaterial || seen.has(m)) return
    seen.add(m)
    for (const u of Object.values(m.uniforms)) if (u.value instanceof THREE.Color) u.value.convertLinearToSRGB()
  })
}

/**
 * An eye's ink ring looks chipped in the model: the outline pushes each point along its averaged normal, and on a thin
 * disc the big front triangles win at some points and not at others. Push it straight outward instead, and lift the
 * eye a hair so the dome doesn't cover the ring.
 */
function cleanEye(eye: THREE.Object3D) {
  const ring = (eye.children[0]?.children[1] as THREE.Mesh | undefined)?.geometry
  if (!ring?.index) throw new Error('the official Makey model\'s eyes changed: update cleanEye() in src/stage/makey.ts')
  const p = ring.attributes.position!, out = new Float32Array(p.count * 3)
  const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], n = new THREE.Vector3(), e = new THREE.Vector3()
  for (let i = 0; i < ring.index.count; i += 3) {
    const at = [0, 1, 2].map(j => ring.index!.getX(i + j))
    at.forEach((a, j) => v[j]!.fromBufferAttribute(p, a))
    n.subVectors(v[1]!, v[0]!).cross(e.subVectors(v[2]!, v[0]!)).normalize()
    if (Math.abs(n.z) < 0.5) for (const a of at) { out[a * 3]! += n.x; out[a * 3 + 1]! += n.y }
  }
  for (let a = 0; a < p.count; a++) {
    const l = Math.hypot(out[a * 3]!, out[a * 3 + 1]!) || 1
    out[a * 3]! /= l
    out[a * 3 + 1]! /= l
  }
  ring.setAttribute('normal', new THREE.BufferAttribute(out, 3))
  eye.translateZ(0.05)
}

export type Makey = ReturnType<typeof createMakey>

export function createMakey(o: { seed: number }) {
  const gait = new MakeyGait(o.seed, false)
  const seen = new Set<THREE.Material>()
  const build = (face: string) => {
    const g = buildMakeyMake({ style: 'flat', face, liveLegs: true }) as THREE.Group
    screenColours(g, seen)
    return g
  }
  const need = <T>(x: T | undefined | null, what: string): T => {
    if (!x) throw new Error(`the official Makey model has no ${what}: makeyMake.js changed, update src/stage/makey.ts`)
    return x
  }

  // root (on the ground) → pelvis (his hips: the pivot of a bow or a fall) → the model, hung from its hips
  const root = new THREE.Group(), pelvis = new THREE.Group(), model = build('neutral')
  root.name = 'makey'
  pelvis.rotation.order = 'YXZ'
  model.scale.setScalar(S)
  model.position.y = -LEG.hip * S
  pelvis.add(model)
  root.add(pelvis)

  const head = need(model.getObjectByName('head'), 'head'), torso = need(head.parent, 'torso')
  // His face is his eyes: neutral, smiling while he waves or hops, wide as he topples, crosses once he is down.
  const faces: Record<string, THREE.Object3D> = { neutral: head }
  for (const f of ['happy', 'surprised', 'dizzy']) { faces[f] = need(build(f).getObjectByName('head'), 'head'); torso.add(faces[f]!) }
  for (const h of Object.values(faces)) { h.rotation.order = 'YXZ'; h.children.slice(1).forEach(cleanEye) }

  const grips: THREE.Object3D[] = []
  model.traverse((x) => { if (x.name === 'grip') grips.push(x) })
  if (grips.length !== 2) need(null, 'pair of grips')
  // the model lists his right arm first; the gait and the storyboards say left first
  const arms = [grips[1]!, grips[0]!].map((grip) => {
    const elbow = need(grip.parent, 'elbow'), shoulder = need(elbow.parent?.parent, 'shoulder')
    // where a held tool passes through the claw
    const wrist = new THREE.Group()
    wrist.name = 'wrist'
    wrist.position.set(0, -0.14, 0)
    grip.add(wrist)
    return { shoulder, elbow, grip, wrist }
  })
  const legs = [1, 0].map((i) => {
    const hip = need(model.children[0]?.children[i], 'leg'), knee = need(hip.children[1], 'knee'), ankle = need(knee.children[2], 'ankle')
    return { hip, knee, ankle }
  })

  const pose = newPose(), q: number[] = new Array(NQ).fill(0), position = new THREE.Vector3()
  const sync = () => position.set(gait.cur.x, 0, gait.cur.z)
  const box = new THREE.Box3()
  let down = false // he has hit the ground in this fall

  function frame(alpha: number) {
    lerpPose(gait.prev, gait.cur, clamp(alpha, 0, 1), pose)
    poseJoints(pose, q)
    const y = LEG.hip * S + (pose.y - MAKEY_GAIT.standH)
    pelvis.position.set(pose.x, y, pose.z)
    pelvis.rotation.set(pose.pitch, pose.yaw, pose.roll)
    const face = gait.fallen ? (down ? 'dizzy' : 'surprised') : gait.waving || gait.mode === 'hop' ? 'happy' : 'neutral'
    for (const [f, h] of Object.entries(faces)) { h.visible = f === face; h.rotation.set(-pose.neckPitch, pose.neckYaw, pose.headTilt) }
    arms.forEach((a, i) => {
      const b = i === 0 ? ARM_L : ARM_R
      a.shoulder.rotation.set(q[b]!, 0, q[b + 1]!)
      a.elbow.rotation.set(q[b + 2]!, 0, q[b + 3]!)
      a.grip.rotation.z = q[b + 4]!
    })
    // Legs: his own are shorter than the gait's, so standing, stepping and hopping are solved for his (two links in the
    // forward plane, soles level); a scripted fall gives its joints outright. pose.k blends the two.
    legs.forEach((l, i) => {
      const f = pose.feet[i]!, o = i * 6
      const fwd = (f.x - pose.x) * Math.sin(pose.yaw) + (f.z - pose.z) * Math.cos(pose.yaw)
      const down = y - f.y - LEG.ankle * S, a = LEG.thigh * S, b = LEG.shin * S
      const d = clamp(Math.hypot(fwd, down), Math.abs(a - b) + 1e-4, a + b - 1e-6)
      const bend = Math.PI - Math.acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1))
      const lift = Math.atan2(fwd, down) + Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)) + pose.pitch
      const k = pose.k, hip = -lift * (1 - k) + q[o + 2]! * k, knee = bend * (1 - k) + q[o + 3]! * k
      l.hip.rotation.set(hip, 0, q[o + 1]! * k)
      l.knee.rotation.x = knee
      l.ankle.rotation.x = -(hip + knee + pose.pitch) * (1 - k) + q[o + 4]! * k
    })
    // Lying down, the gait holds the website's body off the ground; his is another shape, so set his lowest point on it.
    if (pose.k > 0) {
      root.updateWorldMatrix(true, true)
      const inv = root.matrixWorld.clone().invert()
      box.makeEmpty()
      const v = new THREE.Vector3()
      model.traverseVisible((x) => {
        const mesh = x as THREE.Mesh
        if (!mesh.isMesh) return
        const p = mesh.geometry.attributes.position!
        for (let n = 0; n < p.count; n += 3) box.expandByPoint(v.fromBufferAttribute(p, n).applyMatrix4(mesh.matrixWorld).applyMatrix4(inv))
      })
      pelvis.position.y -= box.min.y * pose.k
    }
  }

  sync()
  frame(1)
  return {
    root,
    gait,
    /** The held tools' points, left hand first. */
    wrists: arms.map(a => a.wrist),
    maxSpeed: MAKEY_STEP.maxSpeed,
    position,
    get heading() { return gait.heading },
    get busy() { return gait.busy },
    get fallen() { return gait.fallen },
    placeAt(x: number, z: number, heading: number) { gait.placeAt(x, z, heading); sync(); frame(1) },
    step(dt: number, cmd: RobotCommand) { gait.step(dt, cmd); sync(); down = gait.fallen && (down || Math.abs(gait.cur.pitch) > 1.2) },
    frame,
    lookAt(p: THREE.Vector3 | null) { gait.lookAt(p) },
    react(kind: 'tap' | 'shove' | 'tumble') { gait.react(kind) },
    /** +1 his left arm, -1 his right, 0 both. */
    wave(side: number) { gait.wave(side) },
    /** A point in his head (the speech bubble's anchor adds the clearance above it). */
    headPoint(out: THREE.Vector3) { torso.updateWorldMatrix(true, false); return out.set(0, 1.05, 0).applyMatrix4(torso.matrixWorld) },
    dispose() { root.removeFromParent(); root.traverse(x => (x as THREE.Mesh).geometry?.dispose()); seen.forEach(m => m.dispose()) },
  }
}
