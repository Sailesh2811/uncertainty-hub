import { useCallback, useMemo, useRef, useState, useEffect, Suspense } from 'react'
import { currentMode, subscribeMode } from '../lib/themeMode.js'
import { publishBlochState } from '../lib/quantum/blochHandoff.js'
import { Canvas, useFrame, useThree, extend } from '@react-three/fiber'
import { OrbitControls as OrbitControlsImpl } from 'three/examples/jsm/controls/OrbitControls.js'
import * as THREE from 'three'


/**
 * QubitPlayground — the interactive Bloch sphere on the overview page (Fig. 3).
 *
 * Dragging changes the STATE, not the camera:
 *   |ψ⟩ = cos(θ/2)|0⟩ + e^{iφ}·sin(θ/2)|1⟩
 * Vertical drag → polar angle θ, horizontal drag → azimuth φ.
 *
 * ── Why this is real geometry now ──
 * The previous version faked depth by projecting a unit sphere through a fixed
 * tilt matrix into SVG. That works for a still picture, but it cannot express
 * the one thing this figure exists to teach: that φ moves the state along a
 * circle you are looking at edge-on. In the flat version an azimuth sweep was a
 * point sliding left and right along a line, which reads as nothing at all.
 *
 * ── The path trail ──
 * The state vector is eased toward its target rather than snapped, and the tip
 * leaves a fading trail. Because the easing rotates one unit vector toward the
 * other, the tip travels along the great circle joining the two states —
 * which is the actual path a rotation takes it on, not a decorative curve. Hit
 * |0⟩ then |i⟩ and the arc you see is the rotation that would implement it.
 *
 * ── On colour ──
 * Hue carries meaning, as everywhere else on the site: the accent is |0⟩, amber
 * is |1⟩, and the state vector is mixed between them by cos²(θ/2) — so the
 * arrow's colour *is* the measurement weighting, reading off the same number as
 * the probability bars underneath it.
 *
 * The scene is drawn from the same tokens the surrounding CSS uses, read out of
 * the document at render time — it cannot drift from the page it sits on, and
 * the pole dots always match their HTML labels. The one thing that is not
 * paint is the trail and the tip glow: additive blending only ever brightens,
 * which is invisible over paper, so both use normal blending and fade toward
 * the surface colour rather than toward black.
 *
 * ── Two gestures, one canvas ──
 * A fixed camera made a genuinely three-dimensional object read as a diagram,
 * so the view orbits too. The primary drag still belongs to the state — that is
 * what the figure teaches, and it is the existing muscle memory — so orbiting
 * lives on shift-drag, right-drag, and two-finger. The split is enforced by
 * OrbitControls configuration and by a guard in onPointerDown, never by
 * suppressing events: controls bind natively to the canvas while React
 * delegates its handlers to the root, so the controls see every pointerdown
 * first and preventDefault() cannot take it back from them.
 */

const EPS = 1e-4

/* ── Palette ──
 * Every colour in the scene comes from a design token, so WebGL and CSS stay in
 * step. The fallbacks are only reached if a token is missing; they hold the
 * same values index.css defines, so a missing token costs the link to the
 * stylesheet and nothing else.
 */
const TOKENS = {
  zero: ['--accent-strong', '#1740B8'], // matches .bloch-pole.is-zero
  one: ['--warning', '#9A5B0B'], //        matches .bloch-pole.is-one
  wire: ['--text-muted', '#5E6B7F'],
  // The body of the globe needs a silhouette against the card it is drawn
  // on, and which direction that lies in flips with the mode: below the
  // card on paper, above it on ink. --bloch-globe is the one token that
  // says so; it used to be --surface-muted, which is the deepest inset in
  // the ladder and therefore *darker* than the card in both modes, so in
  // dark the sphere rendered as a hole rather than as a lit globe.
  fill: ['--bloch-globe', '#E9EDF3'],
}

/**
 * Resolve the scene's colours for one mode. `mode` is passed rather than read
 * off the document so the call is a function of its argument, which is what
 * lets the caller re-read it when the theme flips.
 */
