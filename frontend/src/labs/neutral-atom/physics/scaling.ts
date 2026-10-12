/**
 * Scaling of neutral atom arrays: what limits the number of tweezers, and how
 * rearrangement time and success grow with array size.
 *
 * Four limits, each from a simple, stated model:
 *  - laser power: every tweezer needs the power for the target trap depth,
 *    P = U0 pi w0^2 / (2 |alpha'|) from `tweezer.ts`, divided by the
 *    efficiency of the chain from laser to atoms (SLM or AOD diffraction,
 *    optics);
 *  - field of view: sites that fit in the diffraction-limited field of the
 *    objective at the chosen spacing;
 *  - SLM: a phase-only SLM of N x N pixels can hold on the order of
 *    (N / 8)^2 spots with usable uniformity (heuristic from three to four
 *    pixels per spot and the hologram quality of `gs.ts`);
 *  - AOD: a crossed pair resolves about time-bandwidth product spots per
 *    axis, so N_axis^2 sites in total.
 * Reference points: Manetsch et al., arXiv:2403.12021 (2024), a 6100 atom
 * array; Evered et al., Nature 622, 268 (2023), CZ fidelity 99.5 percent.
 */
import { ATOMS, SCALING, type AtomId } from "../config/defaults";
import { powerForDepth } from "./tweezer";
import { KB } from "./constants";
import { makeLattice } from "./lattice";
import { bestRectangleTarget, rearrangementStatistics, scalingGeometry, type Algorithm } from "./rearrange";
import { createRng } from "./rng";
import type { LoadingMode } from "./loading";

/** Power for one tweezer of depth `depthK` (K), W. */
export function powerPerTweezer(atom: AtomId, wavelength: number, waist: number, depthK: number): number {
  return powerForDepth(ATOMS[atom], wavelength, waist, depthK * KB);
}

/** Total laser power needed for `sites` tweezers with the chain efficiency (0 to 1), W. */
export function totalPower(args: { atom: AtomId; wavelength: number; waist: number; depthK: number; sites: number; efficiency: number }): number {
  return (args.sites * powerPerTweezer(args.atom, args.wavelength, args.waist, args.depthK)) / args.efficiency;
}

/** Number of tweezers the laser can supply. */
export function sitesForPower(args: { atom: AtomId; wavelength: number; waist: number; depthK: number; power: number; efficiency: number }): number {
  return Math.floor((args.power * args.efficiency) / powerPerTweezer(args.atom, args.wavelength, args.waist, args.depthK));
}

/** Square-lattice sites inside a circular field of the given diameter. */
export function sitesInField(fieldDiameter: number, spacing: number, layers = 1): number {
  const side = fieldDiameter / spacing;
  return Math.floor((Math.PI / 4) * side * side) * layers;
}

export const slmMaxSpots = (pixels: number) => Math.floor((pixels / 8) ** 2);
export const aodMaxSpots = (spotsPerAxis: number) => spotsPerAxis * spotsPerAxis;

export type ArrayLimit = {
  byPower: number;
  byField: number;
  bySlm: number;
  byAod: number;
  /** Overall limit for each way of making the array. */
  slm: number;
  aod: number;
  limiting: "power" | "field" | "slm" | "aod";
};

export function arrayLimits(args: {
  atom: AtomId;
  wavelength: number;
  waist: number;
  depthK: number;
  laserPower: number;
  efficiency: number;
  fieldDiameter: number;
  spacing: number;
  slmPixels: number;
  aodSpotsPerAxis: number;
  mode: "slm" | "aod";
}): ArrayLimit {
  const byPower = sitesForPower({ atom: args.atom, wavelength: args.wavelength, waist: args.waist, depthK: args.depthK, power: args.laserPower, efficiency: args.efficiency });
  const byField = sitesInField(args.fieldDiameter, args.spacing);
  const bySlm = slmMaxSpots(args.slmPixels);
  const byAod = aodMaxSpots(args.aodSpotsPerAxis);
  const mode = args.mode === "slm" ? bySlm : byAod;
  const entries: [ArrayLimit["limiting"], number][] = [
    ["power", byPower],
    ["field", byField],
    [args.mode, mode],
  ];
  entries.sort((a, b) => a[1] - b[1]);
  return { byPower, byField, bySlm, byAod, slm: Math.min(byPower, byField, bySlm), aod: Math.min(byPower, byField, byAod), limiting: entries[0]![0] };
}

export type RearrangeScalingPoint = {
  targetSites: number;
  arraySites: number;
  timeS: number;
  moves: number;
  pDefectFree: number;
  meanLost: number;
};

/** Rearrangement statistics against target size (side of an n by n target in a larger array). */
export function rearrangementScaling(args: { sides: number[]; algorithm: Algorithm; meanAtoms: number; mode: LoadingMode; trials: number; seed: number; spacing: number }): RearrangeScalingPoint[] {
  return args.sides.map((side) => {
    const g = scalingGeometry(side);
    const lattice = makeLattice({ kind: "square", rows: g.rows, cols: g.cols, spacing: args.spacing });
    const target = bestRectangleTarget(g.rows, g.cols, g.targetRows, g.targetCols, new Uint8Array(lattice.n));
    const stats = rearrangementStatistics({ lattice, target, algorithm: args.algorithm, meanAtoms: args.meanAtoms, mode: args.mode, trials: args.trials, rng: createRng(args.seed + side) });
    return { targetSites: side * side, arraySites: lattice.n, timeS: stats.meanTimeS, moves: stats.meanMoves, pDefectFree: stats.pDefectFree, meanLost: stats.meanLost };
  });
}

export const REFERENCE = SCALING.reference;
