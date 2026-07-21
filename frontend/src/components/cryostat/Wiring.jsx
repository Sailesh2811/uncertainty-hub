import { useMemo, useEffect } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { STAGES } from '../../lib/cryostatStages'
import { M } from './materials'
import Repeat from './Repeat'
import {
  TOP, MXC, plateTopY, plateBottomY, polar, radialYaw,
  BUNDLES, COAX_PER_BUNDLE, DC_PER_BUNDLE, LANES_PER_BUNDLE,
  bundleAngle, cableR, laneOffset, BUNDLE_HALF_WIDTH,
  UNDER_PLATE, underPlateBottom, PUMP_ELBOW, VAC_PORTS,
  QPU_Y, SMA_R, SMA_COUNT, SMA_TOP,
} from './layout'
import { gapPoints } from './routing'

/**
 * Cable management.
 *
 * The routing rule, which is what makes this read as engineered rather than
 * as spaghetti: within a gap, a line drops *vertically* at the radius of the
 * plate below it. All the inward movement happens in a short radial jog across
 * the plate top, under a clamp. Real looms look like this because it is the
 * only way to anchor a cable thermally — the clamp needs a flat run of cable
 * pressed against the plate, which a diagonal cannot give you.
 *
 * Lane numbering is shared across every line type. Coax take 0..COAX-1 and DC
 * pairs take the rest, all measured against LANES_PER_BUNDLE. Numbering them
 * separately is what previously ran the outermost coax straight through the
 * first DC pair for the entire height of the machine.
 */

/**
 * Jacket material for the gap below stage `i`.
 *
 * The switch to superconductor happens at 4 K, not below the still: NbTi's
 * critical temperature is about 9 K, so the 4 K → 800 mK run is already
 * superconducting. The lesson copy on this page says as much.
 */
function jacketFor(i) {
  if (i <= 0) return 'cu'
  if (i <= 1) return 'cuni'
  return 'nbti'
}

// ── Microwave coax harness ──
// Copper down to 50 K where heat load matters more than loss, cupronickel
// through 4 K for its poor thermal conductivity, superconducting NbTi below
// that. Merged per material, so three draw calls for the whole harness — which
// is why line count is nearly free here.
export function CoaxHarness() {
  const { meshes, dispose } = useMemo(() => {
    const buckets = { cu: [], cuni: [], nbti: [] }

    for (let b = 0; b < BUNDLES; b++) {
      for (let n = 0; n < COAX_PER_BUNDLE; n++) {
        for (let i = 0; i < STAGES.length - 1; i++) {
          const curve = new THREE.CatmullRomCurve3(
            gapPoints(b, n, i), false, 'centripetal', 0.5,
          )
          buckets[jacketFor(i)].push(new THREE.TubeGeometry(curve, 36, 0.0095, 6, false))
        }
      }
    }

    const out = []
    const made = []
    Object.entries(buckets).forEach(([k, geos]) => {
      const merged = mergeGeometries(geos, false)
      geos.forEach((g) => g.dispose())
      if (!merged) return
      made.push(merged)
      out.push({
        key: k,
        geometry: merged,
        material: k === 'cu' ? M.coaxCu : k === 'cuni' ? M.coaxCuNi : M.coaxNbTi,
      })
    })
    return { meshes: out, dispose: () => made.forEach((g) => g.dispose()) }
  }, [])

  useEffect(() => dispose, [dispose])

  return meshes.map((t) => <mesh key={t.key} geometry={t.geometry} material={t.material} castShadow />)
}

