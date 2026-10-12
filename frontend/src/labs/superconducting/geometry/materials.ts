import * as THREE from "three";
import { brushedRoughness, extrusionSlots, perforated } from "./textures";

/**
 * Shared materials for the machine.
 *
 * A dilution refrigerator is mostly four surfaces — gold-plated copper, bare
 * copper, polished aluminium and stainless steel — so one material instance
 * per surface keeps draw calls batched and makes dimming a whole category one
 * tween instead of hundreds.
 *
 * The Anatomy reference forces `metalness = 0` on every material, which is
 * right for tissue and wrong here: without real metalness the plates read as
 * painted plastic rather than plated metal.
 */

export type MaterialKey =
  | "goldCopper"
  | "copper"
  | "aluminium"
  | "steel"
  | "darkSteel"
  | "pcb"
  | "silicon"
  | "niobium"
  | "aluminiumFilm"
  | "sapphire"
  | "oxide"
  | "coax"
  | "rack"
  | "panel"
  | "he3Concentrated"
  | "he3Dilute"
  | "he4Superfluid"
  | "vapour"
  | "sinteredSilver"
  | "g10"
  | "extrusion"
  | "braid"
  | "cabinet"
  | "cabinetDark"
  | "semirigid"
  | "attenuator"
  | "rubber"
  | "rackDoor"
  | "cableJacket";

const DEFS: Record<MaterialKey, THREE.MeshStandardMaterialParameters> = {
  // Gold plating over copper: warm, highly reflective, satin from machining
  // rather than mirror-polished.
  goldCopper: { color: 0xb8860b, metalness: 1, roughness: 0.4, envMapIntensity: 1.15 },
  copper: { color: 0xa85a2c, metalness: 1, roughness: 0.42, envMapIntensity: 1.15 },
  aluminium: { color: 0x8f98a5, metalness: 1, roughness: 0.36, envMapIntensity: 1.05 },
  steel: { color: 0x858d99, metalness: 1, roughness: 0.4, envMapIntensity: 1.0 },
  darkSteel: { color: 0x2f353f, metalness: 0.85, roughness: 0.52, envMapIntensity: 0.75 },
  // Substrate laminate for control/readout boards.
  pcb: { color: 0x1c4736, metalness: 0.1, roughness: 0.7, envMapIntensity: 0.5 },
  // Bare silicon: dark, slightly bluish, quite smooth.
  silicon: { color: 0x232830, metalness: 0.3, roughness: 0.34, envMapIntensity: 0.7 },
  // Patterned superconductor on the chip.
  niobium: { color: 0x7d8ea3, metalness: 1, roughness: 0.42, envMapIntensity: 0.75 },
  aluminiumFilm: { color: 0xa8b3c2, metalness: 1, roughness: 0.38, envMapIntensity: 0.8 },
  // Sapphire is a common alternative chip substrate — pale and translucent.
  sapphire: { color: 0x9fc4d8, metalness: 0.1, roughness: 0.08, envMapIntensity: 1.6 },
  // The junction's amorphous AlOx tunnel barrier.
  oxide: { color: 0x6d5f7a, metalness: 0.2, roughness: 0.55, envMapIntensity: 0.8 },
  coax: { color: 0x736750, metalness: 1, roughness: 0.38, envMapIntensity: 1.0 },
  rack: { color: 0x232932, metalness: 0.6, roughness: 0.6, envMapIntensity: 0.6 },
  panel: { color: 0x333b47, metalness: 0.45, roughness: 0.64, envMapIntensity: 0.55 },

  // The two phases in the mixing chamber.
  //
  // Both are cold and both are helium, so warm-versus-cool would be a lie: the
  // concentrated phase sits on top because it is LESS dense, not because it is
  // hotter, and colouring it warm would invite exactly the wrong reading. They
  // are separated instead by saturation and by how thickly each is populated —
  // near-pure ³He above, reading as dense and solid; 6.6 % ³He below, reading
  // as thin. Both stay clear of the six category colours, which are already
  // spoken for by the annotation markers.
  he3Concentrated: { color: 0x5d4fa8, metalness: 0.1, roughness: 0.3, envMapIntensity: 0.9 },
  he3Dilute: { color: 0x3d8ca8, metalness: 0.1, roughness: 0.25, envMapIntensity: 0.9 },
  // Superfluid ⁴He: the inert background the ³He moves through. Pale almost to
  // the point of absence, which is the physical point — it carries no entropy
  // and does none of the work.
  he4Superfluid: { color: 0x9cc6d4, metalness: 0.05, roughness: 0.15, envMapIntensity: 1.2 },
  vapour: { color: 0xc8b7d8, metalness: 0, roughness: 0.9, envMapIntensity: 0.4 },
  // Sintered silver: a fused powder with an enormous surface area, and matte
  // almost to black in the hand rather than the mirror the word "silver"
  // suggests.
  sinteredSilver: { color: 0x4a4a4e, metalness: 0.55, roughness: 0.88, envMapIntensity: 0.45 },

  // Glass-fibre epoxy, the pale tan support rods that carry the cold stages
  // while conducting almost no heat.
  g10: { color: 0xd9cfa6, metalness: 0, roughness: 0.55, envMapIntensity: 0.6 },
  // Anodised aluminium extrusion for the support frame, with its T-slots.
  extrusion: { color: 0xc4c9d1, metalness: 0.75, roughness: 0.42, envMapIntensity: 0.95 },
  // Braided stainless flex hose, as on every pulse-tube and pumping line.
  braid: { color: 0x9aa1ab, metalness: 0.9, roughness: 0.5, envMapIntensity: 0.9 },
  // Powder-coated cabinet panels for the gas handling system and compressor.
  cabinet: { color: 0xe4e7ec, metalness: 0.1, roughness: 0.55, envMapIntensity: 0.7 },
  cabinetDark: { color: 0x3b4350, metalness: 0.2, roughness: 0.6, envMapIntensity: 0.6 },
  // Semi-rigid coax (CuNi, stainless, NbTi): silvery, thin, and many of them.
  semirigid: { color: 0xb9bec6, metalness: 1, roughness: 0.3, envMapIntensity: 1.0 },
  // Attenuators and filters: gold-plated or brass bodies with SMA ends.
  attenuator: { color: 0xc9a14a, metalness: 1, roughness: 0.32, envMapIntensity: 1.1 },
  rubber: { color: 0x1d2025, metalness: 0, roughness: 0.9, envMapIntensity: 0.3 },
  rackDoor: { color: 0x2a3038, metalness: 0.5, roughness: 0.55, envMapIntensity: 0.6 },
  // Room-temperature cable jackets in the overhead tray.
  cableJacket: { color: 0x3a4250, metalness: 0.05, roughness: 0.7, envMapIntensity: 0.4 },
};

