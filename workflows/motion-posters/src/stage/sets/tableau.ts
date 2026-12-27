// The tableau: our stage for a poster's beats. Each beat sets out CC0 props from the design system's library
// (design-system/3d, restyled to its standard) and, where a person or a robot is the subject, an actor (the official
// Makey, ../makey.ts; the makerfaire.in duck, dog, balancer and people), then plays the beat's motions, effects and actions
// at the times the storyboard gives (render.mjs resolves them to poster seconds). Props a beat keeps carry over to
// the next beat; the rest shrink away as the beat ends and the next beat's props come in. The camera frames each
// beat's props from an elevated three-quarter view; entry.ts adds the beat's camera move on top.
import * as THREE from 'three'
import type { SceneContext, SceneInstance } from '../../../vendor/website/app/three/core/stage'
import type { Robot, RobotCommand } from '../../../vendor/website/app/three/robots/types'
import { createBalancer } from '../../../vendor/website/app/three/robots/balancer/balancer'
import { createDog } from '../../../vendor/website/app/three/robots/dog/dog'
import { createDuck } from '../../../vendor/website/app/three/robots/duck/duck'
import { createPerson } from '../../../vendor/website/app/three/people/person'
import { createMakey } from '../makey'
import {
  Director, FX, Library, addLights, createMaterials, fitOrtho,
  type FxName, type Fx, type Manifest, type MotionName, type MotionParams, type Model,
} from '../../../../../design-system/3d/src/index'

type V3 = [number, number, number]
export interface PropSpec { name: string, model: string, at?: V3, yaw?: number, scale?: number, keep?: boolean }
/** Makey holds a prop: each frame the prop's base sits at the hand(s) (both: between them), plus offset (m). */
export interface HoldSpec { prop: string, hand?: 'left' | 'right' | 'both', offset?: V3, /** The tool points down (its base is up in his fist). */ down?: boolean }
// A Makey may hold one prop, or one in each hand (an array of holds: e.g. a spanner left, a screwdriver right).
/**
 * Makey's arms held in a pose: ten joint values, left arm then right, each [shoulder pitch, shoulder roll, elbow x,
 * elbow z, wrist] in radians (the gait's own Arm5 order; pitch negative brings the arm forward, roll positive out to
 * the side). Set after every gait step, so a wave or a hop no longer moves the arms.
 */
export type ArmPose = [number, number, number, number, number, number, number, number, number, number]
export interface ActorSpec {
  name: string,
  kind: 'makey' | 'duck' | 'dog' | 'balancer' | 'person',
  variant?: string, seed?: number, at?: V3, yaw?: number, keep?: boolean,
  look?: Record<string, unknown>, accent?: boolean | 'red' | 'cyan' | 'accent' | 'dark',
  hold?: HoldSpec | HoldSpec[], arms?: ArmPose,
}
export interface BeatSpec {
  start: number
  end: number
  /** The last beat before the end card: its props stay. */
  final?: boolean
  frame?: { at?: V3, view?: number, yaw?: number, pitch?: number }
  props?: PropSpec[]
  actors?: ActorSpec[]
  /** [motion, target ("fan" or "fan.blades"), time, params] */
  do?: [MotionName, string, number, MotionParams?][]
  /** [effect, time, params]; points may name a prop: "@fan" is its position, "@fan+[0,0.1,0]" offset from it. */
  fx?: [FxName, number, Record<string, unknown>][]
  /** [action, actor, time, options] */
  act?: [string, string, number, Record<string, unknown>?][]
}

interface Actor { holder: THREE.Group, step(dt: number): void, frame(a: number): void, play(action: string, o?: Record<string, unknown>): void, size: THREE.Vector3, head?(out: THREE.Vector3): THREE.Vector3, wrists?: THREE.Object3D[] }

const ENTER = new Set(['drop', 'pop', 'rise', 'slide'])
const EXIT_S = 0.3

