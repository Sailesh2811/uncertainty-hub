import { useRef, useMemo, useState, useEffect, Suspense } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'

/**
 * HeroPhotonic3D — the figure that opens the learning index.
 *
 * This replaces the orbiting-electron atom. An atom is a picture of *matter*,
 * and it is the one picture the curriculum spends its first level dismantling;
 * it also says nothing about computing. What is drawn here instead is an actual
 * table-top experiment — a **Mach–Zehnder interferometer**, the smallest piece
 * of apparatus that demonstrates the whole of the beginner track in one glance,
 * and the working unit of photonic quantum computing:
 *
 *   1. a single photon leaves the source                          — a qubit
 *   2. the first beamsplitter puts it on *both* arms at once      — superposition
 *   3. a phase shifter advances one arm by φ                      — a Z-rotation
 *   4. the second beamsplitter recombines the two arms            — interference
 *   5. the detectors fire with probability cos²(φ/2), sin²(φ/2)   — measurement
 *
 * Step 5 is the point the figure is really making, and it is why the detectors
 * carry a live percentage: the photon is never split in half, the *amplitude*
 * is, and which detector clicks depends on a phase that no classical picture of
 * a particle-on-a-path can account for. φ sweeps a little further each cycle, so
 * a reader who watches for a few seconds sees the two detectors trade places.
 *
 * ── On colour ──
 * Same rule as the rest of the site: hue carries meaning, never decoration, and
 * nothing appears outside the cyan → indigo → magenta arc. Here hue encodes
 * **phase**. The beam leaves the source cyan; downstream of the phase shifter
 * the arm is tinted by how far φ has been advanced, so the colour of that arm
 * *is* the quantity the detectors are responding to. Indigo is not a third
 * brand colour — it is the midpoint of the two accents already in use.
 *
 * ── On theme ──
 * The apparatus does not flip. It is one instrument, lit one way, on both
 * Quantum Clear and Quantum Deep — only the stage behind it changes, and that
 * is done in CSS on `.learn-figure` rather than here.
 *
 * This is a deliberate reversal. The figure used to be drawn twice over, with a
 * second set of pigments and ordinary blending for the light page, and the two
 * versions were never the same object: the light one lost the additive glow the
 * beams are made of, so the one thing the figure exists to show — that the
 * brightness of a port *is* a probability — read as a flat grey line. Every
 * material carried a ternary, and every ternary was a second thing to keep in
 * agreement with the first.
 *
 * What replaces it is what a photograph of the real bench would do: a dark
 * anodised instrument under lab lighting reads on a white page and on a black
 * one alike, because its own key, fill and rim travel with it. The Canvas is
 * transparent, so the page's ground still shows through and the figure still
 * belongs to whichever theme is on — it simply is not repainted for it. The
 * Canvas therefore needs no `key`, and a theme switch no longer tears down the
 * scene and rebuilds every texture.
 */

// ── Bench layout ──────────────────────────────────────────────
// Everything sits on the XZ plane at beam height y = BEAM_Y. The two arms are
// deliberately equal in length (2.6 + 3.2 on each side) — a balanced
// interferometer, where any imbalance in the outputs can only come from φ.
const BEAM_Y = 0.3

// The bench slab, and the plane every mount has to stand on. These are the
// numbers that decide whether the apparatus is *bolted down* or floating: get
// BENCH_TOP wrong by a hair and every base either hovers or sinks into the
// breadboard, which is the single most expensive detail to get wrong because
// the eye reads it instantly even when it cannot say why.
// Sized to hold the apparatus with a hole or two to spare on every side: the
// laser's back plate reaches x ≈ −4.5 and D₁'s can reaches z ≈ −3.6, and an
// element overhanging the edge of its own table is the fastest way to make a
// render look like a diagram.
const BENCH_W = 8.6
const BENCH_D = 5.6
// Thick, because optical tables are. The top face is what everything is
// aligned to, so thickness is added downwards and BENCH_TOP stays put.
const BENCH_T = 0.5
const BENCH_TOP = -0.25
const BENCH_CY = BENCH_TOP - BENCH_T / 2
const BENCH_AT = [-0.1, 0, -1.15]          // where the slab is centred

// Optic groups all sit at beam height, so this is the bench surface expressed
// in *their* local frame — the floor a Mount has to reach down to.
const MOUNT_FLOOR = BENCH_TOP - BEAM_Y     // −0.55

// Real optical tables are drilled on a fixed pitch. 0.25 bench units here.
const HOLE_PITCH = 0.25

const SRC = [-3.1, BEAM_Y, 1.3]   // laser aperture
const BS1 = [-1.6, BEAM_Y, 1.3]   // first beamsplitter — makes the superposition
const M1 = [-1.6, BEAM_Y, -1.3]   // mirror, arm A
const M2 = [1.6, BEAM_Y, 1.3]     // mirror, arm B
const BS2 = [1.6, BEAM_Y, -1.3]   // second beamsplitter — interferes the arms
const D0 = [3.6, BEAM_Y, -1.3]    // detector 0 (transmitted port)
const D1 = [1.6, BEAM_Y, -3.3]    // detector 1 (reflected port)
const PS = [-1.6, BEAM_Y, 0.1]    // phase shifter, sitting in arm A

// Path lengths, in bench units. Used for both the beam meshes and the photon
// timing, so the wavepackets always arrive exactly at the optics.
const L_IN = 1.5
const L_A1 = 2.6   // BS1 → M1
const L_A2 = 3.2   // M1  → BS2
const L_B1 = 3.2   // BS1 → M2
const L_B2 = 2.6   // M2  → BS2
const L_ARM = L_A1 + L_A2      // == L_B1 + L_B2, by construction
const L_OUT = 2.0
const L_TOTAL = L_IN + L_ARM + L_OUT

const SPEED = 3.1              // bench units per second
const CYCLE = L_TOTAL / SPEED + 0.55   // one photon, plus a beat before the next
const PHI_STEP = 0.55          // how far φ advances between cycles, in radians

// Every optic in the loop turns a beam through 90°, so all four sit on the same
// 45° plane. A box's own normal is +z; rotating it π/4 about Y puts that normal
// on the diagonal, which is the plane that maps +x → −z and −z → +x alike.
const OPTIC_YAW = Math.PI / 4

// Fasteners and adjusters. Optical hardware really is copper-alloy here, and a
// bench of nothing but greys has no material contrast to read depth from — but
// this is deliberately the warm end of the phase arc rather than a brass yellow,
// so no hue enters the figure that the arc does not already contain.
const COPPER = '#A9705E'

// ── The phase arc ─────────────────────────────────────────────
const ARC = ['#B4C6D4', '#B296AB', '#CE8C79']

// Parsed once. This is sampled every frame, and re-parsing three hex strings
// per frame is pure garbage for the collector.
const ARC_C = ARC.map(h => new THREE.Color(h))
const scratch = new THREE.Color()

/** Sample the cyan → indigo → magenta arc at u ∈ [0,1]. */
function arcColor(u) {
  const x = Math.min(Math.max(u, 0), 1) * 2
  const i = Math.min(Math.floor(x), 1)
  return scratch.copy(ARC_C[i]).lerp(ARC_C[i + 1], x - i)
}

const lerp3 = (a, b, u) => [
  a[0] + (b[0] - a[0]) * u,
  a[1] + (b[1] - a[1]) * u,
  a[2] + (b[2] - a[2]) * u,
]

