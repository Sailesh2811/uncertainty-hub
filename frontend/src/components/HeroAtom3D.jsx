import { useRef, useMemo, useState, useEffect, Suspense } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import * as THREE from 'three'

/**
 * HeroAtom3D — the atom that opens the learning index.
 *
 * The old version was a flat SVG: three coincident ellipses with electrons
 * running along them on `animateMotion`. It read as a 1950s atomic logo, which
 * is exactly the picture of the atom the rest of the site spends its lessons
 * dismantling. This one is built in three dimensions and says something closer
 * to true — the electron is not a bead on a wire, it is a standing wave with a
 * phase, and the shell is a probability density rather than a track.
 *
 * ── On colour ──
 * The palette rule is that hue carries meaning, never decoration, and the site
 * spends its hues on cyan and pink. Here hue encodes *phase*: each shell is
 * placed at a different point on the arc running cyan → indigo → magenta, and
 * indigo is not a new brand colour, it is the midpoint between the two accents
 * already in use. Nothing outside that arc appears. A reader who later meets
 * the phase convention in the sandbox has already seen it here.
 */

/** Small deterministic PRNG (mulberry32), so the point cloud is stable. */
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

// The three shells, in phase order along the cyan → magenta arc.
//
// Each ring is built flat in the XZ plane, leaned about Z, then swung about Y.
// THREE's default 'XYZ' Euler order applies Z first and Y second, so
// [0, swing, lean] reads in exactly that order: lean, then swing.
//
// ── Why these numbers and not three tidy-looking equal ones ──
// The obvious composition — one lean for all three, swung 120° apart — is what
// was here before, and it is precisely the arrangement that cannot work. Three
// equally-leaned rings of different radii always intersect, so the figure read
// as a scribble rather than as shells.
//
// For the rings to nest, each one's *projected* ellipse has to contain the one
// inside it, and that is a condition on both axes at once: the semi-major is
// r, the semi-minor is about r·cos(lean), and BOTH have to increase from shell
// to shell. Hence lean grows only slowly while r grows faster —
//
//   r·cos(lean):  1.70·0.989 = 1.68   2.30·0.913 = 2.10   2.90·0.814 = 2.36
//
// — strictly increasing, with enough margin that the small swing offsets below
// cannot push an outer ring back inside an inner one.
const SHELLS = [
  { color: '#22D3EE', radius: 1.7, lean: 0.15, swing: 0, speed: 0.62, electrons: 2 },
  { color: '#818CF8', radius: 2.3, lean: 0.42, swing: 0.3, speed: -0.44, electrons: 3 },
  { color: '#EC4899', radius: 2.9, lean: 0.62, swing: 0.6, speed: 0.31, electrons: 2 },
]

// ── One shell: the orbit ring, its electrons, and the density band ──
function Shell({ color, lean, swing, radius, speed, electrons, reduced }) {
  const spin = useRef()
  const beads = useRef([])

  // Points sampled around the ring with a radial jitter, drawn as a faint
  // point cloud. This is the part that says "probability density": the ring is
  // where the electron is *likely* to be, not where it is.
  const cloud = useMemo(() => {
    const N = 300
    const pos = new Float32Array(N * 3)
    // Seeded rather than Math.random: the sampling has to be deterministic to
    // run during render, and a shell that reshuffles itself on every remount
    // would be a distraction rather than a density.
    const rand = lcg(radius * 1000)
    for (let i = 0; i < N; i++) {
      const a = rand() * Math.PI * 2
      // Gaussian-ish spread via the sum of two uniforms — cheap, and it keeps
      // the band tight enough to still read as a shell.
      // Tighter than it was. A wide band on three nested rings fills the gaps
      // between them and the nesting stops being legible.
      const jitter = (rand() + rand() - 1) * 0.12
      const lift = (rand() + rand() - 1) * 0.08
      const r = radius + jitter
      pos[i * 3] = Math.cos(a) * r
      pos[i * 3 + 1] = lift
      pos[i * 3 + 2] = Math.sin(a) * r
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    return g
  }, [radius])

  useEffect(() => () => cloud.dispose(), [cloud])

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    // Only the density cloud spins in place. Assigning to the tilted group's
    // rotation.y — as this used to — silently overwrote the lean that put the
    // ring in its plane, so every shell drifted out of the orientation it was
    // given and the three ended up in arbitrary, colliding planes.
    if (!reduced && spin.current) spin.current.rotation.y = t * speed * 0.35
    // Electrons run the ring at the shell's own rate, evenly spaced.
    beads.current.forEach((m, i) => {
      if (!m) return
      const a = (reduced ? 0 : t * speed) + (i / electrons) * Math.PI * 2
      m.position.set(Math.cos(a) * radius, 0, Math.sin(a) * radius)
    })
  })

  return (
    <group rotation={[0, swing, lean]}>
      {/* Orbit ring. Thin torus rather than a line so it catches thickness at
          a grazing angle instead of vanishing. Built in XZ so the ring, its
          cloud and its electrons all share one plane. */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[radius, 0.012, 8, 128]} />
        <meshBasicMaterial color={color} transparent opacity={0.5} toneMapped={false} />
      </mesh>

      <group ref={spin}>
        <points geometry={cloud}>
          <pointsMaterial
            color={color}
            size={0.032}
            transparent
            opacity={0.3}
            sizeAttenuation
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </points>
      </group>

      {Array.from({ length: electrons }, (_, i) => (
        <mesh key={i} ref={(el) => { beads.current[i] = el }}>
          <sphereGeometry args={[0.085, 16, 16]} />
          <meshBasicMaterial color={color} toneMapped={false} />
        </mesh>
      ))}
    </group>
  )
}

