/**
 * Dimensioned specification for the dilution refrigerator.
 *
 * CONCEPTUAL PROPORTIONS, NOT AN ENGINEERING DRAWING. What is faithful is the
 * topology of a cryogen-free dilution refrigerator as it is actually built:
 *
 *   - a support frame carries the room-temperature top plate, and every
 *     colder stage hangs from the one above it on low-conductance supports;
 *   - plates shrink as you descend, so each stage's radiation shield can hang
 *     from its plate and enclose everything colder;
 *   - a two-stage pulse tube is anchored at the 50 K and 4 K plates;
 *   - the dilution unit sits off axis, from the still down to the mixing
 *     chamber, with its pumping line rising to the top plate;
 *   - coaxial lines run straight down in bundles, clamped and attenuated at
 *     each stage, with the readout chain amplified on the way back up;
 *   - the processor hangs on the axis below the mixing chamber plate.
 *
 * The exact radii and spacings are chosen for legibility and are not any one
 * vendor's machine. Units are scene units; one unit is roughly 0.3 m.
 */

export type StagePlateSpec = {
  id: string;
  /** Plate centre height. */
  y: number;
  radius: number;
  thickness: number;
  /** Number of support posts running down to the next plate. */
  rods?: number;
  /** What those posts are made of: stainless tube high up, G10 lower down. */
  rodMaterial?: "steel" | "g10";
};

/** The floor the whole installation stands on. */
export const FLOOR_Y = -3.15;

/**
 * Top to bottom. Every plate is smaller than the one above it, which is what
 * lets each stage's shield enclose all the colder stages.
 */
export const CRYOSTAT_PLATES: StagePlateSpec[] = [
  { id: "top-flange", y: 3.0, radius: 1.85, thickness: 0.09, rods: 6, rodMaterial: "steel" },
  { id: "stage-50k", y: 1.85, radius: 1.42, thickness: 0.07, rods: 6, rodMaterial: "steel" },
  { id: "stage-4k", y: 0.75, radius: 1.26, thickness: 0.07, rods: 6, rodMaterial: "g10" },
  { id: "stage-still", y: -0.25, radius: 1.06, thickness: 0.06, rods: 6, rodMaterial: "g10" },
  { id: "stage-cold-plate", y: -1.05, radius: 0.97, thickness: 0.055, rods: 6, rodMaterial: "g10" },
  { id: "stage-mixing-chamber", y: -1.85, radius: 0.92, thickness: 0.07 },
];

/**
 * The support frame the top plate rests on. The deck sits outside the outer
 * vacuum can's radius, and the top flange overhangs it, which is how the
 * can bolts to the flange's underside without fouling the frame.
 */
export const FRAME = {
  id: "support-frame",
  /** Half the side of the square footprint, to the leg centres. */
  half: 1.7,
  leg: 0.13,
  beam: 0.16,
  /** Top of the deck beams: the underside of the top flange. */
  deckY: 3.0 - 0.045,
};

/**
 * The dilution unit, off axis: still pot under the still plate, the
 * counterflow exchangers below it, and the mixing chamber pot standing on the
 * mixing chamber plate.
 */
export const DILUTION_UNIT = {
  id: "dilution-unit",
  x: -0.5,
  z: 0.3,
  stillPotY: -0.41,
  stillPotHeight: 0.26,
  heatExchangerTop: -0.6,
  heatExchangerBottom: -1.5,
  mixingChamberPotY: -1.685,
  mixingChamberHeight: 0.26,
  radius: 0.17,
};

/** Pulse-tube cryocooler, offset from the axis, mounted on the top flange. */
export const PULSE_TUBE = {
  id: "pulse-tube",
  x: 0.92,
  z: -0.42,
  /** Top of the room-temperature head. */
  top: 3.62,
  /** First stage cold head, on the 50 K plate. */
  firstStageY: 1.85,
  /** Second stage cold head, on the 4 K plate. */
  bottom: 0.75,
  radius: 0.2,
};

/**
 * Coaxial line bundles. Each bundle is a short row of lines at one angle; the
 * radius steps inward at each plate as the plates shrink. Real machines carry
 * dozens to hundreds of lines; a few representative rows keep the thermalise
 * at every stage pattern readable.
 */
export type LineBundle = {
  id: string;
  /** Angle around the axis, radians, measured from +x towards +z. */
  angle: number;
  lines: number;
  kind: "drive" | "readout-in" | "readout-out" | "flux" | "dc";
};

export const WIRING = {
  id: "cryogenic-wiring",
  /** Cap on the bundle radius, so lines stay inside the line-of-sight area. */
  bundleRadius: 0.86,
  /** Fraction of the smaller adjacent plate's radius a span runs at. */
  radiusFraction: 0.72,
  /** Angular spacing between lines in a bundle. */
  pitch: 0.075,
  bundles: [
    { id: "drive", angle: Math.PI / 4, lines: 4, kind: "drive" },
    { id: "flux", angle: Math.PI / 4 + 0.5, lines: 3, kind: "flux" },
    { id: "readout-in", angle: Math.PI / 4 - 0.5, lines: 2, kind: "readout-in" },
    { id: "readout-out", angle: (5 * Math.PI) / 4, lines: 3, kind: "readout-out" },
    { id: "dc", angle: -Math.PI / 3 - 0.2, lines: 5, kind: "dc" },
  ] satisfies LineBundle[],
  /** Plates that carry an attenuator on every input line. */
  attenuatorStages: ["stage-4k", "stage-still", "stage-mixing-chamber"],
};

/**
 * The radius a bundle runs at between plate `index` and the plate below it.
 * Shared with the signal paths, so the animated pulse rides on the cables.
 */
export function spanRadius(index: number): number {
  const above = CRYOSTAT_PLATES[index];
  const below = CRYOSTAT_PLATES[index + 1] ?? above;
  if (!above || !below) return 0.5;
  return Math.min(WIRING.bundleRadius, Math.min(above.radius, below.radius) * WIRING.radiusFraction);
}

/** Where the processor package hangs below the mixing chamber plate. */
export const QPU_MOUNT = {
  id: "qpu-package",
  y: -2.32,
  shieldRadius: 0.34,
  shieldHeight: 0.44,
};

/** The HEMT amplifier on the readout output line, at 4 K. */
export const HEMT = { id: "hemt-amplifier", plate: "stage-4k" };

/** Isolators, circulators and the parametric amplifier, below the mixing chamber. */
export const ISOLATORS = { id: "cryo-isolators", y: -2.08 };

/**
 * The nested cans a real machine runs inside: the outer vacuum can from the
 * top flange, and a radiation shield hanging from each of the upper stages.
 * Hidden by default, as they are whenever a refrigerator is open for work.
 */
export const SHIELDS = [
  { id: "shield-ovc", from: "top-flange", radius: 1.5, bottom: -2.95, material: "aluminium" as const, drop: 0.7 },
  { id: "shield-50k", from: "stage-50k", radius: 1.36, bottom: -2.85, material: "aluminium" as const, drop: 0.55 },
  { id: "shield-4k", from: "stage-4k", radius: 1.2, bottom: -2.78, material: "copper" as const, drop: 0.45 },
  { id: "shield-still", from: "stage-still", radius: 1.01, bottom: -2.7, material: "goldCopper" as const, drop: 0.35 },
];
