import { useRef, useMemo, useState, useEffect, Suspense } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { useTheme } from '../lib/useTheme.js'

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
 * The scene is drawn twice over: additive glow on the dark bench, ordinary
 * blending and darker pigments on the light one, because additive blending on a
 * near-white background renders everything invisible. The Canvas is keyed on
 * the theme so a switch rebuilds the materials outright rather than trying to
 * mutate blend modes in place.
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

// ── The phase arc ─────────────────────────────────────────────
const ARC = ['#B4C6D4', '#B296AB', '#CE8C79']       // dark bench
const ARC_LIGHT = ['#6E8698', '#4F46E5', '#8A4234'] // light bench, same hues, more ink

// Parsed once. This is sampled every frame, and re-parsing six hex strings per
// frame is pure garbage for the collector.
const ARC_C = ARC.map(h => new THREE.Color(h))
const ARC_LIGHT_C = ARC_LIGHT.map(h => new THREE.Color(h))
const scratch = new THREE.Color()

/** Sample the cyan → indigo → magenta arc at u ∈ [0,1]. */
function arcColor(u, dark) {
  const stops = dark ? ARC_C : ARC_LIGHT_C
  const x = Math.min(Math.max(u, 0), 1) * 2
  const i = Math.min(Math.floor(x), 1)
  return scratch.copy(stops[i]).lerp(stops[i + 1], x - i)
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
// undo that; the maps have to be redrawn per theme anyway; and a breadboard is
// a regular grid of identical holes, which is exactly the kind of thing a
// canvas describes in twenty lines and a photograph describes in a megabyte.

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
function makeBreadboard(dark) {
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

  const base = dark ? '#131B29' : '#9FADC0'
  const hole = dark ? '#070B12' : '#5D6B7E'
  const lip = dark ? '#33445E' : '#D3DCE7'
  const brush = dark ? '#1D2838' : '#AEBBCB'

  g.fillStyle = base
  g.fillRect(0, 0, w, h)
  b.fillStyle = '#9A9A9A'
  b.fillRect(0, 0, w, h)

  // Brushed grain, along the long axis of the table.
  const rand = lcg(4242)
  g.globalAlpha = dark ? 0.16 : 0.3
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
  speckle(g, w, h, 26000, dark ? 0.05 : 0.07, '#FFFFFF')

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
      g.beginPath()
      g.arc(x, y, r * 1.5, 0, Math.PI * 2)
      g.fillStyle = lip
      g.globalAlpha = dark ? 0.35 : 0.55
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
 * A tiny equirectangular room, prefiltered into an environment map.
 *
 * This is what makes the metal look like metal. A polished surface is only
 * polished because of what it reflects, and a scene lit by two point lights has
 * nothing in it to reflect — which is why the mirrors previously had to be
 * faked with an emissive face. With a room to reflect they can be built
 * honestly: metalness 1, roughness near zero.
 */
function makeEnvironment(gl, dark) {
  const c = document.createElement('canvas')
  c.width = 512
  c.height = 256
  const g = c.getContext('2d')

  const sky = g.createLinearGradient(0, 0, 0, 256)
  if (dark) {
    // Brighter than the bench it sits over. At metalness 1 the optics render
    // nothing but this room, so a room as dark as the table makes every mirror
    // disappear into it.
    sky.addColorStop(0, '#42597C')
    sky.addColorStop(0.45, '#1C2739')
    sky.addColorStop(0.52, '#0B1220')
    sky.addColorStop(1, '#05080F')
  } else {
    sky.addColorStop(0, '#FFFFFF')
    sky.addColorStop(0.45, '#DCE6F2')
    sky.addColorStop(0.52, '#94A3B4')
    sky.addColorStop(1, '#5E6B7C')
  }
  g.fillStyle = sky
  g.fillRect(0, 0, 512, 256)

  // Two overhead softboxes. Their reflections are the highlights that travel
  // across the mirrors as the assembly sways, which is most of what sells the
  // surface as polished.
  for (const [cx, cw] of [[150, 90], [370, 70]]) {
    const lamp = g.createRadialGradient(cx, 46, 4, cx, 46, cw)
    lamp.addColorStop(0, dark ? 'rgba(226,232,240,0.95)' : 'rgba(255,255,255,1)')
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
function SceneEnvironment({ dark }) {
  const anchor = useRef()
  const { gl } = useThree()
  useEffect(() => {
    const scene = anchor.current?.parent
    if (!scene) return undefined
    const target = makeEnvironment(gl, dark)
    scene.environment = target.texture
    return () => {
      scene.environment = null
      target.dispose()
    }
  }, [gl, dark])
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
function Beam({ from, to, color, dark, dim = 1, coreRef, glowRef }) {
  const s = useMemo(() => segment(from, to), [from, to])
  return (
    <group position={s.position} quaternion={s.quaternion}>
      <mesh ref={coreRef}>
        <cylinderGeometry args={[0.022, 0.022, s.len, 8, 1, true]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={(dark ? 0.9 : 0.85) * dim}
          blending={dark ? THREE.AdditiveBlending : THREE.NormalBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <mesh ref={glowRef}>
        <cylinderGeometry args={[0.075, 0.075, s.len, 10, 1, true]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={(dark ? 0.16 : 0.08) * dim}
          blending={dark ? THREE.AdditiveBlending : THREE.NormalBlending}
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
function Mount({ dark, bottom, grain }) {
  const base = MOUNT_FLOOR
  const plateH = 0.04
  const postTop = bottom + 0.02
  const postBottom = base + plateH
  const postH = Math.max(postTop - postBottom, 0.02)
  const metal = dark ? '#7C8899' : '#9AA6B6'

  return (
    <group>
      {/* Base plate, resting on the breadboard rather than in it. */}
      <mesh position={[0, base + plateH / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.17, 0.18, plateH, 24]} />
        <meshStandardMaterial color={metal} roughness={0.4} metalness={0.9} roughnessMap={grain} />
      </mesh>
      {/* The bolt that holds it down — the detail that says the kit is fixed
          to the table and not resting on it. */}
      <mesh position={[0, base + plateH + 0.012, 0]} castShadow>
        <cylinderGeometry args={[0.045, 0.045, 0.025, 6]} />
        <meshStandardMaterial color={dark ? '#5A6675' : '#77828F'} roughness={0.5} metalness={0.9} />
      </mesh>
      <mesh position={[0, postBottom + postH / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.048, 0.052, postH, 16]} />
        <meshStandardMaterial color={metal} roughness={0.34} metalness={0.95} roughnessMap={grain} />
      </mesh>
      {/* Clamp collar at the top of the post. */}
      <mesh position={[0, postTop - 0.03, 0]} castShadow>
        <cylinderGeometry args={[0.075, 0.075, 0.055, 16]} />
        <meshStandardMaterial color={dark ? '#68748A' : '#8A96A6'} roughness={0.45} metalness={0.9} />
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
function BeamSplitter({ at, dark, grain }) {
  const frame = dark ? '#414D5E' : '#6E7B8C'
  return (
    <group position={at} rotation={[0, OPTIC_YAW, 0]}>
      <mesh castShadow>
        <boxGeometry args={[0.78, 0.56, 0.05]} />
        <meshPhysicalMaterial
          color={dark ? '#CFE9F5' : '#DDEEF8'}
          roughness={0.03}
          metalness={0}
          transmission={0.94}
          thickness={0.28}
          ior={1.52}
          transparent
          opacity={0.92}
          envMapIntensity={1.4}
        />
      </mesh>
      {/* The half-silvered coating: a partly reflective film on one face. It is
          what distinguishes this plate from the mirrors, so it gets its own
          surface rather than being implied by the glass tint. */}
      <mesh position={[0, 0, 0.026]}>
        <planeGeometry args={[0.78, 0.56]} />
        <meshStandardMaterial
          color={dark ? '#9FD8E8' : '#BEDCEA'}
          roughness={0.06}
          metalness={1}
          transparent
          opacity={0.42}
          side={THREE.DoubleSide}
          envMapIntensity={1.6}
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
          <meshStandardMaterial
            color={frame}
            roughness={0.42}
            metalness={0.85}
            roughnessMap={grain}
          />
        </mesh>
      ))}
      <Mount dark={dark} bottom={-0.33} grain={grain} />
    </group>
  )
}

/**
 * A fully reflecting mirror, built honestly now that there is a room to
 * reflect: aluminium at metalness 1 and near-zero roughness, in the same
 * anodised frame as the splitters.
 */
function Mirror({ at, dark, grain }) {
  const frame = dark ? '#414D5E' : '#6E7B8C'
  return (
    <group position={at} rotation={[0, OPTIC_YAW, 0]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[0.88, 0.66, 0.05]} />
        <meshStandardMaterial
          color={frame}
          roughness={0.42}
          metalness={0.85}
          roughnessMap={grain}
        />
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
            color={dark ? '#F1F6FB' : '#FBFDFE'}
            roughness={0.02}
            metalness={1}
            envMapIntensity={3.2}
          />
        </mesh>
      ))}
      <Mount dark={dark} bottom={-0.35} grain={grain} />
    </group>
  )
}

/**
 * The phase shifter — a slab of glass in arm A that retards it by φ.
 * Its glow tracks φ, and it is the only element on the bench whose colour moves
 * along the phase arc, because it is the thing that sets the phase.
 */
function PhaseShifter({ at, dark, grain, slabRef, ringRefs }) {
  return (
    <group position={at}>
      {/* Beam runs along z here, so the slab faces z: no yaw. Real glass, so
          the arm behind it is visibly refracted — the element is doing
          something to the light rather than sitting beside it. */}
      <mesh castShadow>
        <boxGeometry args={[0.44, 0.44, 0.24]} />
        <meshPhysicalMaterial
          color={dark ? '#DCE7F5' : '#E6EEF8'}
          roughness={0.04}
          metalness={0}
          transmission={0.92}
          thickness={0.5}
          ior={1.62}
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
          opacity={dark ? 0.4 : 0.32}
          blending={dark ? THREE.AdditiveBlending : THREE.NormalBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      {/* Anodised holder around the glass. Clear glass on a light bench is
          nearly invisible on its own — it needs an opaque edge for the eye to
          find, or the arm appears to pass through empty air between the two
          coils. */}
      {[
        { p: [0, 0.245, 0], s: [0.52, 0.06, 0.3] },
        { p: [0, -0.245, 0], s: [0.52, 0.06, 0.3] },
        { p: [-0.245, 0, 0], s: [0.06, 0.55, 0.3] },
        { p: [0.245, 0, 0], s: [0.06, 0.55, 0.3] },
      ].map(bar => (
        <mesh key={bar.p.join()} position={bar.p} castShadow receiveShadow>
          <boxGeometry args={bar.s} />
          <meshStandardMaterial
            color={dark ? '#414D5E' : '#6E7B8C'}
            roughness={0.42}
            metalness={0.85}
            roughnessMap={grain}
          />
        </mesh>
      ))}

      {/* Two drive coils around the slab: the shorthand for an element under
          active control rather than a passive plate. */}
      {[-0.11, 0.11].map((z, i) => (
        <group key={z} position={[0, 0, z]} rotation={[Math.PI / 2, 0, 0]}>
          <mesh castShadow>
            <torusGeometry args={[0.3, 0.035, 10, 28]} />
            <meshStandardMaterial
              color={dark ? '#6B7688' : '#8E9AAA'}
              roughness={0.4}
              metalness={0.9}
              roughnessMap={grain}
            />
          </mesh>
          <mesh ref={el => { ringRefs.current[i] = el }}>
            <torusGeometry args={[0.3, 0.014, 8, 32]} />
            <meshBasicMaterial
              color={ARC[1]}
              transparent
              opacity={0.9}
              blending={dark ? THREE.AdditiveBlending : THREE.NormalBlending}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}
      <Mount dark={dark} bottom={-0.34} grain={grain} />
    </group>
  )
}

/**
 * A single-photon detector. `axis` is the direction the incoming beam travels,
 * so the sensitive face is turned to meet it. The face and halo brighten with
 * the detection probability, which is the number the whole figure is about.
 */
function Detector({ at, axis, dark, grain, faceRef, haloRef }) {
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
          <meshStandardMaterial
            color={dark ? '#3C4C63' : '#6B655C'}
            roughness={0.42}
            metalness={0.85}
            roughnessMap={grain}
          />
        </mesh>
        {/* Knurled collar at the mouth, and a shoulder at the back — a can with
            two turned features on it reads as an instrument, a bare cylinder
            reads as a primitive. */}
        <mesh position={[0, -0.3, 0]} castShadow>
          <cylinderGeometry args={[0.34, 0.34, 0.08, 24]} />
          <meshStandardMaterial color={dark ? '#59677E' : '#7B8798'} roughness={0.55} metalness={0.9} />
        </mesh>
        <mesh position={[0, 0.33, 0]} castShadow>
          <cylinderGeometry args={[0.2, 0.24, 0.1, 20]} />
          <meshStandardMaterial color={dark ? '#2C3A4E' : '#55616F'} roughness={0.6} metalness={0.7} />
        </mesh>
        <mesh position={[0, -0.335, 0]} rotation={[Math.PI / 2, 0, 0]} ref={faceRef}>
          <circleGeometry args={[0.27, 28]} />
          <meshBasicMaterial
            color={dark ? '#B4C6D4' : '#6E8698'}
            transparent
            opacity={0.2}
            side={THREE.DoubleSide}
            toneMapped={false}
          />
        </mesh>
        <mesh position={[0, -0.37, 0]} ref={haloRef}>
          <sphereGeometry args={[0.42, 18, 18]} />
          <meshBasicMaterial
            color={dark ? '#B4C6D4' : '#6E8698'}
            transparent
            opacity={dark ? 0.22 : 0.12}
            blending={dark ? THREE.AdditiveBlending : THREE.NormalBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      </group>
      {/* Outside the rotation, so the post still stands on the bench. */}
      <Mount dark={dark} bottom={-0.32} grain={grain} />
    </group>
  )
}

/** The laser head. A barrel on the bench with a lit aperture facing BS₁. */
function Laser({ dark, grain }) {
  // Offset by half the barrel plus the nose, so the aperture lands exactly on
  // SRC — the point the beam is drawn from. A near miss here shows up as a
  // sliver of daylight between the head and its own beam.
  return (
    <group position={[SRC[0] - 0.555, SRC[1], SRC[2]]}>
      {/* −π/2 about z carries local +y onto world +x, so the barrel lies along
          the bench with its aperture pointing at BS₁. */}
      <group rotation={[0, 0, -Math.PI / 2]}>
        <mesh castShadow receiveShadow>
          <cylinderGeometry args={[0.22, 0.22, 0.96, 24]} />
          <meshStandardMaterial
            color={dark ? '#42536D' : '#7A8699'}
            roughness={0.38}
            metalness={0.9}
            roughnessMap={grain}
          />
        </mesh>
        {/* Cooling fins. */}
        {[-0.3, -0.12, 0.06].map(y => (
          <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <torusGeometry args={[0.25, 0.03, 10, 28]} />
            <meshStandardMaterial color={dark ? '#3B4759' : '#6B655C'} roughness={0.5} metalness={0.85} />
          </mesh>
        ))}
        {/* Output nose and aperture. */}
        <mesh position={[0, 0.53, 0]} castShadow>
          <cylinderGeometry args={[0.13, 0.19, 0.13, 20]} />
          <meshStandardMaterial color={dark ? '#59677E' : '#6E7A8B'} roughness={0.45} metalness={0.9} />
        </mesh>
        <mesh position={[0, 0.596, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.1, 20]} />
          <meshBasicMaterial color={dark ? '#CFDAE3' : '#0E7490'} toneMapped={false} side={THREE.DoubleSide} />
        </mesh>
        {/* Back panel with a power indicator. */}
        <mesh position={[0, -0.49, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.22, 20]} />
          <meshStandardMaterial color={dark ? '#2C3A4E' : '#55616F'} roughness={0.7} metalness={0.4} />
        </mesh>
        <mesh position={[0, -0.5, 0.1]} rotation={[Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.026, 12]} />
          <meshBasicMaterial color="#CE8C79" toneMapped={false} />
        </mesh>
      </group>
      <Mount dark={dark} bottom={-0.24} grain={grain} />
    </group>
  )
}

// ── The optical bench itself ──────────────────────────────────
function Bench({ dark, board }) {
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
        {/* Six materials, one per box face: only the top is drilled. */}
        {[0, 1, 2, 3, 4, 5].map(i => (
          <meshStandardMaterial
            key={i}
            attach={`material-${i}`}
            color={i === 2 ? '#FFFFFF' : (dark ? '#0C1420' : '#8593A6')}
            map={i === 2 ? board.map : null}
            bumpMap={i === 2 ? board.bumpMap : null}
            bumpScale={i === 2 ? 0.4 : 0}
            roughness={i === 2 ? 0.62 : 0.75}
            metalness={i === 2 ? 0.55 : 0.35}
          />
        ))}
      </mesh>
    </group>
  )
}

/** One photon wavepacket: a bright core inside a soft halo. */
function Photon({ groupRef, coreRef, haloRef, color, dark }) {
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
          opacity={dark ? 0.3 : 0.16}
          blending={dark ? THREE.AdditiveBlending : THREE.NormalBlending}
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
function Experiment({ dark, reduced }) {
  const { camera, gl, size } = useThree()
  const labels = useRef(null)
  const proj = useMemo(() => new THREE.Vector3(), [])

  // Textures are drawn once per theme and disposed with it. They are the one
  // genuinely expensive thing in this component, so they must not be rebuilt
  // on every render.
  const board = useMemo(() => makeBreadboard(dark), [dark])
  const grain = useMemo(() => makeBrushedMetal(), [])
  useEffect(() => () => {
    board.map.dispose()
    board.bumpMap.dispose()
  }, [board])
  useEffect(() => () => grain.dispose(), [grain])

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

  const cyan = dark ? ARC[0] : ARC_LIGHT[0]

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
    const tint = arcColor(u, dark)
    armATint.current.forEach(m => m?.material.color.copy(tint))

    if (psSlab.current) {
      psSlab.current.material.color.copy(tint)
      const pulse = reduced ? 1 : 0.85 + Math.sin(t * 2.4) * 0.15
      psSlab.current.material.opacity = (dark ? 0.42 : 0.34) * pulse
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
      m.material.opacity = (dark ? 0.06 + 0.3 * p : 0.03 + 0.16 * p)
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
      <Bench dark={dark} board={board} />
      <Laser dark={dark} grain={grain} />

      {/* Input arm — always cyan, the reference phase. */}
      <Beam from={SRC} to={BS1} color={cyan} dark={dark} />

      {/* Arm A: cyan up to the phase shifter, then tinted by φ. */}
      <Beam from={BS1} to={PS} color={cyan} dark={dark} />
      <Beam
        from={PS} to={M1} color={cyan} dark={dark}
        coreRef={el => { armATint.current[0] = el }}
        glowRef={el => { armATint.current[1] = el }}
      />
      <Beam
        from={M1} to={BS2} color={cyan} dark={dark}
        coreRef={el => { armATint.current[2] = el }}
        glowRef={el => { armATint.current[3] = el }}
      />

      {/* Arm B: the reference arm, untouched. */}
      <Beam from={BS1} to={M2} color={cyan} dark={dark} />
      <Beam from={M2} to={BS2} color={cyan} dark={dark} />

      {/* Output ports, drawn faint: which one lights up is the experiment's
          answer, so neither is asserted by the static beam. */}
      <Beam from={BS2} to={D0} color={cyan} dark={dark} dim={0.45} />
      <Beam from={BS2} to={D1} color={cyan} dark={dark} dim={0.45} />

      <BeamSplitter at={BS1} dark={dark} grain={grain} />
      <BeamSplitter at={BS2} dark={dark} grain={grain} />
      <Mirror at={M1} dark={dark} grain={grain} />
      <Mirror at={M2} dark={dark} grain={grain} />
      <PhaseShifter at={PS} dark={dark} grain={grain} slabRef={psSlab} ringRefs={psRings} />

      <Detector
        at={D0} axis="x" dark={dark} grain={grain}
        faceRef={el => { faces.current[0] = el }}
        haloRef={el => { halos.current[0] = el }}
      />
      <Detector
        at={D1} axis="z" dark={dark} grain={grain}
        faceRef={el => { faces.current[1] = el }}
        haloRef={el => { halos.current[1] = el }}
      />

      {[0, 1, 2, 3, 4].map(i => (
        <Photon key={i} {...photonSlot(i)} color={dark ? '#F8FAFC' : '#0E7490'} dark={dark} />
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
  const { isDark } = useTheme()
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
        // Keyed on the theme: the two looks differ in blend mode, which is not
        // a property three.js re-resolves cleanly on a live material.
        key={isDark ? 'dark' : 'light'}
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
          <SceneEnvironment dark={isDark} />
          <ambientLight intensity={isDark ? 0.35 : 0.75} />
          {/* Key light. Directional rather than a point light because the
              shadow of a post has to stay the width of the post right across a
              nine-unit bench, and a nearby point light splays it. */}
          <directionalLight
            position={[5.5, 7.5, 4.5]}
            intensity={isDark ? 2.0 : 2.4}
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
          <directionalLight position={[-5, 2.5, -4]} intensity={isDark ? 0.8 : 0.9} color="#B296AB" />
          <Experiment dark={isDark} reduced={reduced} />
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