function readPalette(mode) {
  const css = getComputedStyle(document.documentElement)
  const dark = mode === 'dark'

  // `new THREE.Color(hex)` converts sRGB into three's linear working space,
  // which is what a material wants. `raw` skips that conversion by declaring
  // the input already-linear, leaving the sRGB numbers verbatim — needed
  // because the arrow's colour is mixed in HSL, and HSL over linear components
  // is not the ramp anyone designed: it washes a saturated blue out to lavender.
  const pick = ([name, fallback], raw = false) => {
    const value = css.getPropertyValue(name).trim() || fallback
    const color = new THREE.Color()
    try {
      color.setStyle(value, raw ? THREE.LinearSRGBColorSpace : THREE.SRGBColorSpace)
    } catch {
      color.setStyle(fallback, raw ? THREE.LinearSRGBColorSpace : THREE.SRGBColorSpace)
    }
    return color
  }

  return {
    zero: pick(TOKENS.zero),
    one: pick(TOKENS.one),
    zeroRaw: pick(TOKENS.zero, true),
    oneRaw: pick(TOKENS.one, true),
    wire: pick(TOKENS.wire),
    fill: pick(TOKENS.fill),
    // Near-opaque: the fill is only a few percent away from the card it sits
    // on, so any transparency erases the silhouette entirely.
    fillOpacity: 0.95,
    ringOpacity: 0.55,
    ringFaintOpacity: 0.24,
    axisOpacity: 0.38,
    dropOpacity: 0.5,
    // Additive blending is a glow: it only ever brightens what is behind it,
    // so it is invisible over a light surface and exactly right over a dark
    // one. See the header note.
    blending: dark ? THREE.AdditiveBlending : THREE.NormalBlending,
    glowOpacity: dark ? 0.26 : 0.2,
  }
}

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)) }