// ── Nucleus ──
// A solid core inside a larger translucent shell, so it has depth rather than
// reading as a flat disc from every angle.
function Nucleus({ reduced }) {
  const halo = useRef()

  useFrame(({ clock }) => {
    if (reduced || !halo.current) return
    const s = 1 + Math.sin(clock.getElapsedTime() * 1.1) * 0.06
    halo.current.scale.setScalar(s)
  })

  return (
    <group>
      <mesh>
        <icosahedronGeometry args={[0.34, 2]} />
        <meshStandardMaterial
          color="#E2E8F0"
          emissive="#22D3EE"
          emissiveIntensity={0.65}
          roughness={0.28}
          metalness={0.4}
        />
      </mesh>
      <mesh ref={halo}>
        <sphereGeometry args={[0.62, 24, 24]} />
        <meshBasicMaterial
          color="#22D3EE"
          transparent
          opacity={0.1}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
    </group>
  )
}

function Scene({ reduced }) {
  const root = useRef()

  // A slow tumble on the whole assembly. Without it the shells only ever
  // present one silhouette and the thing may as well have stayed flat.
  //
  // The tumble lives on its own inner group. The viewing tilt that decides how
  // the assembly is framed sits on the outer one, where the animation cannot
  // reach it — writing both to the same object meant the tumble overwrote the
  // framing angle on the first frame and the atom settled wherever it liked.
  // A bounded sway, not a full revolution. The nesting above is a property of
  // how the shells project from roughly this viewpoint — turn the assembly all
  // the way round, as the old `rotation.y = t * 0.12` did, and it spends most
  // of every cycle in orientations where the rings cross again. Swaying inside
  // ±16° keeps the figure alive and three-dimensional while never leaving the
  // range where it reads as nested shells.
  useFrame(({ clock }) => {
    if (reduced || !root.current) return
    const t = clock.getElapsedTime()
    root.current.rotation.y = Math.sin(t * 0.16) * 0.28
    root.current.rotation.x = Math.sin(t * 0.23) * 0.07
  })

  return (
    <group rotation={[0.3, 0, 0.1]}>
      <group ref={root}>
        <Nucleus reduced={reduced} />
        {SHELLS.map((s) => (
          <Shell key={s.color} {...s} reduced={reduced} />
        ))}
      </group>
    </group>
  )
}

export default function HeroAtom3D() {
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
    <div className="hero-atom-wrapper" aria-hidden="true">
      <Canvas
        dpr={[1, 2]}
        camera={{ position: [0, 1.75, 7.6], fov: 42 }}
        gl={{ antialias: true, alpha: true }}
        // Two framing fixes, both invisible in the markup and both the reason
        // the figure sat low and cropped. A raised camera does not aim itself:
        // without lookAt it keeps staring down -Z, so lifting it to y=2.1 slid
        // the atom that far *down* the frame rather than looking at it from
        // above. And the frame is a wide, short band, so vertical field is the
        // binding constraint. The outer shell projects to a half-height of
        // about 2.9·cos(0.62) ≈ 2.36; at fov 42 the half-height of the frame is
        // d·tan(21°), so d = 7.6 leaves roughly 15% breathing room above and
        // below the outermost ring — filling the frame without touching it.
        onCreated={({ camera }) => camera.lookAt(0, 0, 0)}
      >
        <Suspense fallback={null}>
          {/* Only the nucleus uses a lit material; everything else is emissive,
              so this is all the lighting the scene needs. */}
          <ambientLight intensity={0.6} />
          <pointLight position={[4, 5, 4]} intensity={22} color="#E2E8F0" distance={20} />
          <pointLight position={[-5, -2, -3]} intensity={14} color="#818CF8" distance={18} />
          <Scene reduced={reduced} />
        </Suspense>
      </Canvas>
    </div>
  )
}
