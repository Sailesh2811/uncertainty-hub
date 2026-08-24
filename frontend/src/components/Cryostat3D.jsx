import { useRef, useMemo, useState, useEffect, Suspense } from 'react'
import { Canvas, useFrame, useThree, extend } from '@react-three/fiber'
import * as THREE from 'three'
// Pulled straight from three's own examples rather than drei: this scene needs
// exactly one control and one environment, and drei's stack costs more than
// the whole rest of the page.
import { OrbitControls as OrbitControlsImpl } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { Plus, Minus, Maximize2 } from 'lucide-react'
import { STAGES } from '../lib/cryostatStages'
import { STILL_CAN, MXC_CAN, BUNDLES, COAX_PER_BUNDLE } from './cryostat/layout'
import { loomCurve } from './cryostat/routing'
import { Plate, Columns } from './cryostat/Structure'
import {
  Vessel, DilutionColumn, PulseTube, StillLine, CirculationLines,
} from './cryostat/Cryogenics'
import {
  CoaxHarness, DCLooms, CableClamps, Attenuators, Filters, Amplifiers,
  ControlModules, Feedthroughs, VacuumPorts, ProcessorDrops,
} from './cryostat/Wiring'
import QPU from './cryostat/QPU'

/**
 * Cryostat3D — a dilution refrigerator, the machine a superconducting quantum
 * computer actually lives inside.
 *
 * This is not decoration. The six plates are the real cooling stages, at their
 * real temperatures, and the component is driven by an `active` index so the
 * page can walk a reader down the stack from room temperature to the mixing
 * chamber. Descending the fridge is the page's opening argument: quantum
 * behaviour does not survive at 300 K, and everything below is what it costs
 * to keep it alive.
 *
 * The parts live in ./cryostat. Geometry comes from ./cryostat/layout — no
 * part file should contain a bare coordinate.
 *
 * Colour, deliberately, breaks the site palette rule in this one figure.
 * Everywhere else hue carries state; here it carries *material*, because that
 * is what makes the object legible as a machine. Cyan stays reserved: it marks
 * temperature and the active stage, and nothing else emits it.
 */

// ── Orbit controls, wired directly to three's implementation ──
extend({ OrbitControlsImpl })

function Controls({ apiRef, wheel }) {
  const { camera, gl, invalidate } = useThree()
  const ref = useRef()

  useEffect(() => {
    const c = ref.current
    if (!c) return undefined
    c.addEventListener('change', invalidate)
    // A tiny imperative handle, so the overlay buttons can dolly without the
    // caller needing to know anything about three.
    apiRef.current = {
      zoom(factor) {
        const offset = camera.position.clone().sub(c.target)
        const d = THREE.MathUtils.clamp(offset.length() * factor, c.minDistance, c.maxDistance)
        camera.position.copy(c.target).add(offset.setLength(d))
        c.update()
        invalidate()
      },
      reset() {
        c.reset()
        invalidate()
      },
    }
    return () => {
      c.removeEventListener('change', invalidate)
      apiRef.current = null
    }
  }, [camera, invalidate, apiRef])

  useFrame(() => ref.current?.update())

  return (
    <orbitControlsImpl
      ref={ref}
      args={[camera, gl.domElement]}
      // Wheel zoom is gated by the page: the section is scroll-driven, so the
      // scene only takes the wheel once the reader has actually grabbed it.
      enableZoom={wheel}
      enablePan
      screenSpacePanning
      enableDamping
      dampingFactor={0.08}
      minDistance={2.4}
      maxDistance={22}
      minPolarAngle={Math.PI * 0.06}
      maxPolarAngle={Math.PI * 0.78}
      rotateSpeed={0.6}
      zoomSpeed={0.8}
      panSpeed={0.6}
    />
  )
}

// ── Environment map ──
// Metals need something to reflect. RoomEnvironment is a handful of emissive
// boxes rendered once into a PMREM cube — no texture download, and it is the
// difference between "gold" and "black". Attached declaratively rather than
// assigned onto `scene`: the root of an r3f tree *is* the scene.
function Env() {
  const gl = useThree((s) => s.gl)

  const texture = useMemo(() => {
    const pmrem = new THREE.PMREMGenerator(gl)
    const target = pmrem.fromScene(new RoomEnvironment(), 0.04)
    pmrem.dispose()
    return target.texture
  }, [gl])

  useEffect(() => () => texture.dispose(), [texture])

  return <primitive attach="environment" object={texture} />
}

// ── Control pulses travelling down the stack toward the chip ──
// They ride the actual coax curves. Previously they followed an invented
// spiral, which sent them clipping through every plate on the way down —
// the one moving thing in the scene, disobeying its geometry.
function Pulses({ reduced }) {
  const group = useRef()

  const paths = useMemo(
    () => Array.from({ length: BUNDLES }, (_, b) => ({
      curve: loomCurve(b, b % COAX_PER_BUNDLE),
      offset: b / BUNDLES,
    })),
    [],
  )

  useFrame(({ clock }) => {
    if (reduced || !group.current) return
    const t = clock.getElapsedTime()
    group.current.children.forEach((m, i) => {
      const p = (t * 0.22 + paths[i].offset) % 1
      paths[i].curve.getPointAt(p, m.position)
      m.material.opacity = Math.sin(p * Math.PI) * 0.55
    })
  })

  if (reduced) return null

  return (
    <group ref={group}>
      {paths.map((_, i) => (
        <mesh key={i}>
          <sphereGeometry args={[0.026, 12, 12]} />
          <meshBasicMaterial color="#CFDAE3" transparent opacity={0.5} toneMapped={false} />
        </mesh>
      ))}
    </group>
  )
}