/** Surface detail applied once, when a material is first created. */
function decorate(key: MaterialKey, mat: THREE.MeshStandardMaterial) {
  if (key === "aluminium" || key === "steel" || key === "braid" || key === "semirigid") {
    mat.roughnessMap = brushedRoughness();
    // The map averages about 0.46, and roughness multiplies by it, so the
    // scalar is raised to keep the surface's overall sheen where it was.
    mat.roughness = Math.min(1, mat.roughness * 2.15);
  }
  if (key === "extrusion") {
    mat.map = extrusionSlots();
    mat.roughnessMap = brushedRoughness();
    mat.roughness = Math.min(1, mat.roughness * 2.15);
  }
  if (key === "rackDoor") {
    mat.map = perforated();
  }
}

const registry = new Map<MaterialKey, THREE.MeshStandardMaterial>();

/** Returns the shared instance for a surface. Never mutate it directly —
 *  HighlightController clones per part when it needs to. */
export function material(key: MaterialKey): THREE.MeshStandardMaterial {
  let existing = registry.get(key);
  if (!existing) {
    existing = new THREE.MeshStandardMaterial(DEFS[key]);
    existing.name = key;
    decorate(key, existing);
    // Stages are disposed wholesale when the user ascends. Shared materials
    // must survive that, or the next stage rebuilds against a disposed
    // program. Clones (shields, highlight state) carry no flag and are freed.
    existing.userData.shared = true;
    registry.set(key, existing);
  }
  return existing;
}

/**
 * An unlit, tone-mapping-exempt material for things that emit their own light:
 * signal pulses, energy-level markers, temperature indicators. Not cached —
 * callers usually want an independent colour and opacity.
 */
export function glowMaterial(color: THREE.ColorRepresentation, opacity = 1): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({
    color,
    transparent: opacity < 1,
    opacity,
    toneMapped: false,
    depthWrite: opacity >= 1,
  });
}

/** Releases every shared material. Called only on full teardown. */
export function disposeMaterials() {
  for (const entry of registry.values()) entry.dispose();
  registry.clear();
}
