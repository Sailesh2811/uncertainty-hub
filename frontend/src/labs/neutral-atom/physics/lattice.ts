/**
 * Tweezer array geometries. Positions in metres in the focal plane (z = 0)
 * unless the stack option adds layers along the beam axis. The nearest
 * neighbour distance equals `spacing` in every geometry.
 */

export type LatticeKind = "square" | "triangular" | "honeycomb" | "kagome" | "ring" | "line" | "custom";

export type Lattice = {
  kind: LatticeKind;
  n: number;
  x: Float64Array;
  y: Float64Array;
  z: Float64Array;
  spacing: number;
};

export type LatticeSpec = {
  kind: LatticeKind;
  /** Rows (or unit-cell rows; the number of atoms for a ring). */
  rows: number;
  /** Columns (or unit-cell columns). */
  cols: number;
  spacing: number;
  /** Layers stacked along the beam axis (3D array), default 1. */
  layers?: number;
  /** Layer pitch along the axis, m. */
  layerSpacing?: number;
  /** Positions for the custom kind, metres. */
  points?: { x: number; y: number }[];
};

const SQRT3 = Math.sqrt(3);

function planar(spec: LatticeSpec): { x: number; y: number }[] {
  const s = spec.spacing;
  const pts: { x: number; y: number }[] = [];
  switch (spec.kind) {
    case "square":
      for (let r = 0; r < spec.rows; r += 1) for (let c = 0; c < spec.cols; c += 1) pts.push({ x: c * s, y: r * s });
      break;
    case "line":
      for (let c = 0; c < spec.cols; c += 1) pts.push({ x: c * s, y: 0 });
      break;
    case "triangular":
      for (let r = 0; r < spec.rows; r += 1) for (let c = 0; c < spec.cols; c += 1) pts.push({ x: c * s + (r % 2) * 0.5 * s, y: r * s * (SQRT3 / 2) });
      break;
    case "honeycomb":
      // Unit cell (2 sites), bond length s: lattice vectors (sqrt3 s, 0) and (sqrt3 s / 2, 3 s / 2).
      for (let r = 0; r < spec.rows; r += 1) {
        for (let c = 0; c < spec.cols; c += 1) {
          const ox = c * SQRT3 * s + r * (SQRT3 / 2) * s;
          const oy = r * 1.5 * s;
          pts.push({ x: ox, y: oy }, { x: ox, y: oy + s });
        }
      }
      break;
    case "kagome":
      // Unit cell (3 sites), nearest neighbour s: lattice vectors (2s, 0) and (s, sqrt3 s).
      for (let r = 0; r < spec.rows; r += 1) {
        for (let c = 0; c < spec.cols; c += 1) {
          const ox = c * 2 * s + r * s;
          const oy = r * SQRT3 * s;
          pts.push({ x: ox, y: oy }, { x: ox + s, y: oy }, { x: ox + s / 2, y: oy + (SQRT3 / 2) * s });
        }
      }
      break;
    case "ring": {
      const n = Math.max(3, spec.rows);
      const radius = s / (2 * Math.sin(Math.PI / n));
      for (let i = 0; i < n; i += 1) pts.push({ x: radius * Math.cos((2 * Math.PI * i) / n), y: radius * Math.sin((2 * Math.PI * i) / n) });
      break;
    }
    case "custom":
      for (const p of spec.points ?? []) pts.push({ x: p.x, y: p.y });
      break;
  }
  return pts;
}

/** Builds the sites of an array, centred on the origin. */
export function makeLattice(spec: LatticeSpec): Lattice {
  const layers = Math.max(1, spec.layers ?? 1);
  const base = planar(spec);
  const count = base.length * layers;
  const x = new Float64Array(count);
  const y = new Float64Array(count);
  const z = new Float64Array(count);
  let cx = 0;
  let cy = 0;
  for (const p of base) {
    cx += p.x;
    cy += p.y;
  }
  cx /= Math.max(1, base.length);
  cy /= Math.max(1, base.length);
  const pitch = spec.layerSpacing ?? spec.spacing;
  for (let l = 0; l < layers; l += 1) {
    base.forEach((p, i) => {
      const k = l * base.length + i;
      x[k] = p.x - cx;
      y[k] = p.y - cy;
      z[k] = (l - (layers - 1) / 2) * pitch;
    });
  }
  return { kind: spec.kind, n: count, x, y, z, spacing: spec.spacing };
}

/** Distance between two sites, m. */
export function siteDistance(l: Lattice, a: number, b: number): number {
  return Math.hypot(l.x[a]! - l.x[b]!, l.y[a]! - l.y[b]!, l.z[a]! - l.z[b]!);
}

/** Pairs of sites closer than `radius` (the unit-disk graph used for blockade). */
export function pairsWithin(l: Lattice, radius: number): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < l.n; i += 1) for (let j = i + 1; j < l.n; j += 1) if (siteDistance(l, i, j) < radius) out.push([i, j]);
  return out;
}
