import { useRef, useMemo, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { TEXTURES } from '../../lib/cryostatTextures'
import { M, COLD_CYAN, ENV_INTENSITY } from './materials'
import Repeat from './Repeat'
import {
  MXC, plateBottomY, polar, radialYaw, QPU_Y,
  BOARD_T, BOARD_TOP, GOLD_TOP, DIE_T, DIE_Y, DIE_TOP,
  SMA_R, SMA_COUNT,
} from './layout'

/**
 * The processor package, at the bottom of the machine.
 *
 * Written as a stack-up: every layer's height derives from the top of the one
 * beneath it, and the cold finger solves for the exact gap between the mixing
 * chamber plate and the carrier board. Hardcoded heights here are what left
 * the die, its qubits and its wire bonds each floating a few thousandths above
 * the thing they are supposed to be sitting on.
 */
export default function QPU({ active }) {
  const dieRef = useRef()
  const glowRef = useRef()

  useFrame(({ clock }, dt) => {
    const t = clock.getElapsedTime()
    if (glowRef.current) {
      const base = active ? 0.2 : 0.05
      glowRef.current.opacity = THREE.MathUtils.damp(
        glowRef.current.opacity, base + Math.sin(t * 1.6) * 0.04, 4, dt,
      )
    }
    if (dieRef.current) {
      dieRef.current.emissiveIntensity = THREE.MathUtils.damp(
        dieRef.current.emissiveIntensity, active ? 0.7 : 0.18, 5, dt,
      )
    }
  })

  // A transmon lattice on the die face, measured from DIE_TOP.
  const { sites, couplers } = useMemo(() => {
    const s = []
    const c = []
    const step = 0.115
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 4; j++) {
        const x = (i - 1.5) * step
        const z = (j - 1.5) * step
        s.push([x, DIE_TOP - 0.001, z, 0])
        if (i < 3) c.push([x + step / 2, DIE_TOP, z, Math.PI / 2])
        if (j < 3) c.push([x, DIE_TOP, z + step / 2, 0])
      }
    }
    return { sites: s, couplers: c }
  }, [])

  // Wire bonds lifting off the die face and landing on the carrier's gold
  // plane — the detail that makes a chip package read as a chip package.
  const bonds = useMemo(() => {
    const parts = []
    for (let k = 0; k < 24; k++) {
      const side = k % 4
      const p = (Math.floor(k / 4) + 0.5) / 6 - 0.5
      const dir = [[1, 0], [-1, 0], [0, 1], [0, -1]][side]
      const tan = [dir[1], dir[0]]
      const a = new THREE.Vector3(
        dir[0] * 0.25 + tan[0] * p * 0.42, DIE_TOP, dir[1] * 0.25 + tan[1] * p * 0.42,
      )
      const b = new THREE.Vector3(
        dir[0] * 0.34 + tan[0] * p * 0.5, GOLD_TOP, dir[1] * 0.34 + tan[1] * p * 0.5,
      )
      const mid = a.clone().lerp(b, 0.5)
      mid.y += 0.03
      parts.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, mid, b]), 12, 0.0026, 4, false))
    }
    const merged = mergeGeometries(parts, false)
    parts.forEach((p) => p.dispose())
    return merged
  }, [])

  useEffect(() => () => bonds?.dispose(), [bonds])

  // Bolted through the board, standing proud of it, inside its half-width.
  const connectors = useMemo(
    () => Array.from({ length: SMA_COUNT }, (_, i) => {
      const a = (i / SMA_COUNT) * Math.PI * 2
      const [x, , z] = polar(SMA_R, a)
      return [x, BOARD_TOP + 0.03, z, radialYaw(a)]
    }),
    [],
  )

  // Board mounting hardware: standoffs at the corners, into the cold finger.
  const standoffs = useMemo(
    () => Array.from({ length: 4 }, (_, i) => {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4
      const [x, , z] = polar(0.3, a)
      return [x, BOARD_TOP + 0.05, z, radialYaw(a)]
    }),
    [],
  )

  // The package hangs off the underside of the mixing-chamber plate, so the
  // cold finger spans exactly that gap: plate bottom down to board top.
  // Local to this group, so it is the plate's absolute height minus the
  // group's own. Adding QPU_DROP here as well double-counted the drop and
  // left the finger stopping a third of a unit short of the plate.
  const fingerTop = plateBottomY(MXC) - QPU_Y
  const fingerH = fingerTop - BOARD_TOP

  return (
    <group position={[0, QPU_Y, 0]}>
      {/* Copper cold finger, with a bolted flange at the plate */}
      <mesh position={[0, BOARD_TOP + fingerH / 2, 0]} material={M.copper} castShadow>
        <cylinderGeometry args={[0.12, 0.16, fingerH, 20]} />
      </mesh>
      <mesh position={[0, fingerTop - 0.02, 0]} material={M.steel} castShadow>
        <cylinderGeometry args={[0.19, 0.19, 0.035, 24]} />
      </mesh>

      {/* Carrier board and its gold ground plane */}
      <mesh castShadow receiveShadow material={M.pcb}>
        <boxGeometry args={[0.86, BOARD_T, 0.86]} />
      </mesh>
      <mesh position={[0, BOARD_TOP + 0.002, 0]} material={M.gold}>
        <boxGeometry args={[0.8, 0.004, 0.8]} />
      </mesh>

      <Repeat items={connectors} material={M.boltGold}>
        <cylinderGeometry args={[0.03, 0.03, 0.09, 8]} />
      </Repeat>
      <Repeat items={standoffs} material={M.boltBrass}>
        <cylinderGeometry args={[0.018, 0.018, 0.07, 6]} />
      </Repeat>

      {/* Silicon die. The emissive map is a drawn lithography mask, so the
          cyan reads as circuitry rather than as a glowing slab. */}
      <mesh position={[0, DIE_Y, 0]} castShadow>
        <boxGeometry args={[0.5, DIE_T, 0.5]} />
        <meshStandardMaterial
          ref={dieRef}
          color="#2B3340"
          emissive={COLD_CYAN}
          // Two views of one canvas: the emissive map is colour and carries
          // an sRGB tag, the roughness map is a linear material property and
          // must not. Sharing one texture gamma-skewed the roughness.
          emissiveMap={TEXTURES.die?.emissive}
          emissiveIntensity={0.18}
          roughnessMap={TEXTURES.die?.linear}
          envMapIntensity={ENV_INTENSITY}
          metalness={0.6}
          roughness={0.28}
        />
      </mesh>

      <Repeat items={sites} material={M.qubit}>
        <cylinderGeometry args={[0.024, 0.024, 0.006, 12]} />
      </Repeat>
      <Repeat items={couplers} material={M.goldDark}>
        <boxGeometry args={[0.055, 0.003, 0.008]} />
      </Repeat>
      {bonds && <mesh geometry={bonds} material={M.gold} />}

      {/* Halo. Additive and non-depth-writing, or a half-opaque cyan disc just
          reads as a grey plate sitting under the chip rather than as light. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]}>
        <circleGeometry args={[0.95, 48]} />
        <meshBasicMaterial
          ref={glowRef}
          color={COLD_CYAN}
          transparent
          opacity={0.08}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      <pointLight position={[0, 0.2, 0]} color="#B4C6D4" intensity={active ? 2.4 : 0.8} distance={3} />
    </group>
  )
}