/**
 * Small deterministic PRNG (mulberry32).
 *
 * Seeded rather than Math.random because the textures are redrawn whenever the
 * theme flips, and a breadboard whose grain and speckle reshuffle on every
 * toggle would read as the surface changing rather than the lighting.
 */
function lcg(seed) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6D2B79F5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// ── Procedural texture ────────────────────────────────────────
// Drawn at runtime rather than shipped as image files. Three reasons, in order
// of weight: the figure is lazy-loaded and adding a megabyte of PNG to it would
// undo that; a drilled table needs a bump map that agrees with its colour map
// hole for hole, which is free when one loop draws both; and a breadboard is a
// regular grid of identical holes, which is exactly the kind of thing a canvas
// describes in twenty lines and a photograph describes in a megabyte.

/** Cheap value noise, used for the anodising speckle. Seeded, so it is stable. */
function speckle(ctx, w, h, count, alpha, light) {
  const rand = lcg(9871)
  ctx.globalAlpha = alpha
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = rand() > 0.5 ? light : '#000000'
    ctx.fillRect(rand() * w, rand() * h, 1.6, 1.6)
  }
  ctx.globalAlpha = 1
}

/**
 * The optical-table surface: anodised plate, brushed along its length, drilled
 * on a regular pitch. Returns a colour map plus a matching bump map — the bump
 * is what gives each hole a lip that catches the key light, and without it the
 * holes read as printed dots rather than as drilled holes.
 */
function makeBreadboard() {
  const PPU = 148                                  // pixels per bench unit
  const w = Math.round(BENCH_W * PPU)
  const h = Math.round(BENCH_D * PPU)

  const face = document.createElement('canvas')
  face.width = w
  face.height = h
  const g = face.getContext('2d')

  const bump = document.createElement('canvas')
  bump.width = w
  bump.height = h
  const b = bump.getContext('2d')

  // The dark plate is deliberately well above the floor it sits on. It used to
  // be within a few percent of the backdrop, which is what made the whole
  // apparatus vanish on Quantum Deep: the anodised kit is nearly black, so it
  // can only be read as a silhouette, and a silhouette needs something behind
  // it. The table is that something — it is the lit surface of the figure, not
  // another piece of the dark.
  const base = '#243348'
  const hole = '#080D16'
  const lip = '#6E88AD'
  const brush = '#33445E'
  const wear = '#7C93B4'

  g.fillStyle = base
  g.fillRect(0, 0, w, h)
  b.fillStyle = '#9A9A9A'
  b.fillRect(0, 0, w, h)

  // Brushed grain, along the long axis of the table.
  const rand = lcg(4242)
  g.globalAlpha = 0.16
  g.strokeStyle = brush
  g.lineWidth = 1
  for (let i = 0; i < 900; i++) {
    const y = rand() * h
    g.beginPath()
    g.moveTo(rand() * w * 0.4, y)
    g.lineTo(rand() * w * 0.6 + w * 0.4, y)
    g.stroke()
  }
  g.globalAlpha = 1

  // Wear: long shallow scratches and a few swirl marks, the way a table that
  // has had kit slid across it for years actually looks. These are what stop
  // the plate reading as a printed grid — the holes are perfectly regular, so
  // the *irregular* pass is the one that says the surface is real, and it is
  // also what catches the key light between the holes.
  g.lineCap = 'round'
  for (let i = 0; i < 130; i++) {
    const x = rand() * w
    const y = rand() * h
    const len = 20 + rand() * 190
    const ang = (rand() - 0.5) * 0.5
    g.globalAlpha = (0.1) * (0.3 + rand() * 0.7)
    g.strokeStyle = wear
    g.lineWidth = rand() * 1.3 + 0.4
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len)
    g.stroke()
  }
  for (let i = 0; i < 26; i++) {
    const x = rand() * w
    const y = rand() * h
    g.globalAlpha = (0.07) * (0.4 + rand() * 0.6)
    g.lineWidth = 0.9
    g.beginPath()
    g.arc(x, y, 8 + rand() * 30, rand() * 6, rand() * 3 + 2)
    g.stroke()
  }
  g.globalAlpha = 1
  speckle(g, w, h, 26000, 0.07, '#FFFFFF')

  // The holes. Pitch is in bench units so the grid stays square whatever the
  // slab's aspect ratio; the texture is drawn once at the slab's real
  // proportions rather than tiled, so no seam has to be hidden.
  const step = HOLE_PITCH * PPU
  const r = step * 0.21
  const cols = Math.floor(BENCH_W / HOLE_PITCH)
  const rows = Math.floor(BENCH_D / HOLE_PITCH)
  const ox = (w - (cols - 1) * step) / 2
  const oy = (h - (rows - 1) * step) / 2

  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      const x = ox + i * step
      const y = oy + j * step

      // Chamfer: a bright crescent on the light side, dark bore in the middle.
      // The chamfer is drawn as a gradient rather than a flat disc: a real
      // countersink is brightest on the side the key light comes from and falls
      // away opposite, and it is that asymmetry the eye reads as *depth*. A
      // uniform ring only ever reads as a printed halo.
      const cham = g.createLinearGradient(x - r * 1.5, y - r * 1.5, x + r * 1.5, y + r * 1.5)
      cham.addColorStop(0, lip)
      cham.addColorStop(1, hole)
      g.beginPath()
      g.arc(x, y, r * 1.5, 0, Math.PI * 2)
      g.fillStyle = cham
      g.globalAlpha = 0.7
      g.fill()
      g.globalAlpha = 1

      g.beginPath()
      g.arc(x, y, r, 0, Math.PI * 2)
      g.fillStyle = hole
      g.fill()

      // Bump: bore sunk, chamfer raised.
      b.beginPath()
      b.arc(x, y, r * 1.5, 0, Math.PI * 2)
      b.fillStyle = '#D8D8D8'
      b.fill()
      b.beginPath()
      b.arc(x, y, r, 0, Math.PI * 2)
      b.fillStyle = '#101010'
      b.fill()
    }
  }

  const map = new THREE.CanvasTexture(face)
  const bumpMap = new THREE.CanvasTexture(bump)
  for (const t of [map, bumpMap]) {
    t.anisotropy = 8
    t.colorSpace = THREE.NoColorSpace
  }
  map.colorSpace = THREE.SRGBColorSpace
  return { map, bumpMap }
}

/** Fine vertical grain for turned aluminium — posts, barrels, detector cans. */
function makeBrushedMetal() {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 256
  const g = c.getContext('2d')
  g.fillStyle = '#8C8C8C'
  g.fillRect(0, 0, 256, 256)
  const rand = lcg(31337)
  for (let i = 0; i < 2600; i++) {
    const x = rand() * 256
    const v = Math.round(120 + rand() * 90)
    g.strokeStyle = `rgb(${v},${v},${v})`
    g.lineWidth = rand() * 1.6 + 0.3
    g.beginPath()
    g.moveTo(x, rand() * 60)
    g.lineTo(x, 256 - rand() * 60)
    g.stroke()
  }
  const t = new THREE.CanvasTexture(c)
  t.wrapS = THREE.RepeatWrapping
  t.wrapT = THREE.RepeatWrapping
  t.repeat.set(3, 1)
  t.colorSpace = THREE.NoColorSpace
  return t
}

