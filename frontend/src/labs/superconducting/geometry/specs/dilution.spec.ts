/**
 * Dimensioned specification for the ³He circuit and the two vessels it runs
 * between.
 *
 * CONCEPTUAL PROPORTIONS, NOT AN ENGINEERING DRAWING — as with the cryostat
 * spec beside it. What is faithful here is the topology and the order of
 * operations: ³He arrives as gas at the top, is condensed against the 4 K
 * stage, is forced through a flow impedance that holds the pressure high enough
 * for it to stay liquid, is precooled at the still and again in the counterflow
 * exchangers, crosses into the dilute phase in the mixing chamber, climbs back
 * up the dilute line to the still, evaporates preferentially there, and is
 * pumped away. Diameters, spacings and the number of exchanger stages are
 * chosen for legibility.
 *
 * The cold-circuit stage is authored at 0.1 m per scene unit; the two vessel
 * stages at 0.01 m per unit. See `data/stages.ts`.
 */

/** Vertical positions in the cold-circuit stage, top to bottom. */
export const CIRCUIT = {
  /** Where the two room-temperature lines cross into frame. */
  inletY: 4.6,
  stage50kY: 3.3,
  stage4kY: 2.1,
  /** The condenser: ³He gas becomes liquid against the 4 K stage. */
  condenserY: 1.75,
  /** The main flow impedance, immediately below the condenser. */
  impedanceY: 1.25,
  stillY: 0.35,
  coldPlateY: -1.0,
  mixingY: -2.5,
  /** Radius of the ghosted stage plates that give the circuit its context. */
  plateRadius: [1.9, 1.75, 1.5, 1.35, 1.5] as const,
  /** The concentrated (incoming) line hugs this side. */
  concentratedX: -0.42,
  /** The dilute (returning) line hugs the other. */
  diluteX: 0.42,
  /** The still pumping line: large bore, because it moves vapour not liquid. */
  pumpX: 1.15,
  lineRadius: 0.055,
  pumpRadius: 0.15,
};

export const STILL_VESSEL = {
  radius: 0.52,
  height: 0.78,
  /** Liquid fills a little over half; the rest is vapour space. */
  liquidFraction: 0.55,
};

export const MIXING_VESSEL = {
  radius: 0.62,
  height: 0.92,
};

/** Counterflow heat exchangers between the still and the mixing chamber. */
export const EXCHANGERS = {
  count: 5,
  top: -0.2,
  bottom: -2.0,
  radius: 0.2,
};

/**
 * The still, magnified.
 *
 * The lesson is an inversion: the liquid is almost entirely ⁴He, and the vapour
 * above it is almost entirely ³He. Below about 0.7 K the vapour pressure of ⁴He
 * has collapsed while ³He's has not, so pumping the vapour space removes ³He
 * and leaves the ⁴He behind. Particle counts below are chosen to state those
 * proportions honestly rather than decoratively.
 */
export const STILL_STAGE = {
  vessel: { radius: 2.6, height: 3.6 },
  liquidFraction: 0.52,
  /** Liquid: ~99 % ⁴He, ~1 % ³He. Drawn at 1 : 30 so the ³He is visible at all. */
  liquid: { he4: 240, he3: 8 },
  /** Vapour: >90 % ³He. */
  vapour: { he3: 120, he4: 12 },
  heater: { radius: 0.9, height: 0.22 },
  /** The film-flow restriction at the pumping line. */
  filmBurner: { radius: 0.34, height: 0.3 },
  pumpBore: 0.62,
};

/**
 * The mixing chamber, magnified.
 *
 * Two phases, one boundary. The concentrated phase floats because nearly-pure
 * ³He is the less dense of the two, and the ³He population below the boundary
 * is drawn genuinely sparse, because 6.6 % is not a detail of the mechanism —
 * it is the mechanism.
 */
export const MIXING_STAGE = {
  vessel: { radius: 2.8, height: 4.0 },
  /** Concentrated phase: near-pure ³He. */
  concentrated: { count: 190, size: 0.19 },
  /** Dilute phase: ³He in superfluid ⁴He, drawn at its real 6.6 % rarity. */
  dilute: { count: 44, size: 0.17 },
  inletBore: 0.26,
  outletBore: 0.3,
  /** The cold finger carrying the load down to the processor. */
  coldFinger: { radius: 0.5, length: 1.2 },
};
