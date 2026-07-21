import { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { STAGES } from '../../lib/cryostatStages'
import { M, COLD_CYAN, ENV_INTENSITY } from './materials'
import Repeat from './Repeat'
import {
  TOP, plateT, plateHalf, plateTopY, plateBottomY, polar, radialYaw,
  STRUTS, strutAngle, strutR,
  PULSE_TUBE, STILL_LINE, COLUMN_R,
} from './layout'

// ── One cooling plate ──
// Gold-plated copper except the top flange, which is stainless. The glowing
// rim is the only part that reads temperature.
export function Plate({ stage, index, active }) {
  const rimRef = useRef()
  const target = useRef(0)
  const isFlange = index === TOP
  const t = plateT(index)
  const top = plateHalf(index)

  useFrame((_, dt) => {
    target.current = THREE.MathUtils.damp(target.current, active ? 1 : 0, 6, dt)
    if (rimRef.current) {
      // Standing glow is deliberately faint now — the machine should read as
      // lit metal, not as a light source. The active stage still lifts hard,
      // because that lift is the page's whole navigation cue.
      rimRef.current.emissiveIntensity = 0.06 + stage.cold * 0.16 + target.current * 1.7
    }
  })

  // Bolt ring at the perimeter, heads standing proud of the top face.
  const bolts = useMemo(() => {
    const n = 16 + index * 4
    return Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2
      const [x, , z] = polar(stage.r - 0.075, a)
      return [x, 0.008, z, a]
    })
  }, [stage.r, index])

  // Penetrations. These used to be six holes at an arbitrary angle that
  // matched nothing: meanwhile the pulse tube, the still line and the
  // dilution column all passed straight through solid plate. Now the plate is
  // bored where things actually cross it, and the decorative lightening holes
  // fill the lanes that are free.
  const ports = useMemo(() => {
    const out = []
    // Real penetrations, collared.
    if (index >= 1 && index <= 2) {
      const [x, , z] = polar(PULSE_TUBE.r, PULSE_TUBE.a)
      out.push([x, 0, z, radialYaw(PULSE_TUBE.a), 0, 0, 2.6])
    }
    if (index >= 1 && index <= 3) {
      const [x, , z] = polar(STILL_LINE.r, STILL_LINE.a)
      out.push([x, 0, z, radialYaw(STILL_LINE.a), 0, 0, 1.9])
    }
    // Lightening holes on the free lanes between struts and looms.
    const n = 6
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + (75 * Math.PI) / 180
      const [x, , z] = polar(stage.r * 0.52, a)
      out.push([x, 0, z, radialYaw(a)])
    }
    return out
  }, [stage.r, index])

  return (
    <group position={[0, stage.y, 0]}>
      <mesh castShadow receiveShadow material={isFlange ? M.plateSteel : M.plateGold}>
        <cylinderGeometry args={[stage.r, stage.r, t, 72]} />
      </mesh>

      {/* Machined step around the edge, straddling the top face so it reads as
          a raised lip rather than a floating disc. */}
      <mesh position={[0, top, 0]} material={isFlange ? M.steelDark : M.goldDark}>
        <cylinderGeometry args={[stage.r * 0.995, stage.r * 0.995, 0.012, 72]} />
      </mesh>

      {/* Concentric machining groove, half-sunk into the top face */}
      <mesh position={[0, top, 0]} rotation={[-Math.PI / 2, 0, 0]} material={isFlange ? M.steelDark : M.goldDark}>
        <torusGeometry args={[stage.r * 0.72, 0.008, 6, 72]} />
      </mesh>

      {/* Temperature rim */}
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[stage.r, 0.014, 8, 96]} />
        <meshStandardMaterial
          ref={rimRef}
          color={COLD_CYAN}
          emissive={COLD_CYAN}
          emissiveIntensity={0.06}
          envMapIntensity={ENV_INTENSITY}
          toneMapped={false}
        />
      </mesh>

      <Repeat items={bolts} material={M.boltSteel}>
        <cylinderGeometry args={[0.021, 0.021, t + 0.022, 6]} />
      </Repeat>

      <Repeat items={ports} material={M.boltSteelDark}>
        <cylinderGeometry args={[0.05, 0.05, t + 0.014, 12]} />
      </Repeat>

      {/* The cold plate is bored for the dilution column */}
      {index === 4 && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} material={M.steelDark}>
          <torusGeometry args={[COLUMN_R + 0.02, 0.016, 8, 32]} />
        </mesh>
      )}
    </group>
  )
}