/**
 * Anodised aluminium — the finish on every housing, frame and can.
 *
 * Bare `metalness: 0.85` with a flat colour is what made the kit read as
 * plastic: a real anodised part is *cast and etched*, so its highlight is
 * broken up by mottling at a scale the eye can see, and it never returns a
 * clean specular. This is a greyscale map with a mean near white, so the
 * `color` on the material still decides the pigment — the map only modulates
 * it, so one texture serves every anodised part on the bench.
 *
 * Returned as colour + bump from the same drawing: the blotches that darken
 * the pigment are the same ones that should catch the key light, and drawing
 * them twice would let the two drift apart.
 */
function makeAnodized() {
  const S = 256
  const c = document.createElement('canvas')
  c.width = S
  c.height = S
  const g = c.getContext('2d')
  const bc = document.createElement('canvas')
  bc.width = S
  bc.height = S
  const b = bc.getContext('2d')

  g.fillStyle = '#E4E4E4'
  g.fillRect(0, 0, S, S)
  b.fillStyle = '#8C8C8C'
  b.fillRect(0, 0, S, S)

  // Cast mottle: soft overlapping blotches, larger than the speckle so the two
  // read as different scales of the same surface rather than as one noise.
  const rand = lcg(20240)
  for (let i = 0; i < 190; i++) {
    const x = rand() * S
    const y = rand() * S
    const r = 5 + rand() * 26
    const up = rand() > 0.5
    const v = up ? 255 : 150
    for (const [ctx, a] of [[g, 0.2], [b, 0.35]]) {
      const grad = ctx.createRadialGradient(x, y, 0, x, y, r)
      grad.addColorStop(0, `rgba(${v},${v},${v},${a})`)
      grad.addColorStop(1, `rgba(${v},${v},${v},0)`)
      ctx.fillStyle = grad
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  speckle(g, S, S, 7000, 0.07, '#FFFFFF')
  speckle(b, S, S, 7000, 0.16, '#FFFFFF')

  const map = new THREE.CanvasTexture(c)
  const bumpMap = new THREE.CanvasTexture(bc)
  for (const t of [map, bumpMap]) {
    t.wrapS = THREE.RepeatWrapping
    t.wrapT = THREE.RepeatWrapping
    t.anisotropy = 4
    t.colorSpace = THREE.NoColorSpace
  }
  map.colorSpace = THREE.SRGBColorSpace
  return { map, bumpMap }
}

/**
 * Diamond knurling, as a bump map for the collars and clamp rings.
 *
 * Every grippable part on an optical bench is knurled, and it is the cheapest
 * possible tell that a cylinder is a *part* and not a primitive — the crosshatch
 * catches the key light in a way no smooth surface does.
 */
function makeKnurl() {
  const S = 128
  const c = document.createElement('canvas')
  c.width = S
  c.height = S
  const g = c.getContext('2d')
  g.fillStyle = '#4A4A4A'
  g.fillRect(0, 0, S, S)
  g.lineWidth = 3
  for (const dir of [1, -1]) {
    g.strokeStyle = dir > 0 ? '#E8E8E8' : '#C4C4C4'
    for (let i = -S; i < S * 2; i += 10) {
      g.beginPath()
      g.moveTo(i, 0)
      g.lineTo(i + dir * S, S)
      g.stroke()
    }
  }
  const t = new THREE.CanvasTexture(c)
  t.wrapS = THREE.RepeatWrapping
  t.wrapT = THREE.RepeatWrapping
  t.colorSpace = THREE.NoColorSpace
  return t
}

/**
 * The half-silvered coating on the beamsplitters.
 *
 * A real dielectric stack is *dichroic*: it reflects a different band than it
 * transmits, so the film shows a colour sweep across the plate that no flat
 * tint reproduces. The sweep runs cyan → indigo → magenta, which is the same
 * arc phase is drawn on elsewhere — here it is not encoding anything, it is
 * the coating's own interference, and the arc is what keeps that from
 * introducing a hue the figure does not otherwise use.
 */
function makeCoating() {
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 128
  const g = c.getContext('2d')
  const grad = g.createLinearGradient(0, 0, 128, 128)
  grad.addColorStop(0, '#CFEAF6')
  grad.addColorStop(0.42, '#9FD8E8')
  grad.addColorStop(0.72, '#8E8FD6')
  grad.addColorStop(1, '#C48FB4')
  g.fillStyle = grad
  g.fillRect(0, 0, 128, 128)
  // Faint fringes, as on any evaporated stack that is not perfectly uniform.
  g.globalAlpha = 0.12
  g.strokeStyle = '#FFFFFF'
  g.lineWidth = 2
  for (let i = -128; i < 256; i += 17) {
    g.beginPath()
    g.moveTo(i, 0)
    g.lineTo(i + 128, 128)
    g.stroke()
  }
  g.globalAlpha = 1
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

/**
 * Every non-bench map, built once and disposed together.
 *
 * Nothing here is rebuilt after the first frame: the apparatus is lit and
 * pigmented one way whatever the page is doing, so a theme switch costs
 * nothing at all.
 */
function makeMaterialTextures() {
  const anod = makeAnodized()
  return {
    grain: makeBrushedMetal(),
    anod: anod.map,
    anodBump: anod.bumpMap,
    knurl: makeKnurl(),
    coat: makeCoating(),
  }
}

/** Anodised-housing material, in one place so all the kit matches. */
function housing(tex, color, extra = {}) {
  return {
    color,
    map: tex.anod,
    bumpMap: tex.anodBump,
    bumpScale: 0.012,
    roughnessMap: tex.anod,
    roughness: 0.52,
    metalness: 0.82,
    envMapIntensity: 1.35,
    ...extra,
  }
}

/**
 * A tiny equirectangular room, prefiltered into an environment map.
 *
 * This is what makes the metal look like metal. A polished surface is only
 * polished because of what it reflects, and a scene lit by two point lights has
 * nothing in it to reflect — which is why the mirrors previously had to be
 * faked with an emissive face. With a room to reflect they can be built
 * honestly: metalness 1, roughness near zero.
 */
function makeEnvironment(gl) {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 256
  const g = c.getContext('2d')

  // Brighter than the bench it sits over. At metalness 1 the optics render
  // nothing but this room, so a room as dark as the table makes every mirror
  // disappear into it.
  const sky = g.createLinearGradient(0, 0, 0, 256)
  sky.addColorStop(0, '#55719B')
  sky.addColorStop(0.45, '#243146')
  sky.addColorStop(0.52, '#0B1220')
  sky.addColorStop(1, '#05080F')
  g.fillStyle = sky
  g.fillRect(0, 0, 512, 256)

  // Two overhead softboxes. Their reflections are the highlights that travel
  // across the mirrors as the assembly sways, which is most of what sells the
  // surface as polished.
  for (const [cx, cw] of [[150, 90], [370, 70]]) {
    const lamp = g.createRadialGradient(cx, 46, 4, cx, 46, cw)
    lamp.addColorStop(0, 'rgba(226,232,240,0.95)')
    lamp.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = lamp
    g.fillRect(cx - cw, 0, cw * 2, 120)
  }

  const tex = new THREE.CanvasTexture(c)
  tex.mapping = THREE.EquirectangularReflectionMapping
  tex.colorSpace = THREE.SRGBColorSpace

  const pmrem = new THREE.PMREMGenerator(gl)
  const target = pmrem.fromEquirectangular(tex)
  pmrem.dispose()
  tex.dispose()
  return target
}

/**
 * Install the environment map on the scene, and take it down on unmount.
 *
 * The scene is reached through this component's own anchor rather than through
 * `useThree().scene`: `react-hooks/immutability` treats anything a hook returns
 * as read-only, and `scene.environment` is a write. The anchor is a direct
 * child of the Canvas, so its parent *is* the scene.
 */
function SceneEnvironment() {
  const anchor = useRef()
  const { gl } = useThree()
  useEffect(() => {
    const scene = anchor.current?.parent
    if (!scene) return undefined
    const target = makeEnvironment(gl)
    scene.environment = target.texture
    return () => {
      scene.environment = null
      target.dispose()
    }
  }, [gl])
  return <object3D ref={anchor} />
}

/** Position, orientation and length for a cylinder spanning a → b. */
function segment(a, b) {
  const A = new THREE.Vector3(...a)
  const B = new THREE.Vector3(...b)
  const dir = new THREE.Vector3().subVectors(B, A)
  const len = dir.length()
  const quat = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    dir.clone().normalize(),
  )
  return {
    position: new THREE.Vector3().addVectors(A, B).multiplyScalar(0.5).toArray(),
    quaternion: quat.toArray(),
    len,
  }
}

// ── A beam segment ────────────────────────────────────────────
// Two coaxial cylinders: a tight bright core and a wider soft sheath, so the
// beam reads as light rather than as a drawn line.
function Beam({ from, to, color, dim = 1, coreRef, glowRef }) {
  const s = useMemo(() => segment(from, to), [from, to])
  return (
    <group position={s.position} quaternion={s.quaternion}>
      <mesh ref={coreRef}>
        <cylinderGeometry args={[0.022, 0.022, s.len, 8, 1, true]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.9 * dim}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <mesh ref={glowRef}>
        <cylinderGeometry args={[0.075, 0.075, s.len, 10, 1, true]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.16 * dim}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          side={THREE.DoubleSide}
          toneMapped={false}
        />
      </mesh>
    </group>
  )
}

// ── Optic mounts ──────────────────────────────────────────────
/**
 * Post, collar and base — the same kit under every element on the bench.
 *
 * `bottom` is the underside of whatever is being held, in the holder's own
 * local frame, and the post is cut to exactly span from there down to the
 * breadboard. Passing it per element is the whole point: a barrel, a plate and
 * a detector can all sit at beam height while having very different undersides,
 * and a fixed-length post would leave two of the three floating.
 */
function Mount({ bottom, tex }) {
  const base = MOUNT_FLOOR
  const plateH = 0.04
  const postTop = bottom + 0.02
  const postBottom = base + plateH
  const postH = Math.max(postTop - postBottom, 0.02)
  // Two pigments, not one: the post is turned stainless and stays bright, the
  // base is anodised and sits darker. A stack rendered in a single grey is the
  // main reason a mount reads as one extruded shape instead of assembled parts.
  const post = '#8794A6'
  const anod = '#586679'

  return (
    <group>
      {/* Base plate, resting on the breadboard rather than in it. */}
      <mesh position={[0, base + plateH / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.17, 0.18, plateH, 24]} />
        <meshStandardMaterial {...housing(tex, anod, { roughness: 0.58 })} />
      </mesh>
      {/* The bolt that holds it down — the detail that says the kit is fixed
          to the table and not resting on it. Copper-alloy, like the adjusters:
          the fasteners are the one warm note on an otherwise cold bench, and
          they are what stops the kit reading as a single milled block. */}
      <mesh position={[0, base + plateH + 0.012, 0]} castShadow>
        <cylinderGeometry args={[0.045, 0.045, 0.025, 6]} />
        <meshStandardMaterial color={COPPER} roughness={0.34} metalness={1} envMapIntensity={1.5} />
      </mesh>
      {/* Turned post: brushed along its length, so the grain runs vertically. */}
      <mesh position={[0, postBottom + postH / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.048, 0.052, postH, 16]} />
        <meshStandardMaterial
          color={post}
          roughness={0.28}
          metalness={0.98}
          roughnessMap={tex.grain}
          envMapIntensity={1.6}
        />
      </mesh>
      {/* Clamp collar at the top of the post — knurled, because it is the part
          a hand would actually turn. */}
      <mesh position={[0, postTop - 0.03, 0]} castShadow>
        <cylinderGeometry args={[0.075, 0.075, 0.055, 24]} />
        <meshStandardMaterial
          color={anod}
          bumpMap={tex.knurl}
          bumpScale={0.02}
          roughness={0.5}
          metalness={0.88}
        />
      </mesh>
      {/* Locking screw through the collar. */}
      <mesh position={[0.08, postTop - 0.03, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.02, 0.02, 0.05, 8]} />
        <meshStandardMaterial color={COPPER} roughness={0.32} metalness={1} envMapIntensity={1.5} />
      </mesh>
    </group>
  )
}

/**
 * A tip/tilt adjuster: knurled thumbscrew on a threaded barrel.
 *
 * Every mirror and splitter on a real bench is held on three of these, and
 * their absence is most of why the frames looked like floating rectangles.
 * Placed on the back corners of a frame, in the frame's own local space.
 */
function Adjuster({ at }) {
  return (
    <group position={at} rotation={[0, 0, 0]}>
      <mesh position={[0, 0, -0.07]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.022, 0.022, 0.14, 10]} />
        <meshStandardMaterial color={COPPER} roughness={0.35} metalness={1} envMapIntensity={1.4} />
      </mesh>
      <mesh position={[0, 0, -0.15]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.055, 0.055, 0.05, 16]} />
        <meshStandardMaterial color={COPPER} roughness={0.3} metalness={1} envMapIntensity={1.6} />
      </mesh>
    </group>
  )
}

