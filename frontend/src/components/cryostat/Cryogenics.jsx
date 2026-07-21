import { useMemo, useEffect } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { STAGES } from '../../lib/cryostatStages'
import { M, COLD_CYAN } from './materials'
import Repeat from './Repeat'
import {
  TOP, plateTopY, polar, FLANGE_T,
  STILL_LINE, PULSE_TUBE, STILL_CAN, MXC_CAN,
  vesselY, COLUMN_TOP, COLUMN_BOTTOM,
} from './layout'

/**
 * Release a hand-built geometry with the component that built it.
 *
 * Only the disposal half is factored out: the `useMemo` has to stay inline at
 * each call site, because the lint rules — rightly — will not let a memo's
 * factory or dependency list arrive through a parameter.
 */
function useDisposed(geometry) {
  useEffect(() => () => geometry?.dispose(), [geometry])
  return geometry
}

// ── Pressure vessels: the still and the mixing chamber are cans, not plates ──
// Takes the index of the plate it hangs from and solves for its own position,
// so the flange face always meets the underside of that plate.
export function Vessel({ spec, cold, ribs = 3 }) {
  const { r, h } = spec
  const y = vesselY(spec)

  const ribYs = useMemo(
    () => Array.from({ length: ribs }, (_, i) => -h / 2 + (h * (i + 1)) / (ribs + 1)),
    [ribs, h],
  )

  const bolts = useMemo(() => {
    const n = 16
    return Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2
      const [x, , z] = polar(r * 1.1 - 0.03, a)
      return [x, h / 2, z, a]
    })
  }, [r, h])

  return (
    <group position={[0, y, 0]}>
      <mesh castShadow receiveShadow material={M.gold}>
        <cylinderGeometry args={[r, r * 0.94, h, 48]} />
      </mesh>

      {/* Flange where the can bolts up to its plate */}
      <mesh position={[0, h / 2, 0]} material={M.steel} castShadow>
        <cylinderGeometry args={[r * 1.1, r * 1.1, FLANGE_T, 48]} />
      </mesh>
      <Repeat items={bolts} material={M.brass}>
        <cylinderGeometry args={[0.012, 0.012, FLANGE_T + 0.02, 6]} />
      </Repeat>

      {ribYs.map((ry) => (
        <mesh key={ry} position={[0, ry, 0]} rotation={[-Math.PI / 2, 0, 0]} material={M.goldDark}>
          <torusGeometry args={[r * 0.97, 0.011, 6, 48]} />
        </mesh>
      ))}

      <mesh position={[0, -h / 2, 0]} rotation={[Math.PI, 0, 0]} material={M.gold}>
        <sphereGeometry args={[r * 0.94, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2.6]} />
      </mesh>

      {/* The one cyan cue on the vessel, kept low */}
      <mesh position={[0, -h / 2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[r * 0.94, 0.012, 6, 48]} />
        <meshStandardMaterial
          color={COLD_CYAN}
          emissive={COLD_CYAN}
          emissiveIntensity={0.2 + cold * 0.35}
          toneMapped={false}
        />
      </mesh>
    </group>
  )
}