// ── DC wiring looms ──
// Twisted pairs for bias, flux and thermometry. Thinner than the coax, enamel
// rather than metal jacket, and wound so they read as pairs at a glance.
export function DCLooms() {
  const geometry = useMemo(() => {
    const parts = []
    for (let b = 0; b < BUNDLES; b++) {
      for (let p = 0; p < DC_PER_BUNDLE; p++) {
        for (let strand = 0; strand < 2; strand++) {
          for (let i = 0; i < STAGES.length - 1; i++) {
            const lane = COAX_PER_BUNDLE + p
            const rTop = cableR(i)
            const rBot = cableR(i + 1)
            const a = bundleAngle(b)
            const off = laneOffset(lane)
            const yTop = plateTopY(i) + 0.02
            const yBot = plateTopY(i + 1) + 0.02

            // Twist: the pair braids around its own axis on the way down.
            const pts = []
            const steps = 14
            for (let s = 0; s <= steps; s++) {
              const t = s / steps
              const y = THREE.MathUtils.lerp(yTop, yBot, t)
              const radius = THREE.MathUtils.lerp(rTop, rBot, Math.min(1, t * 4))
              const phase = t * Math.PI * 7 + strand * Math.PI
              const twist = Math.cos(phase) * 0.009
              const lift = Math.sin(phase) * 0.009
              const o = off + twist
              pts.push(new THREE.Vector3(
                Math.cos(a) * (radius + lift) + Math.cos(a + Math.PI / 2) * o,
                y,
                Math.sin(a) * (radius + lift) + Math.sin(a + Math.PI / 2) * o,
              ))
            }
            const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.5)
            parts.push(new THREE.TubeGeometry(curve, 40, 0.004, 5, false))
          }
        }
      }
    }
    const merged = mergeGeometries(parts, false)
    parts.forEach((p) => p.dispose())
    return merged
  }, [])

  useEffect(() => () => geometry?.dispose(), [geometry])

  if (!geometry) return null
  return <mesh geometry={geometry} material={M.enamel} castShadow />
}

// ── Clamps and thermal anchors ──
// Every bundle is clamped and thermally anchored at every stage. This is not
// decoration: a control line that is not heat-sunk at each plate carries room
// temperature straight down to the qubits.
export function CableClamps() {
  const { bodies, bars, bolts } = useMemo(() => {
    const bodyList = []
    const barList = []
    const boltList = []

    for (let b = 0; b < BUNDLES; b++) {
      const a = bundleAngle(b)
      const yaw = radialYaw(a)
      STAGES.forEach((s, i) => {
        const r = (cableR(i) + cableR(Math.min(i + 1, MXC))) / 2
        const [x, , z] = polar(r, a)
        // Copper anchor bar pressed down onto the loom.
        barList.push([x, plateTopY(i) + 0.045, z, yaw])
        // Clamp saddle underneath it.
        bodyList.push([x, plateTopY(i) + 0.012, z, yaw])
        // Two bolts, clear of the widest lane in the bundle.
        for (const side of [-1, 1]) {
          const off = (BUNDLE_HALF_WIDTH + 0.03) * side
          boltList.push([
            x + Math.cos(a + Math.PI / 2) * off,
            plateTopY(i) + 0.02,
            z + Math.sin(a + Math.PI / 2) * off,
            yaw,
          ])
        }
      })
    }
    return { bodies: bodyList, bars: barList, bolts: boltList }
  }, [])

  const span = BUNDLE_HALF_WIDTH * 2 + 0.04

  return (
    <>
      {/* Authored [radial, vertical, tangential] — see radialYaw in ./layout */}
      <Repeat items={bodies} material={M.alu}>
        <boxGeometry args={[0.1, 0.024, span]} />
      </Repeat>
      <Repeat items={bars} material={M.copper}>
        <boxGeometry args={[0.085, 0.03, span - 0.02]} />
      </Repeat>
      <Repeat items={bolts} material={M.boltBrass}>
        <cylinderGeometry args={[0.012, 0.012, 0.07, 6]} />
      </Repeat>
    </>
  )
}

/**
 * Hardware hung under a plate, on the cable lanes.
 *
 * Every consumer reads its depth and height from the UNDER_PLATE manifest in
 * ./layout, and the check script asserts that no two entries sharing a stage
 * overlap in y. Hand-placing these is how the filters ended up swallowing the
 * attenuators whole.
 */
function underPlate(part) {
  const out = []
  for (const stage of part.stages) {
    for (let b = 0; b < BUNDLES; b++) {
      const a = bundleAngle(b)
      const [x, , z] = polar(cableR(stage), a)
      out.push([x, plateBottomY(stage) - part.depth, z, radialYaw(a)])
    }
  }
  return out
}