/**
 * A 50/50 beamsplitter: a real slab of glass in an anodised frame, with a
 * half-silvered coating on the diagonal face.
 *
 * `transmission` on a physical material is what makes this glass rather than a
 * blue rectangle — the plate refracts what is behind it and picks up the room
 * in its specular, so the two beams leaving it look like they came through
 * something rather than past it.
 */
function BeamSplitter({ at, tex }) {
  const frame = '#4B5970'
  return (
    <group position={at} rotation={[0, OPTIC_YAW, 0]}>
      <mesh castShadow>
        <boxGeometry args={[0.78, 0.56, 0.05]} />
        <meshPhysicalMaterial
          color="#CFE9F5"
          roughness={0.03}
          metalness={0}
          transmission={0.94}
          thickness={0.28}
          ior={1.52}
          // Dispersion: a real plate splits the specular into colour at its
          // edges, and it is the one optical property that says "glass" from
          // across a room.
          iridescence={0.4}
          iridescenceIOR={1.9}
          iridescenceThicknessRange={[120, 420]}
          clearcoat={1}
          clearcoatRoughness={0.02}
          transparent
          opacity={0.92}
          envMapIntensity={1.4}
        />
      </mesh>
      {/* The half-silvered coating: a partly reflective film on one face. It is
          what distinguishes this plate from the mirrors, so it gets its own
          surface rather than being implied by the glass tint — and it carries
          the dichroic map, so the film shows the colour sweep of a real
          evaporated stack rather than a flat blue wash. */}
      <mesh position={[0, 0, 0.026]}>
        <planeGeometry args={[0.78, 0.56]} />
        <meshStandardMaterial
          map={tex.coat}
          color="#FFFFFF"
          roughness={0.05}
          metalness={1}
          transparent
          opacity={0.45}
          side={THREE.DoubleSide}
          envMapIntensity={1.7}
          toneMapped={false}
        />
      </mesh>
      {/* Anodised retaining frame — four bars around the glass, not a plate
          behind it, or the frame would hide the very thing it is holding. */}
      {[
        { p: [0, 0.305, 0], s: [0.88, 0.05, 0.08] },
        { p: [0, -0.305, 0], s: [0.88, 0.05, 0.08] },
        { p: [-0.415, 0, 0], s: [0.05, 0.66, 0.08] },
        { p: [0.415, 0, 0], s: [0.05, 0.66, 0.08] },
      ].map(bar => (
        <mesh key={bar.p.join()} position={bar.p} castShadow receiveShadow>
          <boxGeometry args={bar.s} />
          <meshStandardMaterial {...housing(tex, frame)} />
        </mesh>
      ))}
      {/* Two adjusters on the back face — a splitter is aligned the same way a
          mirror is. */}
      <Adjuster at={[-0.3, 0.2, -0.04]} />
      <Adjuster at={[0.3, -0.2, -0.04]} />
      <Mount bottom={-0.33} tex={tex} />
    </group>
  )
}

