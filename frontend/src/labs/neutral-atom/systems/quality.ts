/**
 * Quality tiers.
 *
 * One decision made at start, replacing the old single low-power flag. The
 * tier sets how much the scene spends: pixel ratio, antialiasing, geometry
 * detail, how many particles and how fine the live potential surfaces are.
 * Chosen from the screen, the pointer and the device's reported cores and
 * memory, and overridable with `?quality=low|medium|high` so a reviewer can
 * force any of them.
 */

export type QualityTier = "high" | "medium" | "low";

export type QualitySettings = {
  tier: QualityTier;
  pixelRatioCap: number;
  antialias: boolean;
  /** Radial segments of a beam tube. */
  beamSegments: number;
  /** Segments of a sphere (ions, atoms). */
  sphereSegments: number;
  /** Particles in the atomic beam and electron clouds. */
  particleScale: number;
  /** Grid resolution of the live potential surfaces, points per side. */
  potentialGrid: number;
  /** Beam animation updates per second. */
  beamFps: number;
  /** Most atoms the array draws as individual instances. */
  maxAtoms: number;
  /** Most Rydberg shells drawn at once. */
  maxShells: number;
  /** Detail of each tweezer focus drawn: radial segments by profile rings. */
  fociDetail: [number, number];
  /** Sites above which each focus is drawn as a thin impostor and the objective cones are skipped. */
  impostorSites: number;
};

const TIERS: Record<QualityTier, QualitySettings> = {
  high: { tier: "high", pixelRatioCap: 2, antialias: true, beamSegments: 12, sphereSegments: 32, particleScale: 1, potentialGrid: 56, beamFps: 60, maxAtoms: 4096, maxShells: 256, fociDetail: [20, 14], impostorSites: 400 },
  medium: { tier: "medium", pixelRatioCap: 1.75, antialias: true, beamSegments: 8, sphereSegments: 24, particleScale: 0.6, potentialGrid: 40, beamFps: 45, maxAtoms: 2048, maxShells: 128, fociDetail: [12, 10], impostorSites: 200 },
  low: { tier: "low", pixelRatioCap: 1.5, antialias: false, beamSegments: 6, sphereSegments: 14, particleScale: 0.3, potentialGrid: 24, beamFps: 24, maxAtoms: 900, maxShells: 48, fociDetail: [8, 6], impostorSites: 80 },
};

export function detectTier(): QualityTier {
  const forced = new URLSearchParams(window.location.search).get("quality");
  if (forced === "low" || forced === "medium" || forced === "high") return forced;
  const small = window.matchMedia?.("(max-width: 820px)").matches ?? false;
  const coarse = window.matchMedia?.("(pointer: coarse)").matches ?? false;
  const cores = navigator.hardwareConcurrency ?? 8;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  if (small || coarse) return "low";
  if (cores < 6 || memory <= 4) return "medium";
  return "high";
}

let current: QualitySettings | null = null;

/** The active settings. Detected on first use and fixed for the session. */
export function quality(): QualitySettings {
  if (!current) current = TIERS[detectTier()];
  return current;
}

export function setQuality(tier: QualityTier) {
  current = TIERS[tier];
}