// ── The dilution column ──
// The heart of the machine, and previously just three loose spirals. Below the
// still, concentrated helium-3 runs down the centre through a stack of
// counterflow heat exchangers, is diluted at the mixing chamber, and the
// returning dilute phase climbs back up the same column. It is a single
// continuous assembly from the still can to the processor, so it is built as
// one: concentric tubes on the axis, capillaries around them, and the
// exchangers coiled tight against the outside.
export function DilutionColumn() {
  const top = COLUMN_TOP
  const bottom = COLUMN_BOTTOM
  const h = top - bottom
  const mid = (top + bottom) / 2

  // Continuous heat exchangers, wound around the column rather than floating
  // beside it. Three strands so the winding reads as a bundle.
  const coils = useDisposed(useMemo(() => {
    const parts = []
    for (let k = 0; k < 3; k++) {
      const a0 = (k / 3) * Math.PI * 2
      const pts = []
      const turns = 26
      for (let s = 0; s <= turns; s++) {
        const p = s / turns
        const a = a0 + p * Math.PI * 9
        const rr = THREE.MathUtils.lerp(0.2, 0.165, p)
        pts.push(new THREE.Vector3(Math.cos(a) * rr, THREE.MathUtils.lerp(top - 0.02, bottom + 0.02, p), Math.sin(a) * rr))
      }
      const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.5)
      parts.push(new THREE.TubeGeometry(curve, 150, 0.011, 6, false))
    }
    const merged = mergeGeometries(parts, false)
    parts.forEach((p) => p.dispose())
    return merged
  }, [top, bottom]))

  // Sintered-silver exchanger blocks at intervals down the column.
  const blocks = useMemo(
    () => Array.from({ length: 4 }, (_, i) => {
      const y = THREE.MathUtils.lerp(top - 0.08, bottom + 0.08, i / 3)
      return [0, y, 0, 0]
    }),
    [top, bottom],
  )

  // Impedance capillaries running the length of the column.
  const capillaries = useMemo(
    () => Array.from({ length: 3 }, (_, i) => {
      const a = (i / 3) * Math.PI * 2 + 0.5
      const [x, , z] = polar(0.105, a)
      return [x, mid, z, a]
    }),
    [mid],
  )

  return (
    <group>
      {/* Outer return line and the concentrated line inside it */}
      <mesh position={[0, mid, 0]} material={M.steel} castShadow>
        <cylinderGeometry args={[0.075, 0.075, h, 24]} />
      </mesh>
      <mesh position={[0, mid, 0]} material={M.copperTube} castShadow>
        <cylinderGeometry args={[0.042, 0.042, h + 0.06, 20]} />
      </mesh>

      <Repeat items={capillaries} material={M.copperTube}>
        <cylinderGeometry args={[0.014, 0.014, h * 0.94, 10]} />
      </Repeat>

      <Repeat items={blocks} material={M.copper}>
        <cylinderGeometry args={[0.115, 0.115, 0.05, 24]} />
      </Repeat>

      {coils && <mesh geometry={coils} material={M.copperTube} castShadow />}
    </group>
  )
}

// ── Pulse tube: the two-stage mechanical cooler bolted off to one side ──
// Where the flex line to the compressor terminates, in plan. Its yaw orients
// the closing flange so the fitting faces along the run rather than across it.
const FLEX_END = { x: 0.86, z: -0.62 }
const FLEX_YAW = -Math.atan2(FLEX_END.z, FLEX_END.x)

export function PulseTube() {
  const top = STAGES[TOP].y
  const fourK = STAGES[2].y
  const [px, , pz] = polar(PULSE_TUBE.r, PULSE_TUBE.a)

  // Flex line to the compressor. It used to run 2.4 units clear of the head,
  // which read as a pipe wandering off the edge of the frame and pulled the
  // eye away from the stack. Kept to a short, tight loop that still says
  // "this connects to something outside", then terminated in a flange rather
  // than an open tube end.
  const flex = useDisposed(useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, top + 0.36, 0),
      new THREE.Vector3(0.26, top + 0.56, -0.16),
      new THREE.Vector3(0.62, top + 0.5, -0.44),
      new THREE.Vector3(FLEX_END.x, top + 0.3, FLEX_END.z),
    ])
    // 24 radial segments: at this tube radius the old 10 showed facets as soon
    // as the scene could be zoomed into.
    return new THREE.TubeGeometry(curve, 72, 0.055, 24, false)
  }, [top]))

  const headBolts = useMemo(
    () => Array.from({ length: 12 }, (_, i) => {
      const a = (i / 12) * Math.PI * 2
      const [x, , z] = polar(0.25, a)
      return [x, top + 0.45, z, a]
    }),
    [top],
  )

  // Heat stations clamp the cooler to the 50 K and 4 K plates. Sized to stay
  // inside the plate they land on.
  const stations = [
    { y: STAGES[1].y, r: 0.2 },
    { y: fourK, r: 0.15 },
  ]

  return (
    <group position={[px, 0, pz]}>
      <mesh position={[0, top + 0.24, 0]} material={M.black} castShadow>
        <cylinderGeometry args={[0.3, 0.3, 0.38, 32]} />
      </mesh>
      <mesh position={[0, top + 0.44, 0]} material={M.alu} castShadow>
        <cylinderGeometry args={[0.31, 0.31, 0.04, 32]} />
      </mesh>
      <Repeat items={headBolts} material={M.steel}>
        <cylinderGeometry args={[0.018, 0.018, 0.05, 6]} />
      </Repeat>

      {flex && <mesh geometry={flex} material={M.steelDark} castShadow />}
      {/* Terminating flange, so the line ends at a fitting instead of in mid-air */}
      <mesh
        position={[FLEX_END.x, top + 0.3, FLEX_END.z]}
        rotation={[0, FLEX_YAW, Math.PI / 2]}
        material={M.alu}
        castShadow
      >
        <cylinderGeometry args={[0.085, 0.085, 0.05, 20]} />
      </mesh>

      <mesh position={[0, (top + STAGES[1].y) / 2, 0]} material={M.alu} castShadow>
        <cylinderGeometry args={[0.16, 0.13, top - STAGES[1].y, 24]} />
      </mesh>
      <mesh position={[0, (STAGES[1].y + fourK) / 2, 0]} material={M.alu} castShadow>
        <cylinderGeometry args={[0.1, 0.085, STAGES[1].y - fourK, 20]} />
      </mesh>

      {stations.map((s) => (
        <mesh key={s.y} position={[0, s.y, 0]} material={M.copper} castShadow>
          <cylinderGeometry args={[s.r, s.r, 0.1, 24]} />
        </mesh>
      ))}
    </group>
  )
}

