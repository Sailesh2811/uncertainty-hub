/**
 * A working model of the dilution process.
 *
 * Pure functions, no imports: the console drives it, the 3D layer reads it, and
 * physics/__tests__/cryoModel.test.ts pins it, none of which need a renderer.
 *
 * WHAT IS REAL HERE AND WHAT IS NOT. The phase diagram anchors — separation
 * below about 867 mK, a tricritical composition near 67 % ³He, and the ~6.6 %
 * solubility of ³He in ⁴He surviving all the way to absolute zero — are
 * measured properties of the mixture, and the branch shapes below are fitted to
 * pass through them. The cooling power law is standard. The rest of `solve` —
 * how still heater power becomes a circulation rate, what the parasitic heat
 * leak is, how much the heat exchangers fall short — is a teaching model with
 * plausible constants, not a simulation of any particular machine. Every number
 * it produces is surfaced with class `illustrative`, and the console says so.
 */

/**
 * Above this temperature a ³He/⁴He mixture is a single fluid and there is no
 * boundary to cross. Everything the refrigerator does depends on being below
 * it.
 */
export const TRICRITICAL = { temperatureK: 0.867, he3Fraction: 0.669 };

/**
 * The concentration of ³He in the dilute phase as T → 0.
 *
 * This constant is the entire reason the method works. Evaporative cooling
 * dies out at low temperature because the vapour pressure does; here the
 * "vapour" — ³He dissolved in superfluid ⁴He — never thins out, so there is
 * always somewhere for a ³He atom to evaporate into.
 */
export const DILUTE_LIMIT = 0.066;

/** Enthalpy-of-mixing coefficient in Q̇ = ṅ₃(95 T_m² − 11 T_i²), W·K⁻²·mol⁻¹·s. */
const MIX_COEFFICIENT = 95;
const INLET_COEFFICIENT = 11;
/** The ideal-limit form, T_in = T_mix: 95 − 11 = 84. */
export const IDEAL_COEFFICIENT = MIX_COEFFICIENT - INLET_COEFFICIENT;

export type CryoState = {
  /** Mixing chamber temperature, K. */
  mixingChamberK: number;
  /** Still temperature, K. */
  stillK: number;
  /** ³He circulation rate, mol/s. */
  circulationMolPerS: number;
  /**
   * Cooling power at 100 mK, W.
   *
   * Reported at a fixed reference temperature rather than at the operating
   * point, where "cooling power" equals the load by definition and so tells
   * you nothing. 100 mK is the figure these machines are specified at, so it
   * is directly comparable with the spec on the mixing chamber plate.
   */
  coolingPowerAt100mKW: number;
  /** False above the tricritical temperature: one fluid, no boundary. */
  separated: boolean;
  /** ³He fraction in the upper (concentrated) phase, 0 to 1. */
  concentratedFraction: number;
  /** ³He fraction in the lower (dilute) phase, 0 to 1. */
  diluteFraction: number;
  /**
   * Where the boundary sits in the chamber, 0 at the floor, 1 at the roof.
   * Set by the ³He charge rather than by the flow, so it barely moves — which
   * is itself worth showing, because a closed loop that visibly drained would
   * teach the wrong thing.
   */
  boundaryFraction: number;
};

/**
 * ³He concentration on the dilute branch of the coexistence curve.
 *
 * Fitted to pass through 6.6 % at T = 0 and the tricritical composition at
 * 867 mK, with the near-quadratic low-temperature rise the real curve has.
 */
export function diluteBranch(tK: number): number {
  const t = clamp(tK, 0, TRICRITICAL.temperatureK);
  const u = t / TRICRITICAL.temperatureK;
  const span = TRICRITICAL.he3Fraction - DILUTE_LIMIT;
  // u² dominates at low T — the solubility is genuinely flat near zero, which
  // is why a fridge holds base temperature rather than drifting.
  return DILUTE_LIMIT + span * (0.7 * u * u + 0.3 * u ** 4);
}

/**
 * ³He concentration on the concentrated branch.
 *
 * Very nearly pure ³He until the curve turns over near the tricritical point.
 */
export function concentratedBranch(tK: number): number {
  const t = clamp(tK, 0, TRICRITICAL.temperatureK);
  const u = t / TRICRITICAL.temperatureK;
  const span = 1 - TRICRITICAL.he3Fraction;
  return 1 - span * u ** 3;
}