// ── Structural columns ──
// Every plate hangs off the one above it at six aligned azimuths. Each rod
// gets a collar, a gusset bracket and a bolt pair where it lands, and each
// gap gets a support ring tying the six columns together — which is what
// stops the stack reading as six discs floating in a line.
export function Columns() {
  const { rods, collars, gussets, bolts, rings } = useMemo(() => {
    const rodList = []
    const collarList = []
    const gussetList = []
    const boltList = []
    const ringList = []

    for (let i = 0; i < STAGES.length - 1; i++) {
      const rr = strutR(i)
      const h = STAGES[i].y - STAGES[i + 1].y
      ringList.push({ y: STAGES[i + 1].y + h * 0.5, r: rr, key: i })

      for (let k = 0; k < STRUTS; k++) {
        const a = strutAngle(k)
        const yaw = radialYaw(a)
        const [x, , z] = polar(rr, a)
        // Unit-height geometry scaled to the gap, so all thirty rods are one
        // instanced draw call rather than thirty meshes.
        rodList.push([x, (STAGES[i].y + STAGES[i + 1].y) / 2, z, yaw, 0, 0, [1, h, 1]])

        // Collars butt against the plate faces the rod actually lands on.
        collarList.push(
          [x, plateBottomY(i) - 0.025, z, yaw],
          [x, plateTopY(i + 1) + 0.025, z, yaw],
        )
        // Gusset plates lie in the vertical plane through the rod, so their
        // thin axis points along the tangent.
        gussetList.push(
          [x, plateBottomY(i) - 0.075, z, yaw],
          [x, plateTopY(i + 1) + 0.075, z, yaw],
        )
        // Two bolts per landing, set across the rod axis.
        for (const s of [-1, 1]) {
          const off = 0.045 * s
          const bx = x + Math.cos(a + Math.PI / 2) * off
          const bz = z + Math.sin(a + Math.PI / 2) * off
          boltList.push(
            [bx, STAGES[i].y, bz, yaw],
            [bx, STAGES[i + 1].y, bz, yaw],
          )
        }
      }
    }
    return { rods: rodList, collars: collarList, gussets: gussetList, bolts: boltList, rings: ringList }
  }, [])

  return (
    <>
      <Repeat items={rods} material={M.steel}>
        <cylinderGeometry args={[0.018, 0.018, 1, 10]} />
      </Repeat>
      {rings.map((r) => (
        <mesh key={r.key} position={[0, r.y, 0]} rotation={[-Math.PI / 2, 0, 0]} material={M.steelDark} castShadow>
          <torusGeometry args={[r.r, 0.012, 6, 64]} />
        </mesh>
      ))}
      <Repeat items={collars} material={M.boltSteelDark}>
        <cylinderGeometry args={[0.034, 0.034, 0.05, 6]} />
      </Repeat>
      <Repeat items={gussets} material={M.boltSteelDark}>
        <boxGeometry args={[0.07, 0.1, 0.012]} />
      </Repeat>
      <Repeat items={bolts} material={M.boltBrass}>
        <cylinderGeometry args={[0.013, 0.013, 0.09, 6]} />
      </Repeat>
    </>
  )
}

// ── Radiation shields ──
// Removed. See the note on SHIELDS in layout.js: the cans veiled the stack this
// figure exists to show. Their hanging bolt rings went with them — 72 bolts
// fastening nothing to nothing.

// ── Outer vacuum chamber ──
// Gone entirely, in two passes: first the wall and its top-flange hardware,
// then the base plate, domed rim and bolt circle underneath. The figure shows
// the cold stack and nothing else — the machine hangs from its 300 K flange,
// which is how it actually hangs. OVC_R and OVC_BOTTOM survive in layout.js:
// several clearance checks are still expressed against the envelope the
// chamber used to occupy, whether or not it is drawn.