/**
 * A fully reflecting mirror, built honestly now that there is a room to
 * reflect: aluminium at metalness 1 and near-zero roughness, in the same
 * anodised frame as the splitters.
 */
function Mirror({ at, tex }) {
  const frame = '#4B5970'
  return (
    <group position={at} rotation={[0, OPTIC_YAW, 0]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[0.88, 0.66, 0.05]} />
        <meshStandardMaterial {...housing(tex, frame)} />
      </mesh>
      {/* The silvered surface, on both faces so the mirror keeps its finish
          through the whole of the assembly's sway. Near-zero roughness and a
          hard push on the environment: what is being rendered is the room, and
          the brighter the room reads in the surface the more it looks like a
          mirror rather than a light-grey plate. */}
      {[0.027, -0.027].map(z => (
        <mesh key={z} position={[0, 0, z]} rotation={[0, z > 0 ? 0 : Math.PI, 0]}>
          <planeGeometry args={[0.78, 0.56]} />
          <meshStandardMaterial
            color="#F1F6FB"
            roughness={0.02}
            metalness={1}
            envMapIntensity={3.2}
          />
        </mesh>
      ))}
      {/* Three-point kinematic adjustment: two thumbscrews and a fixed pivot,
          which is how a mirror this size is actually held. */}
      <Adjuster at={[-0.34, 0.24, -0.04]} />
      <Adjuster at={[0.34, 0.24, -0.04]} />
      <Adjuster at={[0, -0.26, -0.04]} />
      <Mount bottom={-0.35} tex={tex} />
    </group>
  )
}

/**
 * The phase shifter — a slab of glass in arm A that retards it by φ.
 * Its glow tracks φ, and it is the only element on the bench whose colour moves
 * along the phase arc, because it is the thing that sets the phase.
 */
function PhaseShifter({ at, tex, slabRef, ringRefs }) {
  return (
    <group position={at}>
      {/* Beam runs along z here, so the slab faces z: no yaw. Real glass, so
          the arm behind it is visibly refracted — the element is doing
          something to the light rather than sitting beside it. */}
      <mesh castShadow>
        <boxGeometry args={[0.44, 0.44, 0.24]} />
        <meshPhysicalMaterial
          color="#DCE7F5"
          roughness={0.04}
          metalness={0}
          transmission={0.92}
          thickness={0.5}
          ior={1.62}
          // Electro-optic crystal, not window glass: the anti-reflection stack
          // on its faces is what gives it the faint sheen at grazing angles.
          iridescence={0.55}
          iridescenceIOR={2.1}
          iridescenceThicknessRange={[160, 520]}
          clearcoat={1}
          clearcoatRoughness={0.03}
          transparent
          opacity={0.9}
          envMapIntensity={1.3}
        />
      </mesh>
      {/* The φ glow, inside the glass. */}
      <mesh ref={slabRef}>
        <boxGeometry args={[0.4, 0.4, 0.2]} />
        <meshBasicMaterial
          color={ARC[1]}
          transparent
          opacity={0.4}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      {/* Anodised holder around the glass. Clear glass is nearly invisible on
          its own — it needs an opaque edge for the eye to find, or the arm
          appears to pass through empty air between the two coils. */}
      {[
        { p: [0, 0.245, 0], s: [0.52, 0.06, 0.3] },
        { p: [0, -0.245, 0], s: [0.52, 0.06, 0.3] },
        { p: [-0.245, 0, 0], s: [0.06, 0.55, 0.3] },
        { p: [0.245, 0, 0], s: [0.06, 0.55, 0.3] },
      ].map(bar => (
        <mesh key={bar.p.join()} position={bar.p} castShadow receiveShadow>
          <boxGeometry args={bar.s} />
          <meshStandardMaterial {...housing(tex, '#4B5970')} />
        </mesh>
      ))}

      {/* Two drive coils around the slab: the shorthand for an element under
          active control rather than a passive plate. Wound copper, because that
          is what a drive coil is, and the warm turn against the cold housing is
          what stops the assembly reading as one moulded piece. */}
      {[-0.11, 0.11].map((z, i) => (
        <group key={z} position={[0, 0, z]} rotation={[Math.PI / 2, 0, 0]}>
          <mesh castShadow>
            <torusGeometry args={[0.3, 0.035, 10, 28]} />
            <meshStandardMaterial
              color={COPPER}
              roughness={0.36}
              metalness={1}
              bumpMap={tex.knurl}
              bumpScale={0.012}
              envMapIntensity={1.4}
            />
          </mesh>
          <mesh ref={el => { ringRefs.current[i] = el }}>
            <torusGeometry args={[0.3, 0.014, 8, 32]} />
            <meshBasicMaterial
              color={ARC[1]}
              transparent
              opacity={0.9}
              blending={THREE.AdditiveBlending}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}
      <Mount bottom={-0.34} tex={tex} />
    </group>
  )
}

/**
 * A single-photon detector. `axis` is the direction the incoming beam travels,
 * so the sensitive face is turned to meet it. The face and halo brighten with
 * the detection probability, which is the number the whole figure is about.
 */
function Detector({ at, axis, tex, faceRef, haloRef }) {
  // A cylinder's own axis is +y and the sensitive face is modelled at its −y
  // end, so the rotation has to carry local −y onto the direction the beam
  // *came from*. For a beam running +x that is −z about z; for a beam running
  // −z it is −π/2 about x. Getting the sign wrong here points every detector
  // out the back of the apparatus, which still renders and is still wrong.
  const alongX = axis === 'x'
  return (
    <group position={at}>
      <group rotation={alongX ? [0, 0, -Math.PI / 2] : [-Math.PI / 2, 0, 0]}>
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[0.28, 0.32, 0.62, 24]} />
          <meshStandardMaterial {...housing(tex, '#41516D', { roughness: 0.58 })} />
        </mesh>
        {/* Knurled collar at the mouth, and a shoulder at the back — a can with
            two turned features on it reads as an instrument, a bare cylinder
            reads as a primitive. The knurl is a real bump map now, so the
            crosshatch moves under the key light as the assembly sways. */}
        <mesh position={[0, -0.3, 0]} castShadow>
          <cylinderGeometry args={[0.34, 0.34, 0.08, 32]} />
          <meshStandardMaterial
            color="#55637A"
            bumpMap={tex.knurl}
            bumpScale={0.022}
            roughness={0.46}
            metalness={0.92}
            envMapIntensity={1.3}
          />
        </mesh>
        <mesh position={[0, 0.33, 0]} castShadow>
          <cylinderGeometry args={[0.2, 0.24, 0.1, 20]} />
          <meshStandardMaterial {...housing(tex, '#25324A', { roughness: 0.66, metalness: 0.6 })} />
        </mesh>
        {/* Signal lead off the back of the can. A detector with nothing plugged
            into it is a prop; the cable is what says it is wired to something. */}
        <mesh position={[0, 0.42, 0]} castShadow>
          <cylinderGeometry args={[0.05, 0.05, 0.1, 12]} />
          <meshStandardMaterial color={COPPER} roughness={0.34} metalness={1} envMapIntensity={1.5} />
        </mesh>
        <mesh position={[0, -0.335, 0]} rotation={[Math.PI / 2, 0, 0]} ref={faceRef}>
          <circleGeometry args={[0.27, 28]} />
          <meshBasicMaterial
            color="#B4C6D4"
            transparent
            opacity={0.2}
            side={THREE.DoubleSide}
            toneMapped={false}
          />
        </mesh>
        <mesh position={[0, -0.37, 0]} ref={haloRef}>
          <sphereGeometry args={[0.42, 18, 18]} />
          <meshBasicMaterial
            color="#B4C6D4"
            transparent
            opacity={0.22}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      </group>
      {/* Outside the rotation, so the post still stands on the bench. */}
      <Mount bottom={-0.32} tex={tex} />
    </group>
  )
}

/** The laser head. A barrel on the bench with a lit aperture facing BS₁. */
function Laser({ tex }) {
  // Offset by half the barrel plus the nose, so the aperture lands exactly on
  // SRC — the point the beam is drawn from. A near miss here shows up as a
  // sliver of daylight between the head and its own beam.
  return (
    <group position={[SRC[0] - 0.555, SRC[1], SRC[2]]}>
      {/* −π/2 about z carries local +y onto world +x, so the barrel lies along
          the bench with its aperture pointing at BS₁. */}
      <group rotation={[0, 0, -Math.PI / 2]}>
        {/* The barrel is the largest single surface in the frame, so it is the
            one that most needs a coat: `clearcoat` puts a second, sharper
            highlight over the brushed body, which is exactly what a lacquered
            head looks like and what a bare standard material cannot do. */}
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[0.22, 0.22, 0.96, 32]} />
          <meshPhysicalMaterial
            color="#3B4C66"
            map={tex.anod}
            roughnessMap={tex.grain}
            roughness={0.34}
            metalness={0.92}
            clearcoat={0.6}
            clearcoatRoughness={0.18}
            envMapIntensity={1.3}
          />
        </mesh>
        {/* Cooling fins — more of them, and thinner, because a heat sink with
            three fat rings reads as decoration and one with six thin ones reads
            as a heat sink. */}
        {[-0.36, -0.24, -0.12, 0, 0.12].map(y => (
          <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <torusGeometry args={[0.252, 0.022, 10, 32]} />
            <meshStandardMaterial {...housing(tex, '#334053', { roughness: 0.6 })} />
          </mesh>
        ))}
        {/* Output nose and aperture. The focus ring is knurled: it is the one
            part of the head that gets turned by hand. */}
        <mesh position={[0, 0.46, 0]} castShadow>
          <cylinderGeometry args={[0.2, 0.2, 0.07, 32]} />
          <meshStandardMaterial
            color="#55637A"
            bumpMap={tex.knurl}
            bumpScale={0.02}
            roughness={0.44}
            metalness={0.92}
          />
        </mesh>
        <mesh position={[0, 0.53, 0]} castShadow>
          <cylinderGeometry args={[0.13, 0.19, 0.13, 24]} />
          <meshStandardMaterial {...housing(tex, '#4C5A72', { roughness: 0.44 })} />
        </mesh>
        <mesh position={[0, 0.596, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.1, 20]} />
          <meshBasicMaterial color="#CFDAE3" toneMapped={false} side={THREE.DoubleSide} />
        </mesh>
        {/* Back panel with a power indicator. */}
        <mesh position={[0, -0.49, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.22, 20]} />
          <meshStandardMaterial {...housing(tex, '#25324A', { roughness: 0.72, metalness: 0.4 })} />
        </mesh>
        {/* Supply lead out of the back panel. */}
        <mesh position={[0, -0.56, -0.09]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.032, 0.032, 0.14, 10]} />
          <meshStandardMaterial color={COPPER} roughness={0.36} metalness={1} envMapIntensity={1.4} />
        </mesh>
        <mesh position={[0, -0.5, 0.1]} rotation={[Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.026, 12]} />
          <meshBasicMaterial color="#CE8C79" toneMapped={false} />
        </mesh>
      </group>
      <Mount bottom={-0.24} tex={tex} />
    </group>
  )
}

