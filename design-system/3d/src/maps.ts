// Map plates: a place's outline cut from public-domain outline data (3d/STANDARD.md § Map plates), extruded into
// one opaque paper plate lying flat, north away from the default camera, with ink hairline edges. The outline is
// generated (tools/kerala-map.mjs → maps/kerala-outline.ts) with its source and sha256; the plate is built here, so
// it sits beside the beam kit. A plate is an illustration of the shape, never a survey map: only the places in
// its PLACES table are real positions.
import * as THREE from 'three'
import { edgesFor, type Model } from './restyle'
import type { Materials } from './palette'
import { KERALA_OUTLINE, KERALA_PLACES, KERALA_SOURCE } from './maps/kerala-outline'

/** Plate thickness (metres): a card-thick slab, like the pin map's board. */
const THICK = 0.03

function plate(id: string, outline: [number, number][], places: Record<string, [number, number]>, m: Materials): Model {
  // Shape space is (x, −z); rotating −90° about x lays it flat with the extrusion pointing up (+y).
  const s = new THREE.Shape(outline.map(([x, z]) => new THREE.Vector2(x, -z)))
  const geo = new THREE.ExtrudeGeometry(s, { depth: THICK, bevelEnabled: false }).rotateX(-Math.PI / 2)
  const root = new THREE.Group()
  const mesh = new THREE.Mesh(geo, m.face.light)
  root.add(mesh, edgesFor(geo, m, 20))
  // Each real place is a named part on the plate's top face, so props and effects can stand on it.
  const parts: Record<string, THREE.Object3D> = { plate: mesh }
  for (const [name, [x, z]] of Object.entries(places)) {
    const g = new THREE.Group()
    g.name = name
    g.position.set(x, THICK, z)
    root.add(g)
    parts[name] = g
  }
  const box = new THREE.Box3().setFromObject(mesh)
  const triangles = Math.round((geo.index ? geo.index.count : geo.getAttribute('position').count) / 3)
  return { id, root, parts, size: box.getSize(new THREE.Vector3()), triangles, meshes: [{ mesh, key: 'light', part: 'plate' }] }
}

export const MAPS: Record<string, { title: string, uses: string, source: typeof KERALA_SOURCE, thickness: number, places: Record<string, [number, number]>, build(m: Materials): Model }> = {
  'map-kerala': {
    title: 'Kerala: the state outline as a paper plate (1 m north to south)',
    uses: 'The place: Kerala, its makers all over it. Only Kochi is a real position on it.',
    source: KERALA_SOURCE,
    thickness: THICK,
    places: KERALA_PLACES,
    build: m => plate('map-kerala', KERALA_OUTLINE, KERALA_PLACES, m),
  },
}