/** The state in words, for the screen-reader live region. */
function targetSummary({ theta, phi }) {
  const p0 = Math.round(Math.cos(theta / 2) ** 2 * 100)
  const deg = Math.round(((((phi % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) * 180) / Math.PI) % 360
  return `Probability of 0 is ${p0} percent, probability of 1 is ${100 - p0} percent, phase ${deg} degrees.`
}

const PRESETS = [
  { label: '|0⟩', theta: EPS, phi: 0 },
  { label: '|1⟩', theta: Math.PI - EPS, phi: 0 },
  { label: '|+⟩', theta: Math.PI / 2, phi: 0 },
  { label: '|−⟩', theta: Math.PI / 2, phi: Math.PI },
  { label: '|i⟩', theta: Math.PI / 2, phi: Math.PI / 2 },
]

// Bloch (x,y,z with z up) → three.js (x,y,z with Y up). Keeping the swap in one
// place stops it being re-derived, wrongly, at each use site.
function toScene(theta, phi, out) {
  return out.set(
    Math.sin(theta) * Math.cos(phi),
    Math.cos(theta),
    Math.sin(theta) * Math.sin(phi),
  )
}

/** A great circle of unit radius, in the plane spanned by `axis`. */
function ring(axis) {
  const pts = []
  for (let i = 0; i <= 96; i++) {
    const a = (i / 96) * Math.PI * 2
    if (axis === 'y') pts.push(new THREE.Vector3(Math.cos(a), 0, Math.sin(a)))
    else if (axis === 'x') pts.push(new THREE.Vector3(0, Math.cos(a), Math.sin(a)))
    else pts.push(new THREE.Vector3(Math.cos(a), Math.sin(a), 0))
  }
  return new THREE.BufferGeometry().setFromPoints(pts)
}

const TRAIL_MAX = 72

function Sphere({ target, reduced, onLive, palette }) {
  const arrow = useRef()
  const tip = useRef()
  const drop = useRef()
  const shaftMat = useRef()
  const headMat = useRef()
  const tipMat = useRef()

  // The animated state vector, and the target it chases.
  const cur = useRef(new THREE.Vector3(0, 1, 0))
  const goal = useRef(new THREE.Vector3(0, 1, 0))
  const reported = useRef(-1)

  const rings = useMemo(() => [ring('y'), ring('x'), ring('z')], [])

  // Trail geometry.
  //
  // Its buffers are rewritten in place every frame, which rules out all three
  // of the usual homes for a value like this: a useMemo result is a hook
  // argument and must not be mutated, a useState value must go through its
  // setter, and a ref must not be read during render — which an object passed
  // to <primitive> would be. The way out is to never need it during render at
  // all: the line is declared in JSX, R3F owns and disposes it, and the frame
  // loop reaches it through a ref, where mutation is exactly what refs are for.
  const trailGeo = useRef(null)

  // The buffers are declared in JSX rather than filled in by an effect. Effects
  // run after the first render, and three needs `position` to exist the moment
  // it first draws the line — without it the geometry has no bounding sphere to
  // compute and the whole scene silently fails to render. Holding the arrays in
  // state keeps their identity stable, so R3F builds the attributes once
  // instead of rebuilding them on every frame's re-render.
  const [buf] = useState(() => ({
    pos: new Float32Array(TRAIL_MAX * 3),
    col: new Float32Array(TRAIL_MAX * 3),
  }))

  const points = useRef([])

  useEffect(() => () => rings.forEach((g) => g.dispose()), [rings])

  const UP = useMemo(() => new THREE.Vector3(0, 1, 0), [])
  const axis = useMemo(() => new THREE.Vector3(), [])
  const scratch = useMemo(() => new THREE.Color(), [])
  const fade = useMemo(() => new THREE.Color(), [])

  useFrame((_, dt) => {
    const v = cur.current
    // Read the target here rather than in the render body: useFrame re-binds on
    // every render, so it always closes over current props, and writing a ref
    // during render is exactly what React asks you not to do.
    const g = toScene(target.theta, target.phi, goal.current)

    if (reduced) {
      v.copy(g)
    } else {
      // Rotate v toward g about their common perpendicular. This is a true
      // slerp: constant angular speed along the great circle, which is the
      // path the corresponding rotation would actually take the state on.
      //
      // The obvious alternative — lerp then normalise — traces the same arc but
      // collapses for antipodal states. |+⟩ → |−⟩ and |0⟩ → |1⟩ are exactly
      // antipodal, and there the interpolated vector passes through the origin
      // and the direction is undefined; in practice the arrow crawled and drifted
      // through a path nobody chose. Here the degenerate case is detected and
      // given a definite axis instead of being nudged and hoped over.
      const dot = clamp(v.dot(g), -1, 1)
      const ang = Math.acos(dot)
      if (ang > 1e-5) {
        axis.crossVectors(v, g)
        if (axis.lengthSq() < 1e-12) {
          // Parallel or antipodal: every great circle through them is equally
          // valid, so pick one deterministically rather than at the mercy of
          // rounding. Any vector perpendicular to v will do.
          axis.set(-v.y, v.x, 0)
          if (axis.lengthSq() < 1e-12) axis.set(1, 0, 0)
        }
        axis.normalize()
        // Ease out, but with a floor on angular speed so a half-turn arrives in
        // finite time instead of asymptotically creeping the last few degrees.
        const step = Math.min(ang, Math.max(ang * 9, 2.2) * Math.min(dt, 0.1))
        v.applyAxisAngle(axis, step).normalize()
      }
    }

    // Orient the arrow. The whole assembly is modelled pointing at +Y, so a
    // single unit-to-unit quaternion aims it.
    if (arrow.current) arrow.current.quaternion.setFromUnitVectors(UP, v)
    if (tip.current) tip.current.position.copy(v)

    // Dropline to the equatorial plane — without it there is no depth cue and
    // a vector pointing at you looks identical to one pointing away.
    if (drop.current) {
      const p = drop.current.geometry.attributes.position
      p.setXYZ(0, v.x, v.y, v.z)
      p.setXYZ(1, v.x, 0, v.z)
      p.needsUpdate = true
    }

    // Colour by measurement weighting: cos²(θ/2) = (1 + z)/2, with z = v.y.
    const w = (1 + v.y) / 2
    // lerp, not lerpHSL. HSL interpolation holds saturation, which is the right
    // trick for two hues that are neighbours on the wheel — it was right when
    // the poles were cyan and pink. Blue and amber are opposite each other, so
    // the short way round the wheel runs the arrow through a saturated green at
    // w = 0.5: a hue that means nothing here, and one step from the cyan that
    // means "measured". Straight RGB interpolation lands on a neutral instead,
    // which is the honest reading of an equal superposition — neither outcome
    // is favoured, so neither colour is.
    // Mixed on the raw sRGB components, then converted into the renderer's
    // working space in one step — see the note on `pick`.
    scratch.copy(palette.oneRaw).lerp(palette.zeroRaw, w)
    THREE.ColorManagement.colorSpaceToWorking(scratch, THREE.SRGBColorSpace)
    if (shaftMat.current) shaftMat.current.color.copy(scratch)
    if (headMat.current) headMat.current.color.copy(scratch)
    if (tipMat.current) tipMat.current.color.copy(scratch)

    // ── Trail ──
    const geo = trailGeo.current
    if (!reduced && geo?.attributes.position) {
      const pts = points.current
      const last = pts[pts.length - 1]
      if (!last || Math.hypot(last[0] - v.x, last[1] - v.y, last[2] - v.z) > 0.006) {
        pts.push([v.x, v.y, v.z])
        if (pts.length > TRAIL_MAX) pts.shift()
      } else if (pts.length && v.distanceTo(g) < 0.002) {
        // Settled. Retire the trail from the tail so it drains away instead of
        // hanging on the sphere as a permanent smear.
        pts.shift()
      }
      const pos = geo.attributes.position
      const col = geo.attributes.color
      for (let i = 0; i < pts.length; i++) {
        pos.setXYZ(i, pts[i][0], pts[i][1], pts[i][2])
        const age = i / Math.max(pts.length - 1, 1) // 0 oldest → 1 newest
        // Fading by darkening toward black would turn the trail into a smudge
        // over paper, one that gets *more* visible with age. Fade toward the
        // surface colour instead, so the oldest end genuinely disappears into
        // the background.
        fade.copy(palette.fill).lerp(scratch, age * 0.9 + 0.1)
        col.setXYZ(i, fade.r, fade.g, fade.b)
      }
      pos.needsUpdate = true
      col.needsUpdate = true
      geo.setDrawRange(0, pts.length)
    }

    // ── Report to the readout ──
    // Only when it actually moved, and only to two decimals' worth — the
    // readout shows two significant figures, so finer updates are re-renders
    // that change nothing on screen.
    const theta = Math.acos(clamp(v.y, -1, 1))
    const phi = Math.atan2(v.z, v.x)
    const sig = Math.round(theta * 200) + Math.round(phi * 200) * 1e4
    if (sig !== reported.current) {
      reported.current = sig
      onLive(theta, phi)
    }
  })

  return (
    <group>
      {/* The sphere itself: a faint solid so the wireframe reads as a surface
          and not as three loose hoops floating in space. */}
      <mesh renderOrder={0}>
        <sphereGeometry args={[0.995, 48, 32]} />
        {/* toneMapped={false} matters here, not just for consistency with the
            rest of the scene: tone mapping compresses highlights, so the light
            theme's near-white fill came out as a mid-grey ball. */}
        <meshBasicMaterial
          color={palette.fill}
          transparent
          opacity={palette.fillOpacity}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      {rings.map((g, i) => (
        <lineLoop key={i} geometry={g}>
          <lineBasicMaterial
            color={palette.wire}
            transparent
            opacity={i === 0 ? palette.ringOpacity : palette.ringFaintOpacity}
            toneMapped={false}
          />
        </lineLoop>
      ))}

      {/* Polar axis */}
      <line>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[new Float32Array([0, -1, 0, 0, 1, 0]), 3]}
          />
        </bufferGeometry>
        <lineBasicMaterial
          color={palette.wire}
          transparent
          opacity={palette.axisOpacity}
          toneMapped={false}
        />
      </line>

      {/* Poles */}
      <mesh position={[0, 1, 0]}>
        <sphereGeometry args={[0.028, 12, 12]} />
        <meshBasicMaterial color={palette.zero} toneMapped={false} />
      </mesh>
      <mesh position={[0, -1, 0]}>
        <sphereGeometry args={[0.028, 12, 12]} />
        <meshBasicMaterial color={palette.one} toneMapped={false} />
      </mesh>

      {/* The path trail. Its per-vertex colours fade with age — toward black in
          dark, toward the surface in light. See the frame loop. */}
      {/* frustumCulled off: the bounding sphere is derived from a buffer that
          is mostly zeros while the trail is short, so culling would sometimes
          drop the line even when its live points are plainly in view. */}
      <line frustumCulled={false}>
        <bufferGeometry ref={trailGeo} drawRange={{ start: 0, count: 0 }}>
          <bufferAttribute attach="attributes-position" args={[buf.pos, 3]} />
          <bufferAttribute attach="attributes-color" args={[buf.col, 3]} />
        </bufferGeometry>
        <lineBasicMaterial
          vertexColors
          transparent
          blending={palette.blending}
          depthWrite={false}
          toneMapped={false}
        />
      </line>

      <line ref={drop}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[new Float32Array(6), 3]}
          />
        </bufferGeometry>
        <lineBasicMaterial
          color={palette.wire}
          transparent
          opacity={palette.dropOpacity}
          toneMapped={false}
        />
      </line>

      {/* State vector, modelled along +Y and aimed by quaternion each frame.
          The arrow lives inside the sphere, so it has to be drawn *after* the
          fill or the fill paints over it. three renders the whole opaque list
          before the whole transparent one, and renderOrder only sorts within a
          list — so an opaque arrow can never win, however it is ordered. Marking
          these materials transparent (at full opacity, so nothing actually
          blends) moves them into the same list as the fill, where renderOrder
          decides. Without this the light theme's near-opaque body erased the
          arrow almost completely. */}
      <group ref={arrow} renderOrder={2}>
        <mesh position={[0, 0.43, 0]}>
          <cylinderGeometry args={[0.012, 0.012, 0.86, 10]} />
          <meshBasicMaterial ref={shaftMat} transparent toneMapped={false} />
        </mesh>
        <mesh position={[0, 0.93, 0]}>
          <coneGeometry args={[0.05, 0.14, 18]} />
          <meshBasicMaterial ref={headMat} transparent toneMapped={false} />
        </mesh>
      </group>

      <mesh ref={tip} renderOrder={3}>
        <sphereGeometry args={[0.055, 20, 20]} />
        <meshBasicMaterial
          ref={tipMat}
          transparent
          opacity={palette.glowOpacity}
          blending={palette.blending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
    </group>
  )
}

// ── Camera orbit ──
extend({ OrbitControlsImpl })

// The idle motion sways rather than revolves. A full revolution is guaranteed
// to sweep the camera through the state vector's own direction once per turn —
// the exact alignment the opening pose above was solved to avoid, where the
// arrow foreshortens to a dot and the figure introduces itself as a point. A
// bounded sway around the opening azimuth shows the parallax that says "this is
// a solid" without ever parking anywhere degenerate.
const SWAY = 0.24 // rad, ≈14°
const SWAY_RATE = 0.5 // rad/s of phase — one there-and-back every ~12s

function Controls({ apiRef, reduced, idleRef }) {
  const { camera, gl } = useThree()
  const ref = useRef()
  const phase = useRef(0)
  const applied = useRef(0)

  useEffect(() => {
    const c = ref.current
    if (!c) return undefined

    // Left button starts unassigned: it belongs to the state drag. Holding
    // shift lends it to the camera, and setShift below is what hands it over.
    c.mouseButtons = { LEFT: null, MIDDLE: null, RIGHT: THREE.MOUSE.ROTATE }
    c.touches = { ONE: null, TWO: THREE.TOUCH.ROTATE }

    const stop = () => { idleRef.current = false }
    c.addEventListener('start', stop)

    apiRef.current = {
      setShift(on) { c.mouseButtons.LEFT = on ? THREE.MOUSE.ROTATE : null },
      // rotateLeft/rotateUp take deltas and let update() apply the polar
      // clamp, which is why there is no clamping done here. Note there is no
      // setAzimuthalAngle in three — only the getter — so absolute positioning
      // is not on offer.
      orbit(dAz, dPol) {
        c.rotateLeft(dAz)
        c.rotateUp(dPol)
        c.update()
        idleRef.current = false
      },
    }

    return () => {
      c.removeEventListener('start', stop)
      apiRef.current = null
    }
  }, [apiRef, idleRef])

  useFrame((_, dt) => {
    const c = ref.current
    if (!c) return

    // Driven through the controls rather than by spinning a scene group, so it
    // composes with damping and the reader's own orbit instead of fighting it.
    // rotateLeft takes a delta, so the sway is tracked as an absolute offset
    // and only the difference is handed over — that way retiring the idle
    // leaves the camera exactly where it is rather than snapping back to zero.
    if (!reduced && idleRef.current) {
      phase.current += dt * SWAY_RATE
      const want = Math.sin(phase.current) * SWAY
      c.rotateLeft(want - applied.current)
      applied.current = want
    }

    c.update(dt)
  })

  return (
    <orbitControlsImpl
      ref={ref}
      args={[camera, gl.domElement]}
      // Unlike the cryostat, this figure is a small element inside a scrolling
      // column — the wheel stays the page's, and panning would slide the sphere
      // out from under its own pole labels.
      enableZoom={false}
      enablePan={false}
      enableDamping
      dampingFactor={0.08}
      rotateSpeed={0.55}
      // Never look straight down the axis: there the sphere degenerates to a
      // disc, φ becomes unreadable, and the two pole labels stack.
      minPolarAngle={Math.PI * 0.14}
      maxPolarAngle={Math.PI * 0.86}
    />
  )
}

// ── Pole labels ──
// |0⟩ and |1⟩ are HTML, not scene objects — DOM text stays crisp and keeps the
// site's type tokens, and the alternative costs a font texture. The price is
// that they have to be told where the poles went: their old fixed percentages
// were only ever correct for one camera, which is exactly what orbiting
// removes. So project (0, ±1, 0) every frame and write the result out as
// custom properties. Straight to .style — this must never re-render.
function PoleLabels({ hostRef }) {
  const { camera } = useThree()
  const v = useMemo(() => new THREE.Vector3(), [])

  useFrame(() => {
    const host = hostRef.current
    if (!host) return

    for (const [name, y] of [['zero', 1], ['one', -1]]) {
      v.set(0, y, 0).project(camera)
      // NDC (−1..1, +Y up) → CSS percentages (0..100, +Y down).
      host.style.setProperty(`--${name}-x`, `${(v.x * 0.5 + 0.5) * 100}%`)
      host.style.setProperty(`--${name}-y`, `${(-v.y * 0.5 + 0.5) * 100}%`)
    }

    // Fade whichever pole the sphere is currently in front of, so the label
    // sits *on* the object rather than floating over the surface hiding it.
    const up = camera.position.y
    host.style.setProperty('--zero-o', up > -0.02 ? '1' : '0.28')
    host.style.setProperty('--one-o', up < 0.02 ? '1' : '0.28')
  })

  return null
}

export default function QubitPlayground() {
  // The opening pose is chosen against the camera, not picked for looking like
  // a nice pair of numbers. The camera sits along ≈(0.58, 0.41, 0.70); the old
  // default of φ = 0.7 put the state vector at ≈(0.64, 0.54, 0.54), a dot
  // product of 0.97 — aimed almost straight down the lens, so it projected to a
  // stub and the figure introduced itself as a dot. Solving
  //   0.406·cos θ + 0.582·sin θ·cos φ + 0.704·sin θ·sin φ = 0
  // for θ = 1.0 gives φ ≈ 2.55, which lays the vector across the view at close
  // to full length while still reading as a genuine superposition. Now that the
  // camera can orbit this is an opening pose rather than a standing guarantee —
  // it holds at t = 0, which is when it matters.
  const OPEN = { theta: 1.0, phi: 2.55 }
  const [target, setTarget] = useState(OPEN)
  const [live, setLive] = useState(OPEN)
  const [reduced, setReduced] = useState(false)
  const [touch, setTouch] = useState(false)

  // Re-read on every theme flip. This was a `useMemo(..., [])` back when the
  // app had a single palette, so the scene kept whichever colours it was
  // built with and only picked up the other mode on a reload.
  const [mode, setMode] = useState(() => currentMode())
  useEffect(() => subscribeMode(setMode), [])
  const palette = useMemo(() => readPalette(mode), [mode])

  // Tell the page's "Continue in the Sandbox" link which state to carry over.
  useEffect(() => { publishBlochState(target) }, [target])

  const stageRef = useRef(null)
  const controlsApi = useRef(null)
  // A ref, not state: the frame loop reads it every frame, and retiring the
  // idle spin must not re-render the readout.
  const idleRef = useRef(true)

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    if (!mq) return undefined
    const apply = () => setReduced(mq.matches)
    apply()
    mq.addEventListener?.('change', apply)
    return () => mq.removeEventListener?.('change', apply)
  }, [])

  // Touch has no shift key and no right button, so the hint has to name a
  // gesture that exists there.
  useEffect(() => {
    const mq = window.matchMedia?.('(hover: none)')
    if (!mq) return undefined
    const apply = () => setTouch(mq.matches)
    apply()
    mq.addEventListener?.('change', apply)
    return () => mq.removeEventListener?.('change', apply)
  }, [])

  // Freeze the frame loop while scrolled out of view, as Cryostat3D does. The
  // idle spin and the easing run every frame, so without this the sphere
  // renders at full rate for as long as the page is open, wherever it is.
  const [onScreen, setOnScreen] = useState(true)
  useEffect(() => {
    const el = stageRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return undefined
    const io = new IntersectionObserver(
      ([entry]) => setOnScreen(entry.isIntersecting),
      { rootMargin: '200px 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  // Shift is held, not pressed, and the sphere may not have focus — so this
  // listens at the window. The blur handler is the one that matters: alt-tab
  // away mid-hold without it and the left button stays lent to the camera.
  useEffect(() => {
    const set = (on) => controlsApi.current?.setShift(on)
    const down = (e) => { if (e.key === 'Shift') set(true) }
    const up = (e) => { if (e.key === 'Shift') set(false) }
    const release = () => set(false)
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', release)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', release)
    }
  }, [])

  // The idle spin is a hint that the object is three-dimensional, not an
  // animation to sit through. Any interaction retires it for good — re-arming
  // on a timer would start the sphere drifting under a reader mid-sentence.
  const stopIdle = useCallback(() => { idleRef.current = false }, [])

  // The readout follows the *animated* state, not the target, so the numbers
  // and the bars travel with the arrow instead of jumping ahead of it.
  const onLive = useCallback((theta, phi) => setLive({ theta, phi }), [])

  const onPointerDown = useCallback((e) => {
    // Anything that is not a plain primary drag belongs to the camera. This
    // guard is half of the split — the other half is mouseButtons.LEFT above.
    // Neither can be replaced by preventDefault(): OrbitControls is already
    // holding this pointer by the time React delivers the event here.
    if (e.button !== 0 || e.shiftKey) return
    stopIdle()
    e.preventDefault()
    const start = { sx: e.clientX, sy: e.clientY, st: target.theta, sp: target.phi }
    const onMove = (ev) => {
      setTarget({
        theta: clamp(start.st + (ev.clientY - start.sy) * 0.012, EPS, Math.PI - EPS),
        phi: start.sp + (ev.clientX - start.sx) * 0.012,
      })
    }
    const onUp = () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
  }, [target, stopIdle])

  const a = Math.cos(live.theta / 2)
  const b = Math.sin(live.theta / 2)
  const phiDeg = (((live.phi % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) * (180 / Math.PI)

  const nudge = (dTheta, dPhi) => setTarget((s) => ({
    theta: clamp(s.theta + dTheta, EPS, Math.PI - EPS),
    phi: s.phi + dPhi,
  }))

  return (
    <div className="bloch">
      <div
        ref={stageRef}
        className="bloch-stage"
        onPointerDown={onPointerDown}
        // Right-drag orbits, and the controls suppress the menu on the canvas
        // itself — but not on the padding around it.
        onContextMenu={(e) => e.preventDefault()}
        role="group"
        aria-label={
          'Interactive qubit on the Bloch sphere. Drag or use the arrow keys to move '
          + 'the state; hold shift to orbit the view.'
        }
        tabIndex={0}
        onKeyDown={(e) => {
          stopIdle()
          if (e.shiftKey) {
            const step = 0.14
            if (e.key === 'ArrowLeft') controlsApi.current?.orbit(-step, 0)
            if (e.key === 'ArrowRight') controlsApi.current?.orbit(step, 0)
            if (e.key === 'ArrowUp') controlsApi.current?.orbit(0, -step)
            if (e.key === 'ArrowDown') controlsApi.current?.orbit(0, step)
            return
          }
          if (e.key === 'ArrowUp') nudge(-0.12, 0)
          if (e.key === 'ArrowDown') nudge(0.12, 0)
          if (e.key === 'ArrowLeft') nudge(0, -0.15)
          if (e.key === 'ArrowRight') nudge(0, 0.15)
        }}
      >
        <Canvas
          className="bloch-canvas"
          frameloop={onScreen ? 'always' : 'never'}
          dpr={[1, 2]}
          camera={{ position: [2.15, 1.5, 2.6], fov: 38 }}
          gl={{ antialias: true, alpha: true }}
          // Everything here is emissive/basic, so the camera is the only thing
          // that needs setting up — and it must be aimed explicitly, since a
          // camera placed off-axis otherwise keeps staring down -Z.
          onCreated={({ camera }) => camera.lookAt(0, 0, 0)}
        >
          <Suspense fallback={null}>
            <Sphere target={target} reduced={reduced} onLive={onLive} palette={palette} />
          </Suspense>
          <Controls apiRef={controlsApi} reduced={reduced} idleRef={idleRef} />
          <PoleLabels hostRef={stageRef} />
        </Canvas>
        <span className="bloch-pole is-zero">|0⟩</span>
        <span className="bloch-pole is-one">|1⟩</span>
        <span className="bloch-hint">
          <b>drag</b> state · <b>{touch ? 'two-finger' : 'shift-drag'}</b> orbit
        </span>
      </div>

      <div className="bloch-readout">
        <div className="bloch-state">
          <span className="bloch-state-eq">|ψ⟩ =</span>
          <span className="bloch-amp">{a.toFixed(2)}</span>
          <span className="bloch-ket">|0⟩</span>
          <span className="bloch-plus">+</span>
          <span className="bloch-amp">
            {/* The phase factor is suppressed at the poles. There, φ is not
                small — it is undefined: the state sits on the axis, both
                equatorial components are ~0, and atan2 returns whatever
                rounding leaves behind (it read e^{i40°} at |1⟩, inherited from
                wherever the state came from). Relative phase only means
                something when there is a |0⟩ component to be relative to. */}
            {b.toFixed(2)}{phiDeg > 1 && a > 0.02 && <em> e<sup>i{phiDeg.toFixed(0)}°</sup></em>}
          </span>
          <span className="bloch-ket">|1⟩</span>
        </div>

        <div className="bloch-probs">
          <div className="bloch-prob">
            <div className="bloch-prob-head"><span>P(0)</span><span>{(a * a * 100).toFixed(0)}%</span></div>
            <div className="bloch-prob-track"><div className="bloch-prob-fill is-zero" style={{ width: `${a * a * 100}%` }} /></div>
          </div>
          <div className="bloch-prob">
            <div className="bloch-prob-head"><span>P(1)</span><span>{(b * b * 100).toFixed(0)}%</span></div>
            <div className="bloch-prob-track"><div className="bloch-prob-fill is-one" style={{ width: `${b * b * 100}%` }} /></div>
          </div>
        </div>

        <div className="bloch-presets" role="group" aria-label="Preset states">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              className="bloch-preset"
              aria-label={`Set the state to ${p.label}`}
              onClick={() => setTarget({ theta: p.theta, phi: p.phi })}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* The readout above follows the animated arrow and changes every
            frame, so it is not a live region. This one follows the target,
            which changes once per key press, drag step or preset. */}
        <p className="sr-only" aria-live="polite">
          {targetSummary(target)}
        </p>
      </div>
    </div>
  )
}