// ── The optical bench itself ──────────────────────────────────
function Bench({ board, tex }) {
  // Sized to the apparatus rather than to the frame. An oversized slab reads as
  // a floor, and a floor pulls the eye away from the loop drawn on it.
  //
  // The drilled surface is a texture on the top face rather than a gridHelper
  // hovering above it: a helper is a wireframe with no thickness, so it could
  // never take the key light or receive a shadow, and shadows falling across
  // the holes are most of what makes the mounts look like they are standing on
  // something.
  return (
    <group position={BENCH_AT}>
      <mesh position={[0, BENCH_CY, 0]} receiveShadow castShadow>
        <boxGeometry args={[BENCH_W, BENCH_T, BENCH_D]} />
        {/* Six materials, one per face: the top is drilled, the four sides
            carry the anodised map so the slab's edge is a machined extrusion
            rather than a flat block of colour, and the underside is left plain
            because nothing ever sees it. */}
        {[0, 1, 2, 3, 4, 5].map(i => {
          const top = i === 2
          const side = i !== 2 && i !== 3
          return (
            <meshStandardMaterial
              key={i}
              attach={`material-${i}`}
              color={top ? "#FFFFFF" : "#18243A"}
              map={top ? board.map : (side ? tex.anod : null)}
              bumpMap={top ? board.bumpMap : (side ? tex.anodBump : null)}
              bumpScale={top ? 0.4 : (side ? 0.008 : 0)}
              roughnessMap={side ? tex.anod : null}
              roughness={top ? 0.62 : 0.7}
              metalness={top ? 0.55 : 0.45}
              envMapIntensity={top ? 0.9 : 1.1}
            />
          )
        })}
      </mesh>
    </group>
  )
}

/** One photon wavepacket: a bright core inside a soft halo. */
function Photon({ groupRef, coreRef, haloRef, color }) {
  return (
    <group ref={groupRef} visible={false}>
      <mesh ref={coreRef}>
        <sphereGeometry args={[0.1, 16, 16]} />
        <meshBasicMaterial color={color} transparent opacity={1} toneMapped={false} />
      </mesh>
      <mesh ref={haloRef}>
        <sphereGeometry args={[0.26, 18, 18]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.3}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
    </group>
  )
}

/**
 * Point a photon group somewhere with a given amplitude, or hide it.
 * Takes the three.js objects themselves, not refs — the slots are filled by
 * callback refs into plain arrays.
 */
function place(g, core, halo, pos, alpha) {
  if (!g) return
  if (alpha <= 0.02) {
    g.visible = false
    return
  }
  g.visible = true
  g.position.set(pos[0], pos[1], pos[2])
  // Amplitude shows as both brightness and size — a half-amplitude branch has
  // to look like half a possibility, not like a dimmer photon.
  g.scale.setScalar(0.62 + 0.38 * alpha)
  if (core) core.material.opacity = 0.35 + 0.65 * alpha
  if (halo) halo.material.opacity = (0.3 + 0.7 * alpha) * 0.32
}