// ── Attenuators ──
// Brass bodies with gold-plated SMA nuts, hung from the underside of every
// cold plate — where the line dropping through at that same angle meets them.
export function Attenuators() {
  const { bodies, nuts, mxcBodies, mxcNuts } = useMemo(() => {
    const part = UNDER_PLATE.attenuator
    const b = underPlate(part)
    const n = b.flatMap((p) => [
      [p[0], p[1] + part.h / 2, p[2], p[3]],
      [p[0], p[1] - part.h / 2, p[2], p[3]],
    ])
    const mp = UNDER_PLATE.mxcAttenuator
    const mb = underPlate(mp)
    const mn = mb.flatMap((p) => [
      [p[0], p[1] + mp.h / 2, p[2], p[3]],
      [p[0], p[1] - mp.h / 2, p[2], p[3]],
    ])
    return { bodies: b, nuts: n, mxcBodies: mb, mxcNuts: mn }
  }, [])

  return (
    <>
      <Repeat items={bodies} material={M.brass}>
        <cylinderGeometry args={[0.027, 0.027, UNDER_PLATE.attenuator.h, 8]} />
      </Repeat>
      <Repeat items={nuts} material={M.boltGold}>
        <cylinderGeometry args={[0.032, 0.032, 0.022, 6]} />
      </Repeat>

      {/* The mixing-chamber attenuator is the biggest in the chain: it is the
          last thing between the qubits and everything warmer. */}
      <Repeat items={mxcBodies} material={M.brass}>
        <cylinderGeometry args={[0.037, 0.037, UNDER_PLATE.mxcAttenuator.h, 8]} />
      </Repeat>
      <Repeat items={mxcNuts} material={M.boltGold}>
        <cylinderGeometry args={[0.042, 0.042, 0.024, 6]} />
      </Repeat>
    </>
  )
}

// ── Low-pass filters at the cold plate ──
// The last thing a control line passes before it reaches the processor.
export function Filters() {
  const cans = useMemo(() => underPlate(UNDER_PLATE.filter), [])
  const caps = useMemo(
    () => cans.map((p) => [p[0], p[1] + UNDER_PLATE.filter.h / 2, p[2], p[3]]),
    [cans],
  )

  return (
    <>
      <Repeat items={cans} material={M.alu}>
        <cylinderGeometry args={[0.05, 0.05, UNDER_PLATE.filter.h, 16]} />
      </Repeat>
      <Repeat items={caps} material={M.boltGold}>
        <cylinderGeometry args={[0.056, 0.056, 0.024, 16]} />
      </Repeat>
    </>
  )
}

// ── Cryogenic amplifiers at 4 K ──
// HEMT amplifier cans are the reason readout works at all: they lift a signal
// of a few photons before it ever meets a room-temperature instrument. Placed
// on the cable lanes, because an amplifier that is not inline with the harness
// it amplifies is just a prop.
export function Amplifiers() {
  const part = UNDER_PLATE.amplifier
  const cans = useMemo(() => underPlate(part), [part])
  const caps = useMemo(() => cans.map((p) => [p[0], p[1] + part.h / 2, p[2], p[3]]), [cans, part])
  const tails = useMemo(() => cans.map((p) => [p[0], p[1] - part.h / 2, p[2], p[3]]), [cans, part])

  return (
    <>
      <Repeat items={cans} material={M.gold}>
        <cylinderGeometry args={[0.075, 0.075, part.h, 20]} />
      </Repeat>
      <Repeat items={caps} material={M.boltSteel}>
        <cylinderGeometry args={[0.085, 0.085, 0.03, 20]} />
      </Repeat>
      <Repeat items={tails} material={M.boltBrass}>
        <cylinderGeometry args={[0.022, 0.022, 0.05, 8]} />
      </Repeat>
    </>
  )
}

