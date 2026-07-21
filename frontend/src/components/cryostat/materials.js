import * as THREE from 'three'
import { TEXTURES } from '../../lib/cryostatTextures'

/**
 * Material library for the cryostat.
 *
 * One instance each, shared across every mesh that uses it: several hundred
 * bolts, clamps and connectors would otherwise mean several hundred shader
 * programs. Metalness is high throughout because the scene carries a real
 * environment map — without one, metal renders black.
 *
 * Hue here means *material*, not state. Cyan is reserved: it marks temperature
 * and the active stage, and the only emissive material in this file is the
 * qubit lattice itself.
 */

export const COLD_CYAN = new THREE.Color('#22D3EE')

export const M = {
  // Gold-plated OFHC copper — the cooling plates and the vessels.
  gold: new THREE.MeshStandardMaterial({ color: '#C9A24B', metalness: 1, roughness: 0.32 }),
  goldDark: new THREE.MeshStandardMaterial({ color: '#8C6E32', metalness: 1, roughness: 0.42 }),
  // Bare and plated copper — thermal straps, heat stations, cryogenic tubing.
  copper: new THREE.MeshStandardMaterial({ color: '#B4703C', metalness: 1, roughness: 0.3 }),
  copperTube: new THREE.MeshStandardMaterial({ color: '#A05F33', metalness: 1, roughness: 0.26 }),
  // Stainless — fasteners, struts, flanges, pumping lines.
  steel: new THREE.MeshStandardMaterial({ color: '#9AA3B0', metalness: 1, roughness: 0.28 }),
  steelDark: new THREE.MeshStandardMaterial({ color: '#5C6672', metalness: 0.9, roughness: 0.45 }),
  brass: new THREE.MeshStandardMaterial({ color: '#B08D57', metalness: 1, roughness: 0.35 }),
  // Brushed aluminium — the pulse tube and the instrument enclosures.
  alu: new THREE.MeshStandardMaterial({ color: '#B7BFC9', metalness: 0.95, roughness: 0.22 }),
  // Matte black — thermal shielding and module housings. Deliberately the one
  // non-metal in the set, so shields read as a different class of part.
  matteBlack: new THREE.MeshStandardMaterial({ color: '#1A1D23', metalness: 0.25, roughness: 0.85 }),
  black: new THREE.MeshStandardMaterial({ color: '#23272F', metalness: 0.6, roughness: 0.6 }),
  pcb: new THREE.MeshStandardMaterial({ color: '#14513A', metalness: 0.2, roughness: 0.7 }),
  // PTFE cable jackets and enamel DC wiring.
  ptfe: new THREE.MeshStandardMaterial({ color: '#D8DCE2', metalness: 0.05, roughness: 0.75 }),
  enamel: new THREE.MeshStandardMaterial({ color: '#7A5230', metalness: 0.3, roughness: 0.65 }),
  // Coax jacket materials, in the order a signal meets them going down.
  coaxCu: new THREE.MeshStandardMaterial({ color: '#A9662F', metalness: 1, roughness: 0.38 }),
  coaxCuNi: new THREE.MeshStandardMaterial({ color: '#98A2AE', metalness: 1, roughness: 0.34 }),
  coaxNbTi: new THREE.MeshStandardMaterial({ color: '#7FB6C4', metalness: 1, roughness: 0.3 }),
  // Plates carry lathe-turned surfacing; fittings stay on the isotropic grain.
  plateGold: new THREE.MeshStandardMaterial({ color: '#C9A24B', metalness: 1, roughness: 0.36 }),
  plateSteel: new THREE.MeshStandardMaterial({ color: '#9AA3B0', metalness: 1, roughness: 0.32 }),
  // Fastener-scale duplicates. Same alloys, finer grain: a bolt is a hundredth
  // the size of a plate, so sharing one texture repeat with it puts boulders
  // on the hardware. Names starting `bolt` pick up the fine map below.
  boltSteel: new THREE.MeshStandardMaterial({ color: '#9AA3B0', metalness: 1, roughness: 0.28 }),
  boltSteelDark: new THREE.MeshStandardMaterial({ color: '#5C6672', metalness: 0.9, roughness: 0.45 }),
  boltBrass: new THREE.MeshStandardMaterial({ color: '#B08D57', metalness: 1, roughness: 0.35 }),
  boltGold: new THREE.MeshStandardMaterial({ color: '#C9A24B', metalness: 1, roughness: 0.32 }),
  boltCopper: new THREE.MeshStandardMaterial({ color: '#B4703C', metalness: 1, roughness: 0.3 }),
  boltAlu: new THREE.MeshStandardMaterial({ color: '#B7BFC9', metalness: 0.95, roughness: 0.22 }),
  boltBlack: new THREE.MeshStandardMaterial({ color: '#1A1D23', metalness: 0.25, roughness: 0.85 }),
  // The one emissive material here.
  qubit: new THREE.MeshStandardMaterial({
    color: COLD_CYAN, emissive: COLD_CYAN, emissiveIntensity: 1.2, toneMapped: false,
  }),
}

/**
 * RoomEnvironment is a bright white room. Left at full strength it washes the
 * whole instrument out to showroom chrome; dialled back it just gives the
 * metals something to catch.
 *
 * Exported because materials declared inline in JSX need it too. They were
 * silently defaulting to 1.0 — roughly double everything in this file — which
 * is why the vacuum chamber read as a mirror rather than as glass.
 */
export const ENV_INTENSITY = 0.55

// Surface maps go on here rather than per-mesh: `roughness` multiplies the
// map, so the values above survive as each metal's character while the map
// only adds variation on top.
Object.entries(M).forEach(([name, mat]) => {
  mat.envMapIntensity = ENV_INTENSITY
  if (name === 'qubit') return
  const set = name.startsWith('plate')
    ? TEXTURES.brushed
    : name.startsWith('bolt')
      ? TEXTURES.microFine
      : TEXTURES.micro
  if (!set) return
  mat.normalMap = set.normalMap
  mat.roughnessMap = set.roughnessMap
  mat.normalScale = new THREE.Vector2(0.4, 0.4)
})