// ── Screen-space labels ───────────────────────────────────────
// The apparatus is only legible if its parts are named, and three.js has no
// text without loading a font atlas. These are ordinary DOM nodes, projected
// through the camera each frame — cheap at eight points, and they inherit the
// page's mono face and theme colours for free.
// Offsets chosen so no two labels collide at the fixed camera angle, and so
// none sits on top of the component it names.
const LABEL_POINTS = {
  // In front of the head, not above it. Above, it either hangs off the left of
  // the frame or lands on top of the phase-shifter label, which sits at the
  // same screen x once the arm is foreshortened.
  laser: [SRC[0] + 0.05, BEAM_Y - 0.15, SRC[2] + 0.85],
  bs1: [BS1[0] + 0.5, BEAM_Y - 0.1, BS1[2] + 0.75],
  ps: [PS[0] - 1.25, BEAM_Y + 0.4, PS[2]],
  m1: [M1[0] - 0.2, BEAM_Y + 0.8, M1[2] + 0.1],
  m2: [M2[0] + 0.6, BEAM_Y + 0.35, M2[2] + 0.15],
  bs2: [BS2[0] + 0.6, BEAM_Y - 0.35, BS2[2] + 0.6],
  d0: [D0[0] - 0.1, BEAM_Y + 0.9, D0[2]],
  d1: [D1[0] - 0.1, BEAM_Y + 0.75, D1[2] + 0.05],
}

/** The three labels that carry a live reading under the name. */
const LIVE_LABELS = ['ps', 'd0', 'd1']

/**
 * Find the label nodes by querying the wrapper, rather than by passing a ref
 * registry down from the wrapper component.
 *
 * Not a stylistic choice. `react-hooks/immutability` refuses any write through
 * a value the component did not create itself — prop, context, either — and it
 * cannot tell "mutating the caller's state" apart from "driving the caller's
 * DOM". A node obtained from `querySelector` is locally owned, so the rule is
 * satisfied and the plumbing disappears at the same time.
 */
function findLabels(canvas) {
  // `closest`, not `parentElement`: R3F nests the canvas two divs deep inside
  // whatever container it was given, so the labels are not its siblings.
  const root = canvas?.closest('.hero-photonic-wrapper')
  if (!root) return null
  const out = {}
  for (const id of Object.keys(LABEL_POINTS)) {
    const el = root.querySelector(`[data-ph="${id}"]`)
    // All-or-nothing. The first render loop can fire before React has committed
    // the sibling label div, and caching a set of nulls at that moment is how
    // every label ends up stacked, untransformed, in the corner.
    if (!el) return null
    out[id] = el
    if (LIVE_LABELS.includes(id)) {
      out[`${id}-val`] = root.querySelector(`[data-ph-val="${id}"]`)
    }
  }
  return out
}

// ── The experiment ────────────────────────────────────────────
function Experiment({ reduced }) {
  const { camera, gl, size } = useThree()
  const labels = useRef(null)
  const proj = useMemo(() => new THREE.Vector3(), [])

  // Drawn once and disposed on unmount. They are the one genuinely expensive
  // thing in this component, so they must not be rebuilt on every render.
  const board = useMemo(() => makeBreadboard(), [])
  // The hardware maps are greyscale modulation plus one coating tint, so they
  // are theme-independent: only the breadboard has to be redrawn on a flip.
  const tex = useMemo(() => makeMaterialTextures(), [])
  useEffect(() => () => {
    board.map.dispose()
    board.bumpMap.dispose()
  }, [board])
  useEffect(() => () => { for (const t of Object.values(tex)) t.dispose() }, [tex])

  // Beams downstream of the phase shifter are re-tinted every frame, so they
  // need material handles.
  const armATint = useRef([])
  const psSlab = useRef()
  const psRings = useRef([])
  const faces = useRef([])
  const halos = useRef([])

  // Five wavepacket slots: one in, two on the arms, two on the output ports.
  const pg = useRef([])
  const pc = useRef([])
  const ph = useRef([])

  const cyan = ARC[0]

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()

    // φ holds still for the length of one photon's flight and steps between
    // cycles, so every run of the experiment is a well-defined setting rather
    // than a smear. Under reduced motion it parks at π/2 — the balanced case.
    const cycleIndex = Math.floor(t / CYCLE)
    const phi = reduced ? Math.PI / 2 : (cycleIndex * PHI_STEP) % (Math.PI * 2)
    const p0 = Math.cos(phi / 2) ** 2
    const p1 = 1 - p0

    // Phase as a position on the cyan → magenta arc. φ and 2π−φ are the same
    // physical setting, so the arc folds back rather than jumping at the wrap.
    const u = 1 - Math.abs(1 - phi / Math.PI)
    const tint = arcColor(u)
    armATint.current.forEach(m => m?.material.color.copy(tint))

    if (psSlab.current) {
      psSlab.current.material.color.copy(tint)
      const pulse = reduced ? 1 : 0.85 + Math.sin(t * 2.4) * 0.15
      psSlab.current.material.opacity = 0.42 * pulse
    }
    psRings.current.forEach((m, i) => {
      if (!m) return
      m.material.color.copy(tint)
      if (!reduced) m.rotation.z = t * (i ? -0.9 : 0.9)
    })

    // Detector response.
    faces.current.forEach((m, i) => {
      if (!m) return
      const p = i === 0 ? p0 : p1
      m.material.opacity = 0.12 + 0.85 * p
    })
    halos.current.forEach((m, i) => {
      if (!m) return
      const p = i === 0 ? p0 : p1
      m.material.opacity = 0.06 + 0.3 * p
      m.scale.setScalar(0.7 + 0.6 * p)
    })

    // ── The photon ──
    // Distance travelled since this cycle began. Under reduced motion it is
    // pinned mid-arm, where the superposition is the thing on show.
    const d = reduced
      ? L_IN + L_ARM * 0.45
      : Math.min((t % CYCLE) * SPEED, L_TOTAL)

    const [gIn, gA, gB, gO0, gO1] = pg.current
    const [cIn, cA, cB, cO0, cO1] = pc.current
    const [hIn, hA, hB, hO0, hO1] = ph.current

    if (d < L_IN) {
      // One photon, one path, full amplitude.
      place(gIn, cIn, hIn, lerp3(SRC, BS1, d / L_IN), 1)
      place(gA, cA, hA, BS1, 0)
      place(gB, cB, hB, BS1, 0)
      place(gO0, cO0, hO0, BS2, 0)
      place(gO1, cO1, hO1, BS2, 0)
    } else if (d < L_IN + L_ARM) {
      // Both arms, half amplitude each. This is the superposition.
      const s = d - L_IN
      place(gIn, cIn, hIn, BS1, 0)
      place(
        gA, cA, hA,
        s < L_A1 ? lerp3(BS1, M1, s / L_A1) : lerp3(M1, BS2, (s - L_A1) / L_A2),
        0.55,
      )
      place(
        gB, cB, hB,
        s < L_B1 ? lerp3(BS1, M2, s / L_B1) : lerp3(M2, BS2, (s - L_B1) / L_B2),
        0.55,
      )
      place(gO0, cO0, hO0, BS2, 0)
      place(gO1, cO1, hO1, BS2, 0)
    } else {
      // Recombined. The two ports carry the interference result.
      const s = Math.min((d - L_IN - L_ARM) / L_OUT, 1)
      place(gIn, cIn, hIn, BS1, 0)
      place(gA, cA, hA, BS2, 0)
      place(gB, cB, hB, BS2, 0)
      place(gO0, cO0, hO0, lerp3(BS2, D0, s), p0)
      place(gO1, cO1, hO1, lerp3(BS2, D1, s), p1)
    }

    // ── Labels ──
    // Resolved lazily: on the first frame the sibling label nodes are already
    // in the DOM, and after that the lookup is a single null check.
    if (!labels.current) labels.current = findLabels(gl.domElement)
    const nodes = labels.current
    if (!nodes) return

    for (const [id, point] of Object.entries(LABEL_POINTS)) {
      const el = nodes[id]
      if (!el) continue
      proj.set(point[0], point[1], point[2]).project(camera)
      const sx = (proj.x * 0.5 + 0.5) * size.width
      const sy = (-proj.y * 0.5 + 0.5) * size.height
      el.style.transform = `translate(-50%, -50%) translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px)`
    }

    const set = (id, text) => {
      const el = nodes[`${id}-val`]
      if (el && el.textContent !== text) el.textContent = text
    }
    set('ps', `φ = ${(phi / Math.PI).toFixed(2)}π`)
    set('d0', `${Math.round(p0 * 100)}%`)
    set('d1', `${Math.round(p1 * 100)}%`)
  })

  const photonSlot = i => ({
    groupRef: el => { pg.current[i] = el },
    coreRef: el => { pc.current[i] = el },
    haloRef: el => { ph.current[i] = el },
  })

  return (
    // No transform on this group: the screen-space labels project the raw bench
    // coordinates, so any offset here would silently slide every label off its
    // component. Framing is the camera's job instead.
    <group>
      <Bench board={board} tex={tex} />
      <Laser tex={tex} />

      {/* Input arm — always cyan, the reference phase. */}
      <Beam from={SRC} to={BS1} color={cyan} />

      {/* Arm A: cyan up to the phase shifter, then tinted by φ. */}
      <Beam from={BS1} to={PS} color={cyan} />
      <Beam
        from={PS} to={M1} color={cyan}
        coreRef={el => { armATint.current[0] = el }}
        glowRef={el => { armATint.current[1] = el }}
      />
      <Beam
        from={M1} to={BS2} color={cyan}
        coreRef={el => { armATint.current[2] = el }}
        glowRef={el => { armATint.current[3] = el }}
      />

      {/* Arm B: the reference arm, untouched. */}
      <Beam from={BS1} to={M2} color={cyan} />
      <Beam from={M2} to={BS2} color={cyan} />

      {/* Output ports, drawn faint: which one lights up is the experiment's
          answer, so neither is asserted by the static beam. */}
      <Beam from={BS2} to={D0} color={cyan} dim={0.45} />
      <Beam from={BS2} to={D1} color={cyan} dim={0.45} />

      <BeamSplitter at={BS1} tex={tex} />
      <BeamSplitter at={BS2} tex={tex} />
      <Mirror at={M1} tex={tex} />
      <Mirror at={M2} tex={tex} />
      <PhaseShifter at={PS} tex={tex} slabRef={psSlab} ringRefs={psRings} />

      <Detector
        at={D0} axis="x" tex={tex}
        faceRef={el => { faces.current[0] = el }}
        haloRef={el => { halos.current[0] = el }}
      />
      <Detector
        at={D1} axis="z" tex={tex}
        faceRef={el => { faces.current[1] = el }}
        haloRef={el => { halos.current[1] = el }}
      />

      {[0, 1, 2, 3, 4].map(i => (
        <Photon key={i} {...photonSlot(i)} color="#F8FAFC" />
      ))}

    </group>
  )
}

