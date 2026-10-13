import * as THREE from "three";
import { brushedRoughness, extrusionSlots, opticalTableTop, perforated } from "./textures";

/**
 * Shared materials for the machine.
 *
 * A trapped-ion machine is mostly metal, glass and anodized housings, so one
 * material instance per surface keeps draw calls batched and makes dimming a
 * whole category one tween instead of hundreds.
 *
 * The Anatomy reference forces `metalness = 0` on every material, which is
 * right for tissue and wrong here: without real metalness the chamber and
 * electrodes read as painted plastic rather than machined metal.
 */

export type MaterialKey =
  | "stainless"
  | "steel"
  | "darkSteel"
  | "aluminium"
  | "anodised"
  | "copper"
  | "gold"
  | "ceramic"
  | "glass"
  | "muMetal"
  | "breadboard"
  | "rubber"
  | "cable"
  | "fibre"
  | "pcb"
  | "silicon"
  | "sapphire"
  | "rack"
  | "panel"
  | "electrode"
  | "oven"
  | "jacket"
  | "tableTop"
  | "tableSide"
  | "extrusion"
  | "braid"
  | "cabinet"
  | "cabinetDark"
  | "rackDoor"
  | "cableJacket"
  | "laserHousing"
  | "hardboard"
  | "acrylic"
  | "screenBezel"
  | "quartz"
  | "screen";

const DEFS: Record<MaterialKey, THREE.MeshStandardMaterialParameters> = {
  // Electropolished stainless: bright, slightly cool, satin.
  stainless: { color: 0xc9cfd7, metalness: 0.78, roughness: 0.3, envMapIntensity: 1.3 },
  steel: { color: 0xa9b0ba, metalness: 0.8, roughness: 0.36, envMapIntensity: 1.3 },
  darkSteel: { color: 0x4c5360, metalness: 0.8, roughness: 0.5, envMapIntensity: 1.0 },
  aluminium: { color: 0xb9c0ca, metalness: 0.8, roughness: 0.34, envMapIntensity: 1.2 },
  // Black anodized aluminium: the colour of most optical mounts and housings.
  anodised: { color: 0x2a2e36, metalness: 0.55, roughness: 0.46, envMapIntensity: 0.7 },
  copper: { color: 0xa85a2c, metalness: 1, roughness: 0.42, envMapIntensity: 1.15 },
  // Gold-plated electrodes and pads.
  gold: { color: 0xd9aa2e, metalness: 0.8, roughness: 0.32, envMapIntensity: 1.7 },
  ceramic: { color: 0xe6e0d2, metalness: 0, roughness: 0.62, envMapIntensity: 0.6 },
  glass: { color: 0xcfe3ee, metalness: 0.05, roughness: 0.04, envMapIntensity: 1.6 },
  // Mu-metal: dull grey, matte from its annealed finish.
  muMetal: { color: 0x59626f, metalness: 0.75, roughness: 0.5, envMapIntensity: 0.8 },
  breadboard: { color: 0x7f8894, metalness: 0.7, roughness: 0.5, envMapIntensity: 0.7 },
  rubber: { color: 0x2c2c2f, metalness: 0, roughness: 0.92, envMapIntensity: 0.3 },
  cable: { color: 0x3a3f48, metalness: 0.3, roughness: 0.7, envMapIntensity: 0.5 },
  fibre: { color: 0xd8b24a, metalness: 0.1, roughness: 0.6, envMapIntensity: 0.5 },
  pcb: { color: 0x1c4736, metalness: 0.1, roughness: 0.7, envMapIntensity: 0.5 },
  silicon: { color: 0x59616e, metalness: 0.35, roughness: 0.36, envMapIntensity: 1.0 },
  sapphire: { color: 0x9fc4d8, metalness: 0.1, roughness: 0.08, envMapIntensity: 1.6 },
  rack: { color: 0x2a303a, metalness: 0.6, roughness: 0.6, envMapIntensity: 0.6 },
  panel: { color: 0x3a424f, metalness: 0.45, roughness: 0.62, envMapIntensity: 0.55 },
  // Trap electrodes: polished gold over a base layer.
  electrode: { color: 0xe3b53c, metalness: 0.7, roughness: 0.34, envMapIntensity: 1.9 },
  // The atom oven: a thin tube glowing dull red when hot; here just its steel.
  oven: { color: 0xa7897a, metalness: 0.8, roughness: 0.45, envMapIntensity: 1.4 },
  jacket: { color: 0xc9b99a, metalness: 0.1, roughness: 0.85, envMapIntensity: 0.4 },

  // Optical table: a brushed stainless skin over a honeycomb core, with the
  // tapped-hole grid drawn on. The sides are the black laminate edge band.
  tableTop: { color: 0xd3d7dd, metalness: 0.55, roughness: 0.3, envMapIntensity: 0.85 },
  tableSide: { color: 0x2b2f36, metalness: 0.3, roughness: 0.6, envMapIntensity: 0.5 },
  // Anodised aluminium extrusion for shelves and enclosure frames.
  extrusion: { color: 0xc4c9d1, metalness: 0.75, roughness: 0.42, envMapIntensity: 0.95 },
  // Braided flex hose, for the chiller lines.
  braid: { color: 0x9aa1ab, metalness: 0.9, roughness: 0.5, envMapIntensity: 0.9 },
  // Powder-coated instrument and chiller cases.
  cabinet: { color: 0xe4e7ec, metalness: 0.1, roughness: 0.55, envMapIntensity: 0.7 },
  cabinetDark: { color: 0x3b4350, metalness: 0.2, roughness: 0.6, envMapIntensity: 0.6 },
  rackDoor: { color: 0x2a3038, metalness: 0.5, roughness: 0.55, envMapIntensity: 0.6 },
  cableJacket: { color: 0x3a4250, metalness: 0.05, roughness: 0.7, envMapIntensity: 0.4 },
  // Laser heads are pale painted aluminium; the colour that matters is the
  // wavelength band on the label, not the box.
  laserHousing: { color: 0xd9dde3, metalness: 0.3, roughness: 0.42, envMapIntensity: 0.8 },
  // Black hardboard beam walls round the tables: they stop stray UV light.
  hardboard: { color: 0x1d2026, metalness: 0, roughness: 0.85, envMapIntensity: 0.3 },
  // Smoked laser-safety acrylic for the lids over the beam paths.
  acrylic: { color: 0x3a2f4a, metalness: 0.1, roughness: 0.08, envMapIntensity: 1.2, transparent: true, opacity: 0.28, depthWrite: false },
  screenBezel: { color: 0x15181d, metalness: 0.4, roughness: 0.45, envMapIntensity: 0.6 },
  // Fused silica: a pale cool tint; the cell is drawn translucent by its builder.
  quartz: { color: 0xcde4ef, metalness: 0.05, roughness: 0.04, envMapIntensity: 1.7 },
  // A dark display or SLM panel.
  screen: { color: 0x16202a, metalness: 0.2, roughness: 0.3, envMapIntensity: 0.9 },
};