// ── Still pumping line ──
// The widest pipe in a real machine: it carries evaporated helium-3 up and out.
export function StillLine() {
  const top = STAGES[TOP].y
  const still = STAGES[3].y
  const [x, , z] = polar(STILL_LINE.r, STILL_LINE.a)

  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, (top + still) / 2, 0]} material={M.steel} castShadow>
        <cylinderGeometry args={[0.085, 0.085, top - still, 20]} />
      </mesh>
      {/* Heat-station clamps where it passes each plate */}
      {STAGES.slice(1, 4).map((s) => (
        <mesh key={s.id} position={[0, s.y, 0]} material={M.copper} castShadow>
          <cylinderGeometry args={[0.12, 0.12, 0.075, 20]} />
        </mesh>
      ))}
      {/* KF flange where the pumping line leaves the fridge */}
      <mesh position={[0, top + 0.14, 0]} material={M.alu} castShadow>
        <cylinderGeometry args={[0.13, 0.13, 0.05, 20]} />
      </mesh>
      <mesh position={[0, top + 0.19, 0]} rotation={[-Math.PI / 2, 0, 0]} material={M.steelDark}>
        <torusGeometry args={[0.13, 0.014, 6, 24]} />
      </mesh>
    </group>
  )
}

// ── Condensing and circulation lines ──
// Thin cryogenic tubing running from the top flange down to the dilution unit,
// heat-stationed at every plate on the way — the plumbing that makes the
// column's helium-3 actually arrive.
export function CirculationLines() {
  const geometry = useDisposed(useMemo(() => {
    const parts = []
    for (let k = 0; k < 2; k++) {
      const a0 = 0.9 + k * 0.34
      const pts = []
      STAGES.forEach((s, i) => {
        const rr = THREE.MathUtils.lerp(0.62, 0.2, i / (STAGES.length - 1))
        pts.push(new THREE.Vector3(Math.cos(a0) * rr, plateTopY(i) + 0.02, Math.sin(a0) * rr))
        if (i < STAGES.length - 1) {
          const nrr = THREE.MathUtils.lerp(0.62, 0.2, (i + 1) / (STAGES.length - 1))
          pts.push(new THREE.Vector3(
            Math.cos(a0 + 0.12) * ((rr + nrr) / 2 + 0.03),
            (STAGES[i].y + STAGES[i + 1].y) / 2,
            Math.sin(a0 + 0.12) * ((rr + nrr) / 2 + 0.03),
          ))
        }
      })
      const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.5)
      parts.push(new THREE.TubeGeometry(curve, 160, 0.016, 8, false))
    }
    const merged = mergeGeometries(parts, false)
    parts.forEach((p) => p.dispose())
    return merged
  }, []))

  // Thermal anchor blocks where the tubing crosses each plate.
  const anchors = useMemo(() => {
    const out = []
    for (let k = 0; k < 2; k++) {
      const a0 = 0.9 + k * 0.34
      STAGES.forEach((s, i) => {
        const rr = THREE.MathUtils.lerp(0.62, 0.2, i / (STAGES.length - 1))
        const [x, , z] = polar(rr, a0)
        out.push([x, plateTopY(i) + 0.03, z, a0])
      })
    }
    return out
  }, [])

  return (
    <>
      {geometry && <mesh geometry={geometry} material={M.copperTube} castShadow />}
      <Repeat items={anchors} material={M.copper}>
        <boxGeometry args={[0.07, 0.05, 0.05]} />
      </Repeat>
    </>
  )
}