// ── Scene root: holds rotation and the whole assembly ──
function Assembly({ active, reduced, spin }) {
  const root = useRef()

  useFrame((_, dt) => {
    if (!root.current) return
    if (!reduced && spin) root.current.rotation.y += dt * 0.09
    // Ease the stack vertically so the active stage rises toward eye level.
    const focus = STAGES[active]?.y ?? 0
    root.current.position.y = THREE.MathUtils.damp(root.current.position.y, -focus * 0.28, 3, dt)
  })

  return (
    <group ref={root}>
      {/* Structure */}
      <Columns />
      {STAGES.map((s, i) => (
        <Plate key={s.id} stage={s} index={i} active={i === active} />
      ))}

      {/* Cryogenics */}
      <PulseTube />
      <StillLine />
      <CirculationLines />
      <Vessel spec={STILL_CAN} cold={0.55} ribs={2} />
      <DilutionColumn />
      <Vessel spec={MXC_CAN} cold={0.95} ribs={3} />

      {/* Wiring and electronics */}
      <Feedthroughs />
      <VacuumPorts />
      <CoaxHarness />
      <DCLooms />
      <CableClamps />
      <Attenuators />
      <Filters />
      <Amplifiers />
      <ControlModules />
      <ProcessorDrops />

      <QPU active={active === STAGES.length - 1} />
      <Pulses reduced={reduced} />
    </group>
  )
}

export default function Cryostat3D({ active = 0, interactive = true }) {
  const [reduced, setReduced] = useState(false)
  const [spin, setSpin] = useState(true)
  const [ready, setReady] = useState(false)
  // The section is scroll-driven, so the wheel belongs to the page until the
  // reader deliberately grabs the scene — then it belongs to the camera.
  const [engaged, setEngaged] = useState(false)
  // The whole metal scene is expensive to draw. It sits in a sticky viewport
  // inside a tall section, so once the reader scrolls past it the canvas would
  // otherwise keep rendering every frame, unseen — pure wasted GPU and battery.
  // We gate the render loop on visibility and freeze it when off-screen.
  const [onScreen, setOnScreen] = useState(true)
  const stageRef = useRef(null)
  const api = useRef(null)

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    if (!mq) return undefined
    const apply = () => setReduced(mq.matches)
    apply()
    mq.addEventListener?.('change', apply)
    return () => mq.removeEventListener?.('change', apply)
  }, [])

  useEffect(() => {
    const el = stageRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return undefined
    // A little margin so the scene is already live by the time it scrolls in.
    const io = new IntersectionObserver(
      ([entry]) => setOnScreen(entry.isIntersecting),
      { rootMargin: '200px 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const grab = () => {
    setSpin(false)
    setEngaged(true)
  }

  return (
    <div ref={stageRef} className="cryo-stage" onPointerDown={grab} onPointerLeave={() => setEngaged(false)}>
      {!ready && (
        <div className="cryo-loading">
          <span className="cryo-loading-bar" />
          Cooling down
        </div>
      )}
      <Canvas
        onCreated={() => setReady(true)}
        // Freeze the loop entirely when scrolled out of view; run it normally
        // while on screen (the scene has continuous motion — spin and pulses —
        // so on-screen it genuinely needs every frame).
        frameloop={onScreen ? 'always' : 'never'}
        shadows
        dpr={[1, 2]}
        camera={{ position: [7.4, 3.8, 7.4], fov: 36 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      >
        <Suspense fallback={null}>
          <Env />

          {/* Deliberately cool, low-key lighting — an instrument in a dark lab,
              not a product render on a white sweep. */}
          <ambientLight intensity={0.25} />
          <directionalLight
            position={[6, 9, 5]}
            intensity={1.8}
            color="#D6D4CE"
            castShadow
            // 2048 over a 12-unit frustum is ~170 texels/unit. At 1024 a
            // 0.021 bolt was sub-texel, so every fastener cast mush — which
            // did not matter before the scene could be zoomed into.
            shadow-mapSize={[2048, 2048]}
            shadow-camera-near={1}
            shadow-camera-far={26}
            shadow-camera-left={-6}
            shadow-camera-right={6}
            shadow-camera-top={6}
            shadow-camera-bottom={-6}
            shadow-bias={-0.0012}
          />
          <directionalLight position={[-7, 3, -6]} intensity={0.55} color="#A8A49C" />
          <pointLight position={[-4, 2, -3]} intensity={1.1} color="#6E8698" distance={16} />
          <pointLight position={[3, -3, 2]} intensity={0.6} color="#B4C6D4" distance={12} />

          <Assembly active={active} reduced={reduced} spin={spin} />

          {interactive && <Controls apiRef={api} wheel={engaged} />}
        </Suspense>
      </Canvas>

      {interactive && (
        <div className="cryo-zoom" role="group" aria-label="Zoom the refrigerator">
          <button type="button" onClick={() => { grab(); api.current?.zoom(0.72) }} aria-label="Zoom in">
            <Plus size={14} />
          </button>
          <button type="button" onClick={() => { grab(); api.current?.zoom(1.38) }} aria-label="Zoom out">
            <Minus size={14} />
          </button>
          <button type="button" onClick={() => { setSpin(false); api.current?.reset() }} aria-label="Reset view">
            <Maximize2 size={13} />
          </button>
        </div>
      )}
    </div>
  )
}