/** Surface detail applied once, when a material is first created. */
function decorate(key: MaterialKey, mat: THREE.MeshStandardMaterial) {
  if (key === "aluminium" || key === "steel" || key === "stainless" || key === "braid") {
    mat.roughnessMap = brushedRoughness();
    // The map averages about 0.46 and roughness multiplies by it, so the
    // scalar is raised to keep the overall sheen where it was.
    mat.roughness = Math.min(1, mat.roughness * 2.15);
  }
  if (key === "extrusion") {
    mat.map = extrusionSlots();
    mat.roughnessMap = brushedRoughness();
    mat.roughness = Math.min(1, mat.roughness * 2.15);
  }
  if (key === "tableTop") {
    const top = opticalTableTop();
    mat.map = top.map;
    mat.roughnessMap = top.roughness;
    mat.roughness = Math.min(1, mat.roughness * 2.4);
  }
  if (key === "rackDoor") {
    mat.map = perforated();
  }
}

const registry = new Map<MaterialKey, THREE.MeshStandardMaterial>();
const housings = new Map<number, THREE.MeshStandardMaterial>();

/** Returns the shared instance for a surface. Never mutate it directly:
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
 * A painted housing in an accent colour, shared by colour. Laser heads and
 * instrument boxes use the colour of the light they make, so the table reads
 * as a map of the colour system.
 */
export function housing(color: number): THREE.MeshStandardMaterial {
  let existing = housings.get(color);
  if (!existing) {
    existing = new THREE.MeshStandardMaterial({ color, metalness: 0.35, roughness: 0.5, envMapIntensity: 0.6 });
    existing.name = `housing-${color.toString(16)}`;
    existing.userData.shared = true;
    housings.set(color, existing);
  }
  return existing;
}

/**
 * An unlit, tone-mapping-exempt material for things that emit their own light:
 * LEDs, ion fluorescence cores, level markers. Not cached; callers usually
 * want an independent colour and opacity.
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
  for (const entry of housings.values()) entry.dispose();
  registry.clear();
  housings.clear();
}
