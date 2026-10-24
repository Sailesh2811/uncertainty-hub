import * as THREE from "three";
import { BIAS, CELL } from "./lab.spec";
import { CIRCUIT } from "@lab-na/config/defaults";

/**
 * Scales and shared geometry for the stages inside the cell.
 *
 * The vacuum and MOT stages are the lab stage's cell, pumping cross and
 * coils redrawn larger, so every number here is read from `lab.spec.ts` and
 * multiplied by a fixed factor rather than typed again. A stage point is the
 * lab point minus the cell centre, times K: the atoms sit at the origin of
 * both stages.
 *
 * The lab draws the cell and the objective about two and a half times life
 * size so they read from across the room (see `lab.spec.ts`), and the cell
 * is the subject of these stages, so the metres per unit in `data/stages.ts`
 * are the lab's 0.4 m per unit divided by that enlargement and by K. The
 * pumps and coils keep their lab proportions and are therefore drawn the same
 * factor larger than life; the stage cards say the cell is the scale.
 */

/** Metres per lab-stage unit. */
export const LAB_METRES_PER_UNIT = 0.4;
/** How much larger than life the lab draws the cell and the objective. */
export const LAB_CELL_ENLARGEMENT = 2.5;

/** Lab units to vacuum-stage units. */
export const VACUUM_K = 10;
/** Lab units to MOT-stage units. */
export const MOT_K = 16;

/** Metres per scene unit for a stage drawn at `k` times the lab, measured on the cell. */
export function metresPerUnit(k: number): number {
  return LAB_METRES_PER_UNIT / (LAB_CELL_ENLARGEMENT * k);
}

/** A lab-stage point in a stage drawn at `k` times the lab, with the atoms at the origin. */
export function toStage(p: THREE.Vector3, k: number): THREE.Vector3 {
  return p.clone().sub(CELL.centre).multiplyScalar(k);
}

/**
 * Half-extents of the coil cage round the cell, in lab units, about the cell
 * centre. The one copy: `builders/lab.ts` draws the room's cage and bias
 * frames from it, and the inner stages read it from here.
 */
export const COIL_CAGE = { x: 0.56, z: 0.36, top: 0.5 } as const;

/** One rectangular bias coil: its centre (lab units, about the cell centre), the two in-plane axes and the size along each. */
export type BiasFrame = { axis: "x" | "y" | "z"; centre: THREE.Vector3; u: THREE.Vector3; w: THREE.Vector3; size: readonly [number, number] };

/**
 * The six bias frames exactly as the lab stage draws them: the x pair on the
 * cage's end faces, the y pair with its corners on the uprights, and the z
 * pair on the long faces, narrow enough that the diagonal MOT beams pass
 * beside it.
 */
export function biasFrames(): BiasFrame[] {
  const up = new THREE.Vector3(0, 1, 0);
  const ex = new THREE.Vector3(1, 0, 0);
  const ez = new THREE.Vector3(0, 0, 1);
  const out: BiasFrame[] = [];
  for (const s of [-1, 1]) {
    out.push({ axis: "x", centre: new THREE.Vector3(s * COIL_CAGE.x, 0, 0), u: ez, w: up, size: [COIL_CAGE.z * 2, BIAS.x.size[1]] });
    out.push({ axis: "y", centre: new THREE.Vector3(0, s * BIAS.y.offset, 0), u: ex, w: ez, size: [COIL_CAGE.x * 2, COIL_CAGE.z * 2] });
    out.push({ axis: "z", centre: new THREE.Vector3(0, 0, s * COIL_CAGE.z), u: ex, w: up, size: [0.56, BIAS.z.size[1]] });
  }
  return out;
}

/** The four corners of a bias frame, in a stage drawn at `k` times the lab. */
export function frameCorners(f: BiasFrame, k: number): THREE.Vector3[] {
  const a = f.u.clone().multiplyScalar((f.size[0] / 2) * k);
  const b = f.w.clone().multiplyScalar((f.size[1] / 2) * k);
  const c = f.centre.clone().multiplyScalar(k);
  return [a.clone().add(b), a.clone().sub(b), a.clone().negate().sub(b), a.clone().negate().add(b)].map((p) => p.add(c));
}

// ------------------------------------------------------------- zoned machine

/**
 * The zoned machine is drawn at the array's scale, four micrometres per unit,
 * from the same numbers the circuit compiler uses (`CIRCUIT.zones` here; the
 * slot pitch comes from `entanglingZone()` with the live blockade radius and
 * pair spacing). Only the entangling zone is cut short: it is
 * `CIRCUIT.zoneWidthM` wide, tens of slots, and the stage draws the first few.
 */
export const ZONES_UNIT = 4e-6;
export const ZONES = {
  storageSpacing: CIRCUIT.zones.storageSpacingM / ZONES_UNIT,
  gap: CIRCUIT.zones.zoneGapM / ZONES_UNIT,
  storageCols: 5,
  storageRows: 4,
  readoutCols: 3,
  readoutRows: 4,
  /** Slots drawn of the many the zone holds. */
  slotsShown: 6,
} as const;