// ── Control modules on the intermediate stages ──
// Instrument enclosures bolted flat to the 50 K and 4 K plates: bias boards,
// multiplexers, thermometry readout.
export function ControlModules() {
  const { boxes, faces, feet } = useMemo(() => {
    const boxList = []
    const faceList = []
    const footList = []
    for (const i of [1, 2]) {
      for (let k = 0; k < 3; k++) {
        // Offset onto the free lanes between the cable bundles.
        const a = (k / 3) * Math.PI * 2 + (75 * Math.PI) / 180
        const yaw = radialYaw(a)
        const [x, , z] = polar(STAGES[i].r * 0.62, a)
        boxList.push([x, plateTopY(i) + 0.075, z, yaw])
        faceList.push([x + Math.cos(a) * 0.061, plateTopY(i) + 0.075, z + Math.sin(a) * 0.061, yaw])

        // Four feet at the corners of the housing footprint. The old loop
        // pushed the same point twice and produced two, coincident.
        for (const radial of [-0.05, 0.05]) {
          for (const tangential of [-0.11, 0.11]) {
            footList.push([
              x + Math.cos(a) * radial + Math.cos(a + Math.PI / 2) * tangential,
              plateTopY(i) + 0.015,
              z + Math.sin(a) * radial + Math.sin(a + Math.PI / 2) * tangential,
              yaw,
            ])
          }
        }
      }
    }
    return { boxes: boxList, faces: faceList, feet: footList }
  }, [])

  return (
    <>
      <Repeat items={boxes} material={M.matteBlack}>
        <boxGeometry args={[0.12, 0.13, 0.26]} />
      </Repeat>
      {/* Brushed front panel, so the module has a face */}
      <Repeat items={faces} material={M.alu}>
        <boxGeometry args={[0.012, 0.12, 0.24]} />
      </Repeat>
      <Repeat items={feet} material={M.boltSteel}>
        <cylinderGeometry args={[0.011, 0.011, 0.05, 6]} />
      </Repeat>
    </>
  )
}

// ── Room-temperature feedthroughs on the top flange ──
// Where every line in the machine crosses the vacuum boundary. Hex plates
// carrying rows of SMA bulkheads, plus the DC connector blocks.
export function Feedthroughs() {
  const { plates, sma, dc } = useMemo(() => {
    const plateList = []
    const smaList = []
    const dcList = []
    const y = plateTopY(TOP)

    for (let b = 0; b < BUNDLES; b++) {
      const a = bundleAngle(b)
      const yaw = radialYaw(a)
      const [x, , z] = polar(cableR(TOP), a)
      plateList.push([x, y + 0.025, z, yaw])

      // Enough bulkheads to terminate the lines actually in the bundle.
      const cols = Math.ceil(COAX_PER_BUNDLE / 2)
      for (let row = 0; row < 2; row++) {
        for (let col = 0; col < cols; col++) {
          const u = (col - (cols - 1) / 2) * 0.062
          const v = (row - 0.5) * 0.062
          smaList.push([
            x + Math.cos(a + Math.PI / 2) * u + Math.cos(a) * v,
            y + 0.075,
            z + Math.sin(a + Math.PI / 2) * u + Math.sin(a) * v,
            yaw,
          ])
        }
      }
      dcList.push([x + Math.cos(a) * 0.17, y + 0.055, z + Math.sin(a) * 0.17, yaw])
    }
    return { plates: plateList, sma: smaList, dc: dcList }
  }, [])

  return (
    <>
      <Repeat items={plates} material={M.steel}>
        <cylinderGeometry args={[0.19, 0.19, 0.05, 6]} />
      </Repeat>
      <Repeat items={sma} material={M.boltGold}>
        <cylinderGeometry args={[0.021, 0.021, 0.1, 6]} />
      </Repeat>
      <Repeat items={dc} material={M.boltBlack}>
        <boxGeometry args={[0.09, 0.11, 0.14]} />
      </Repeat>
    </>
  )
}