/**
 * Cooling power at the mixing chamber, watts.
 *
 * `Q̇ = ṅ₃(95 T_m² − 11 T_i²)`, with ṅ₃ in mol/s and temperatures in kelvin.
 * The T² is the fact that governs the whole design: halving the temperature
 * quarters the cooling power, so a heat leak that is negligible at 100 mK can
 * be the thing that stops you reaching 10 mK.
 */
export function coolingPowerW(nDot3: number, tMixK: number, tInK: number): number {
  return nDot3 * (MIX_COEFFICIENT * tMixK * tMixK - INLET_COEFFICIENT * tInK * tInK);
}

export type CryoInput = {
  /** Still heater power, W. The knob an operator actually turns. */
  stillHeaterW: number;
  /** Heat dissipated at the mixing chamber by the payload and wiring, W. */
  heatLoadW: number;
};

/** The temperature cooling power is conventionally specified at. */
export const REFERENCE_K = 0.1;

/** Residual load nobody asked for: radiation, conduction down the wiring. */
const PARASITIC_W = 0.4e-6;
/**
 * How far the counterflow exchangers fall short, as a T² penalty rising with
 * flow. This is the term that gives a real machine an optimum circulation rate
 * rather than "faster is colder" — push too much ³He through and it arrives at
 * the mixing chamber insufficiently precooled, carrying in more heat than the
 * extra flow removes.
 */
const EXCHANGER_PENALTY = 9.0e3;

/** Still temperature as a function of heater power, K. */
export function stillTemperature(stillHeaterW: number): number {
  // Rises sub-linearly: more heat boils off more ³He, which itself carries
  // heat away. Floors at the temperature the still sits at unheated.
  return 0.55 + 0.42 * Math.sqrt(Math.max(stillHeaterW, 0) / 0.01);
}

/**
 * ³He circulation rate, mol/s.
 *
 * Set by how fast the still boils ³He off: heater power divided by the latent
 * heat of ³He at the still temperature. Real machines run a few hundred µmol/s.
 */
export function circulationRate(stillHeaterW: number): number {
  const latentJPerMol = 25;
  return Math.max(stillHeaterW, 0) / latentJPerMol;
}

/** Solves for the steady state the machine settles at under these settings. */
export function solve(input: CryoInput): CryoState {
  const stillK = stillTemperature(input.stillHeaterW);
  const nDot3 = circulationRate(input.stillHeaterW);
  const load = Math.max(input.heatLoadW, 0) + PARASITIC_W;

  // Steady state: cooling power equals load. In the ideal limit that is
  // 84·ṅ₃·T² = Q, so T = √(Q / 84ṅ₃); the exchanger term adds the floor that
  // imperfect precooling imposes.
  const mixingChamberK =
    nDot3 > 0
      ? Math.sqrt(load / (IDEAL_COEFFICIENT * nDot3) + EXCHANGER_PENALTY * nDot3 * nDot3)
      : TRICRITICAL.temperatureK * 1.4;

  // Above the tricritical temperature there is one fluid and no boundary. This
  // is not a failure mode to hide — watching the two phases merge is the
  // clearest possible statement of what the refrigerator depends on.
  const separated = mixingChamberK < TRICRITICAL.temperatureK;
  const settled = Math.min(mixingChamberK, TRICRITICAL.temperatureK);

  return {
    mixingChamberK,
    stillK,
    circulationMolPerS: nDot3,
    // At 100 mK the exchangers are comfortably ahead of the flow, so the
    // ideal-limit form is the honest one to quote.
    coolingPowerAt100mKW: IDEAL_COEFFICIENT * nDot3 * REFERENCE_K * REFERENCE_K,
    separated,
    concentratedFraction: concentratedBranch(settled),
    diluteFraction: diluteBranch(settled),
    // The charge is fixed, so the boundary sits where it sits. It rides a
    // little higher at high flow, because more ³He is in transit through the
    // dilute side at any moment.
    boundaryFraction: separated ? clamp(0.52 + nDot3 * 12, 0.35, 0.72) : 0,
  };
}

/** The settings the machine is assumed to be running at until touched. */
export const NOMINAL: CryoInput = { stillHeaterW: 0.0025, heatLoadW: 0.2e-6 };

function clamp(value: number, low: number, high: number): number {
  return Math.min(Math.max(value, low), high);
}