// The eight named parts of the apparatus. `val` marks the three that carry a
// live number underneath the name.
const LABELS = [
  { id: 'laser', name: 'Source' },
  { id: 'bs1', name: 'BS₁', note: 'split' },
  { id: 'ps', name: 'Phase' },
  { id: 'm1', name: 'M₁' },
  { id: 'm2', name: 'M₂' },
  { id: 'bs2', name: 'BS₂', note: 'interfere' },
  { id: 'd0', name: 'D₀' },
  { id: 'd1', name: 'D₁' },
].map(l => ({ ...l, val: LIVE_LABELS.includes(l.id) }))

export default function HeroPhotonic3D() {
  const [reduced, setReduced] = useState(false)

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    if (!mq) return undefined
    const apply = () => setReduced(mq.matches)
    apply()
    mq.addEventListener?.('change', apply)
    return () => mq.removeEventListener?.('change', apply)
  }, [])

  return (
    <div className="hero-photonic-wrapper">
      <Canvas
        dpr={[1, 2]}
        shadows="soft"
        // Framed on the apparatus's own centre, not the origin: it runs from
        // the laser's back plate at x ≈ −4.15 to D₀'s can at x ≈ 3.9.
        camera={{ position: [0.05, 5.2, 7.4], fov: 40 }}
        gl={{ antialias: true, alpha: true }}
        // A raised camera does not aim itself — without lookAt it keeps staring
        // down −Z and the bench slides off the bottom of the frame. The target
        // is the centroid of the apparatus, not the origin: the loop runs from
        // z = +1.3 at the laser to z = −3.3 at D₁.
        onCreated={({ camera }) => camera.lookAt(0.05, 0.1, -1.35)}
      >
        <Suspense fallback={null}>
          {/* The environment map does most of the lifting on the metal, so the
              lamps are here for shape and for the shadows, not for exposure. */}
          <SceneEnvironment />
          <ambientLight intensity={0.5} />
          {/* Key light. Directional rather than a point light because the
              shadow of a post has to stay the width of the post right across a
              nine-unit bench, and a nearby point light splays it. */}
          <directionalLight
            position={[5.5, 7.5, 4.5]}
            intensity={2.0}
            color="#F1F5F9"
            castShadow
            shadow-mapSize={[1024, 1024]}
            shadow-bias={-0.0012}
            shadow-normalBias={0.02}
            shadow-camera-near={1}
            shadow-camera-far={22}
            shadow-camera-left={-6}
            shadow-camera-right={6}
            shadow-camera-top={5}
            shadow-camera-bottom={-5}
          />
          {/* Cool fill from behind, to keep the far edges off black. */}
          <directionalLight position={[-5, 2.5, -4]} intensity={0.8} color="#B296AB" />
          {/* Rim light: low and behind the apparatus, aimed back towards the
              camera, so it catches the top and far edge of every optic. The kit
              is nearly black anodised aluminium on a dark table, and a
              silhouette with no edge is a hole — this is the light that draws
              the outline, and it is what lets one lighting rig serve a page
              that flips underneath it. */}
          <directionalLight position={[-2.5, 3.2, -7]} intensity={2.4} color={ARC[0]} />
          <Experiment reduced={reduced} />
        </Suspense>
      </Canvas>

      {/* Sibling of the Canvas, which is how the scene finds these: it walks up
          from its own canvas element to this shared wrapper. */}
      <div className="hero-photonic-labels" aria-hidden="true">
        {LABELS.map(l => (
          <span
            key={l.id}
            data-ph={l.id}
            className={`hero-photonic-label${l.val ? ' is-live' : ''}`}
          >
            <span className="hero-photonic-label-name">{l.name}</span>
            {l.note && <span className="hero-photonic-label-note">{l.note}</span>}
            {l.val && <span className="hero-photonic-label-val" data-ph-val={l.id} />}
          </span>
        ))}
      </div>
    </div>
  )
}