// ── Vacuum ports and the pumping connection on the top flange ──
export function VacuumPorts() {
  const y = plateTopY(TOP)
  const [ex, , ez] = polar(PUMP_ELBOW.r, PUMP_ELBOW.a)

  // The pumping line. Its old run reached 1.1 units past the flange — long
  // enough to read as a pipe leaving the frame, and it dominated the top of
  // the machine. Halved, and closed with a KF flange so the shortened run
  // ends at a fitting rather than an open tube mouth.
  const REACH = 0.55
  const dir = useMemo(() => new THREE.Vector3(ex, 0, ez).normalize(), [ex, ez])

  const elbow = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ex, y + 0.02, ez),
      new THREE.Vector3(ex + dir.x * 0.14, y + 0.24, ez + dir.z * 0.14),
      new THREE.Vector3(ex + dir.x * 0.34, y + 0.36, ez + dir.z * 0.36),
      new THREE.Vector3(ex + dir.x * REACH, y + 0.37, ez + dir.z * REACH),
    ])
    // 32 radial segments: this is the fattest tube in the scene, so faceting
    // shows on it before anything else.
    return new THREE.TubeGeometry(curve, 72, 0.1, 32, false)
  }, [ex, ez, y, dir])

  useEffect(() => () => elbow.dispose(), [elbow])

  const ports = useMemo(
    () => VAC_PORTS.map((p) => {
      const [x, , z] = polar(p.r, p.a)
      return [x, y + 0.07, z, radialYaw(p.a)]
    }),
    [y],
  )

  const collars = useMemo(() => ports.map((p) => [p[0], p[1] + 0.055, p[2], p[3]]), [ports])

  return (
    <>
      {/* Pumping line to the external turbo pump */}
      <mesh geometry={elbow} material={M.steel} castShadow />
      {/* KF flange closing the run */}
      <mesh
        position={[ex + dir.x * REACH, y + 0.37, ez + dir.z * REACH]}
        rotation={[0, -Math.atan2(dir.z, dir.x), Math.PI / 2]}
        material={M.boltAlu}
        castShadow
      >
        <cylinderGeometry args={[0.135, 0.135, 0.05, 24]} />
      </mesh>
      <mesh position={[ex, y + 0.04, ez]} material={M.alu} castShadow>
        <cylinderGeometry args={[0.15, 0.15, 0.08, 24]} />
      </mesh>

      {/* KF vacuum ports: gauge, relief, and a spare */}
      <Repeat items={ports} material={M.steel}>
        <cylinderGeometry args={[0.06, 0.06, 0.14, 16]} />
      </Repeat>
      <Repeat items={collars} material={M.boltAlu}>
        <cylinderGeometry args={[0.082, 0.082, 0.03, 16]} />
      </Repeat>
    </>
  )
}

// ── Final drop: mixing chamber plate to the processor package ──
// The lines have to actually arrive somewhere. Without this the harness stops
// at the last plate and the chip sits below it wired to nothing.
export function ProcessorDrops() {
  const geometry = useMemo(() => {
    const parts = []
    // Start below the mixing-chamber attenuator, which is the last component
    // the line passes through.
    const startY = plateBottomY(MXC) - underPlateBottom(UNDER_PLATE.mxcAttenuator) - 0.015

    for (let n = 0; n < SMA_COUNT; n++) {
      const aEnd = (n / SMA_COUNT) * Math.PI * 2
      const bundle = Math.floor((n / SMA_COUNT) * BUNDLES) % BUNDLES
      const aStart = bundleAngle(bundle)
      const start = new THREE.Vector3(
        Math.cos(aStart) * cableR(MXC), startY, Math.sin(aStart) * cableR(MXC),
      )
      const end = new THREE.Vector3(
        Math.cos(aEnd) * SMA_R, QPU_Y + SMA_TOP, Math.sin(aEnd) * SMA_R,
      )
      const mid = start.clone().lerp(end, 0.55)
      mid.y = THREE.MathUtils.lerp(start.y, end.y, 0.45)
      // Bow the midpoint outward, in plan only. Scaling the whole vector also
      // scaled y — which, below the origin, pulled the midpoint *down* to
      // within 0.018 of the endpoint and left the drop sagging flat instead
      // of arcing out around the package.
      mid.x *= 1.12
      mid.z *= 1.12
      const curve = new THREE.CatmullRomCurve3([start, mid, end], false, 'centripetal', 0.5)
      parts.push(new THREE.TubeGeometry(curve, 40, 0.0095, 6, false))
    }
    const merged = mergeGeometries(parts, false)
    parts.forEach((p) => p.dispose())
    return merged
  }, [])

  useEffect(() => () => geometry?.dispose(), [geometry])

  if (!geometry) return null
  return <mesh geometry={geometry} material={M.coaxNbTi} castShadow />
}