export default async function create(ctx: SceneContext, opts: { beats: BeatSpec[], manifest: Manifest, base: string, warm: number, t0?: number, fill?: number }): Promise<SceneInstance & { edges(on: boolean): void, anchor(name: string, out: THREE.Vector3): THREE.Vector3 | null }> {
  const scene = new THREE.Scene()
  addLights(scene)
  const m = createMaterials()
  const lib = new Library(opts.manifest, opts.base, m)
  const director = new Director(m)
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.01, 60)
  let aspect = 1

  const things = new Map<string, { root: THREE.Object3D, model?: Model, actor?: Actor }>()
  const effects: Fx[] = []
  const actors: Actor[] = []
  const acts: { t: number, actor: Actor, action: string, o?: Record<string, unknown>, done: boolean }[] = []

  const IDLE: RobotCommand = { speed: 0, yawRate: 0 }
  /** The visible bounds of a robot at rest, without the hidden contact shadow and selection marker. */
  const measureRobot = (root: THREE.Object3D) => {
    root.updateMatrixWorld(true)
    const box = new THREE.Box3()
    root.traverse((o) => {
      const mesh = o as THREE.Mesh
      if (!mesh.isMesh || !mesh.visible) return
      const mat = mesh.material as THREE.Material | THREE.Material[] | undefined
      if (!mat || (Array.isArray(mat) ? mat.every(m => !m.visible) : !mat.visible)) return
      box.expandByObject(mesh)
    })
    const size = box.getSize(new THREE.Vector3())
    return new THREE.Vector3(Math.max(size.x, 0.08), Math.max(size.y, 0.08), Math.max(size.z, 0.08))
  }

  const makeActor = (s: ActorSpec): Actor => {
    const holder = new THREE.Group()
    if (s.kind === 'makey') {
      const makey = createMakey({ seed: s.seed ?? 31 })
      holder.add(makey.root)
      makey.placeAt(0, 0, 0)
      const cmd: RobotCommand = { speed: 0, yawRate: 0 }
      return {
        holder, size: new THREE.Vector3(0.2, 0.26, 0.14), wrists: makey.wrists,
        step: dt => {
          makey.step(dt, cmd)
          // A held arm pose overwrites the gait's arm joints (pose q[12..21]) on both poses the frame lerps between.
          if (s.arms) for (const p of [makey.gait.prev, makey.gait.cur]) for (let j = 0; j < 10; j++) p.q[12 + j] = s.arms[j]!
        },
        frame: a => makey.frame(a),
        head: out => makey.headPoint(out),
        play: (action, o) => {
          // wave: { side } +1 left arm (default), -1 right, 0 both. look: { at: [x, y, z] } turns the head (difference reels);
          // with world: true the point is a stage point, taken into Makey's own frame (it stands moved and turned).
          if (action === 'wave') makey.wave(typeof o?.side === 'number' ? o.side : 1)
          else if (action === 'look') {
            const p = o?.at as V3 | undefined
            if (p && o?.world) holder.updateMatrixWorld(true)
            makey.lookAt(p ? (o?.world ? holder.worldToLocal(new THREE.Vector3(...p)) : new THREE.Vector3(...p)) : null)
          }
          else if (action === 'hop') makey.react('tap')
          else makey.react(action as never)
        },
      }
    }
    if (s.kind === 'person') {
      const p = createPerson(ctx, { seed: s.seed ?? 3, variant: (s.variant ?? 'shirt') as never, posterMode: false, look: s.look as never, accent: s.accent === true })
      holder.add(p.root)
      p.placeAt(0, 0, 0)
      const h = s.variant === 'child' ? 1.15 : 1.7
      return {
        holder, size: new THREE.Vector3(0.5, h, 0.3),
        step: dt => p.step(dt),
        frame: a => p.frame(a),
        play: (action, o) => p.play(action as never, o as never),
      }
    }
    if (s.arms) throw new Error(`"${s.name}" (${s.kind}) has no arm pose; arms are Makey's only`)
    const accent = typeof s.accent === 'string' ? s.accent : 'dark'
    const seed = s.seed ?? { duck: 11, dog: 12, balancer: 13 }[s.kind]
    const robot: Robot = s.kind === 'duck'
      ? createDuck(ctx, { accent, seed, posterMode: true })
      : s.kind === 'dog'
        ? createDog(ctx, { accent, seed, posterMode: true })
        : createBalancer(ctx, { accent, seed, posterMode: true })
    holder.add(robot.root)
    robot.placeAt(0, 0, 0)
    robot.frame(1)
    return {
      holder, size: measureRobot(robot.root),
      step: dt => robot.step(dt, IDLE),
      frame: a => robot.frame(a),
      head: out => robot.headPoint(out),
      play: (action, o) => {
        if (action === 'look') {
          const p = o?.at as V3 | undefined
          if (p && o?.world) holder.updateMatrixWorld(true)
          robot.lookAt(p ? (o?.world ? holder.worldToLocal(new THREE.Vector3(...p)) : new THREE.Vector3(...p)) : null)
        }
        else if (action === 'wave') {
          if (!robot.wave) throw new Error(`"${s.name}" (${s.kind}) has no wave`)
          robot.wave(typeof o?.side === 'number' ? o.side : 1)
        }
        else if (action === 'hop') robot.react('tap')
        else if (action === 'tumble' || action === 'shove' || action === 'tap') robot.react(action)
        else throw new Error(`"${s.name}" (${s.kind}) cannot "${action}"`)
      },
    }
  }

  // Build every beat's things (kept ones are reused), then schedule their entries and exits.
  const lifetimes = new Map<string, { first: number, last: number }>()
  for (let bi = 0; bi < opts.beats.length; bi++) {
    const beat = opts.beats[bi]!
    const specs: (PropSpec | ActorSpec)[] = [...(beat.props ?? []), ...(beat.actors ?? [])]
    for (const s of specs) {
      const existing = things.get(s.name)
      if (existing && s.keep) { lifetimes.get(s.name)!.last = bi; continue }
      if (existing) throw new Error(`beat ${bi + 1}: "${s.name}" is already on stage; add keep: true or use another name`)
      let root: THREE.Object3D, model: Model | undefined, actor: Actor | undefined
      if ('model' in s) {
        model = await lib.instantiate(s.model)
        root = model.root
      }
      else {
        actor = makeActor(s)
        actors.push(actor)
        root = actor.holder
      }
      root.position.set(...(s.at ?? [0, 0, 0]))
      root.rotation.y = s.yaw ?? 0
      if ('scale' in s && s.scale) root.scale.setScalar(s.scale)
      scene.add(root)
      things.set(s.name, { root, model, actor })
      lifetimes.set(s.name, { first: bi, last: bi })
    }
  }
  const target = (name: string) => {
    const [base, part] = name.split('.')
    const th = things.get(base!)
    if (!th) throw new Error(`No prop or actor "${base}" on stage`)
    if (!part) return { object: th.root, model: th.model }
    const o = th.model?.parts[part]
    if (!o) throw new Error(`"${base}" (${th.model?.id}) has no part "${part}"`)
    // A part moves in its model's source units; its moves are given in metres.
    th.root.updateMatrixWorld(true)
    const ws = o.parent!.getWorldScale(new THREE.Vector3()).x / th.root.getWorldScale(new THREE.Vector3()).x
    return { object: o, model: th.model, unit: 1 / ws }
  }
  // Entries: a thing's first beat may give one (drop, pop, rise, slide); otherwise it pops in, staggered.
  const entered = new Set<string>()
  opts.beats.forEach((beat) => {
    for (const [name, t, motion] of (beat.do ?? []).map(d => [d[1], d[2], d[0]] as const))
      if (ENTER.has(motion) && !name.includes('.')) entered.add(name)
  })
  let stagger = 0
  for (const [name, life] of lifetimes) {
    const beat = opts.beats[life.first]!
    if (!entered.has(name)) director.play(target(name), 'pop', beat.start + 0.05 + 0.08 * stagger++, { dur: 0.45 })
    const lastBeat = opts.beats[life.last]!
    if (!lastBeat.final) director.play(target(name), 'shrink', lastBeat.end - EXIT_S, { dur: EXIT_S })
  }
  // The beats' own motions, effects and actions.
  const point = (v: unknown): V3 => {
    if (Array.isArray(v)) return v as V3
    const s = String(v), mt = s.match(/^@([\w-]+)(?:\+\[([^\]]+)\])?$/)
    if (!mt) throw new Error(`Bad point ${s}`)
    const p = things.get(mt[1]!)!.root.position.clone()
    if (mt[2]) p.add(new THREE.Vector3(...mt[2].split(',').map(Number) as V3))
    return p.toArray() as V3
  }
  for (const beat of opts.beats) {
    for (const [motion, name, t, p] of beat.do ?? []) director.play(target(name), motion, t, p ?? {})
    for (const [kind, t, p] of beat.fx ?? []) {
      const o: Record<string, unknown> = { ...p, t0: t, m }
      for (const k of ['at', 'from', 'to', 'spine']) if (k in o) o[k] = point(o[k])
      if (Array.isArray(o.points)) o.points = (o.points as unknown[]).map(point)
      const fx = (FX[kind] as (o: never) => Fx)(o as never)
      scene.add(fx.object)
      // An effect belongs to its beat: it stops when the beat's things leave (or at the end, for the last beat).
      const until = beat.final ? Infinity : beat.end
      effects.push({ object: fx.object, update: t => { fx.update(t); if (t >= until) fx.object.visible = false } })
    }
    for (const [action, name, t, o] of beat.act ?? []) {
      const a = things.get(name)?.actor
      if (!a) throw new Error(`"${name}" is not an actor`)
      acts.push({ t, actor: a, action, o, done: false })
    }
  }

  // Holds: a prop follows Makey's wrist(s) (left hand first).
  const holds: (() => void)[] = []
  for (const beat of opts.beats) for (const s of beat.actors ?? []) {
    if (!s.hold) continue
    if (s.kind !== 'makey') throw new Error(`"${s.name}" (${s.kind}) cannot hold a prop; only Makey has wrists`)
    for (const h of Array.isArray(s.hold) ? s.hold : [s.hold]) {
      const actor = things.get(s.name)!, prop = things.get(h.prop)
      if (!prop || !prop.model) throw new Error(`${s.name} holds "${h.prop}", which is not a prop on stage`)
      const wrists = actor.actor?.wrists ?? []
      const hand = h.hand ?? 'both'
      const use = hand === 'both' ? wrists : [wrists[hand === 'left' ? 0 : 1]!]
      if (!use.length || use.some(w => !w)) throw new Error(`${s.name} has no wrist to hold with`)
      const off = new THREE.Vector3(...(h.offset ?? [0, 0, 0])), p = new THREE.Vector3()
      holds.push(() => {
        actor.root.updateMatrixWorld(true)
        const at = new THREE.Vector3()
        for (const w of use) at.add(w.getWorldPosition(p))
        prop.root.position.copy(at.divideScalar(use.length).add(off))
        if (h.down) prop.root.rotation.z = Math.PI // every frame: the director writes the prop's rest pose first
      })
    }
  }

  // The framing per beat: given, or fitted round the beat's things at rest.
  const frames = opts.beats.map((beat) => {
    const box = new THREE.Box3()
    for (const s of [...(beat.props ?? []), ...(beat.actors ?? [])]) {
      const th = things.get(s.name)!
      const size = th.model?.size ?? th.actor!.size
      const sc = th.root.scale.x, p = th.root.position
      box.expandByPoint(new THREE.Vector3(p.x - size.x * sc / 2, p.y, p.z - size.z * sc / 2))
      box.expandByPoint(new THREE.Vector3(p.x + size.x * sc / 2, p.y + size.y * sc, p.z + size.z * sc / 2))
    }
    const centre = beat.frame?.at ? new THREE.Vector3(...beat.frame.at) : box.getCenter(new THREE.Vector3())
    const size = box.getSize(new THREE.Vector3())
    return { centre, size, view: beat.frame?.view, yaw: beat.frame?.yaw ?? -0.62, pitch: beat.frame?.pitch ?? 0.52 }
  })

  let time = 0
  // The stage may start mid-poster (after a cut from a website scene): t0 is the poster time it starts at.
  const posterTime = () => time - opts.warm + (opts.t0 ?? 0)
  return {
    scene,
    camera,
    step(dt) {
      time += dt
      const t = posterTime()
      for (const a of acts) if (!a.done && t >= a.t) { a.done = true; a.actor.play(a.action, a.o) }
      for (const a of actors) a.step(dt)
    },
    frame(alpha) {
      const t = posterTime()
      director.update(t)
      for (const fx of effects) fx.update(t)
      for (const a of actors) a.frame(alpha)
      for (const h of holds) h()
      // The current beat's framing (the end card keeps the last).
      let i = opts.beats.findIndex(b => t < b.end)
      if (i < 0) i = opts.beats.length - 1
      const f = frames[i]!
      const width = Math.hypot(f.size.x, f.size.z)
      // fill < 1 frames closer: the Weave look's object fills its hole in the text.
      const view = (f.view ?? Math.max(f.size.y * 1.5, width * 1.25 / aspect, 0.2)) * (opts.fill ?? 1)
      const d = 20
      camera.position.set(
        f.centre.x + Math.sin(f.yaw) * Math.cos(f.pitch) * d,
        f.centre.y + Math.sin(f.pitch) * d,
        f.centre.z + Math.cos(f.yaw) * Math.cos(f.pitch) * d)
      camera.lookAt(f.centre)
      camera.zoom = 1
      fitOrtho(camera, aspect, 1, view)
    },
    resize(w, h) {
      aspect = w / h
      fitOrtho(camera, w, h, 1)
    },
    /**
     * The speech bubble's anchor: a point just above an actor's head, in world space (null while the actor is off
     * stage or still too small to speak). The poster projects it and points the bubble's tail at it.
     */
    anchor(name, out) {
      const th = things.get(name)
      if (!th?.actor?.head || !th.root.visible) return null
      th.root.updateMatrixWorld(true)
      if (th.root.getWorldScale(out).x < 0.35) return null
      return th.actor.head(out).add(new THREE.Vector3(0, 0.075 * th.root.scale.x, 0))
    },
    /** Ink edges disappear on ink and blue grounds; the faces carry the form there. */
    edges(on) {
      m.line.visible = on
      m.lineFaint.visible = on
    },
    dispose() {
      scene.traverse(o => (o as THREE.Mesh).geometry?.dispose())
    },
  }
}
