/**
 * Magneto-optical trap and sub-Doppler cooling of a neutral atom.
 *
 * SIMPLIFIED MODEL, and the panel says so. The atom is a closed two-level
 * system on the cooling line (the repump is treated separately as a leak and
 * return rate). Three pairs of counter-propagating beams give the standard
 * one-dimensional force per axis with a Zeeman shift from the quadrupole
 * field (Metcalf and van der Straten 1999; Foot, Atomic Physics 2005). The
 * loading rate uses the capture velocity and a Maxwell-Boltzmann vapor
 * (Monroe et al., PRL 65, 1571 (1990)); cloud density is capped by
 * radiation trapping (Walker, Sesko and Wieman, PRL 64, 408 (1990)).
 * Sub-Doppler stages use the lin-perp-lin scaling k_B T = c hbar Omega^2 /
 * |delta| (Dalibard and Cohen-Tannoudji, JOSA B 6, 2023 (1989)).
 */
import { AMU, C_LIGHT, HBAR, KB, MU_B_HZ_PER_GAUSS, TWO_PI } from "./constants";
import { ATOMS, SUBDOPPLER, type AtomConst, type AtomId } from "../config/defaults";
import { gasDensity, backgroundLossRate } from "./vacuum";
import { recoilTemperature } from "./tweezer";

const resolve = (atom: AtomId | AtomConst): AtomConst => (typeof atom === "string" ? ATOMS[atom] : atom);

/** Linewidth (rad/s), wavelength (m) and wavenumber of the cooling line. */
export function coolingLine(atom: AtomId | AtomConst) {
  const a = resolve(atom);
  const line = a.lines[a.coolingLine]!;
  const wavelength = line.wavelengthNm * 1e-9;
  return { gamma: TWO_PI * line.gammaMhz * 1e6, wavelength, k: TWO_PI / wavelength, mass: a.massAmu * AMU, label: line.label };
}

/** Doppler temperature at low intensity and optimum detuning, T_D = hbar Gamma / (2 kB), K. */
export function dopplerTemperature(atom: AtomId | AtomConst): number {
  return (HBAR * coolingLine(atom).gamma) / (2 * KB);
}

export type CoolingInput = { gamma: number; delta: number; sTotal: number };

/** Doppler-cooled temperature at detuning delta and total saturation sTotal; Infinity if the detuning does not cool. */
export function dopplerLimitK(p: CoolingInput): number {
  const x = (2 * p.delta) / p.gamma;
  if (x >= 0) return Number.POSITIVE_INFINITY;
  return (HBAR * p.gamma * (1 + p.sTotal + x * x)) / (-4 * x) / KB;
}

/** Photon scattering rate of the two-level atom, 1/s: (Gamma / 2) s / (1 + s + (2 delta / Gamma)^2). */
export function scatterRate(p: CoolingInput): number {
  const x = (2 * p.delta) / p.gamma;
  return ((p.gamma / 2) * p.sTotal) / (1 + p.sTotal + x * x);
}

/**
 * Friction coefficient beta (force = -beta v) and momentum diffusion for one
 * pair of counter-propagating beams at small velocity, with the saturation
 * denominator including all beams (sTotal).
 */
export function frictionAndDiffusion(p: CoolingInput & { k: number }) {
  const x = (2 * p.delta) / p.gamma;
  const denom = 1 + p.sTotal + x * x;
  const beta = (-2 * HBAR * p.k * p.k * p.sTotal * x) / (denom * denom);
  const scatterTotal = ((p.gamma / 2) * p.sTotal) / denom;
  return { beta, momentumDiffusion: HBAR * HBAR * p.k * p.k * scatterTotal, scatterTotal };
}

export type MotParams = {
  atom: AtomId | AtomConst;
  /** Detuning in units of the linewidth (negative is red). */
  detuningOverGamma: number;
  /** I / Isat in each of the six beams. */
  saturationPerBeam: number;
  /** Axial field gradient, G/cm. The radial gradient is half. */
  gradientGaussPerCm: number;
  /** Beam 1/e^2 radius, m (sets the capture range). */
  beamRadiusM: number;
  /** Partial pressure of the species in the cell during loading, mbar. */
  vaporPressureMbar: number;
  /** Residual-gas pressure, mbar. */
  backgroundMbar: number;
  /** Temperature of the vapor, K. */
  temperatureK: number;
};

/**
 * Force on an atom moving at v at position x along one axis, N. Two beams with
 * saturation s each, the other four add to the denominator through sOther. The
 * Zeeman shift is zeemanPerM (rad/s per metre of displacement).
 */
export function motForce(p: { gamma: number; delta: number; k: number; s: number; sTotal: number; zeemanPerM: number }, x: number, v: number): number {
  const g2 = p.gamma * p.gamma;
  const shift = p.k * v + p.zeemanPerM * x;
  const dPlus = p.delta - shift; // beam travelling in +x
  const dMinus = p.delta + shift; // beam travelling in -x
  const fPlus = p.s / (1 + p.sTotal + (4 * dPlus * dPlus) / g2);
  const fMinus = p.s / (1 + p.sTotal + (4 * dMinus * dMinus) / g2);
  return HBAR * p.k * (p.gamma / 2) * (fPlus - fMinus);
}

/** Zeeman shift per metre of the cycling transition, rad/s / m. g_eff = 1 for the stretched cycling transition of an alkali. */
export function zeemanPerMetre(gradientGaussPerCm: number): number {
  return TWO_PI * MU_B_HZ_PER_GAUSS * gradientGaussPerCm * 100;
}

function forceParams(m: MotParams) {
  const line = coolingLine(m.atom);
  const delta = m.detuningOverGamma * line.gamma;
  return {
    gamma: line.gamma,
    delta,
    k: line.k,
    s: m.saturationPerBeam,
    sTotal: 6 * m.saturationPerBeam,
    // Along the strongly confined axis the gradient is the axial one.
    zeemanPerM: zeemanPerMetre(m.gradientGaussPerCm),
    mass: line.mass,
  };
}

/**
 * Capture velocity, m/s: the largest speed an atom entering the beam region
 * at one edge can have and still be stopped before leaving through the other
 * edge. Found by integrating the force law along the axis and bisecting.
 */
export function captureVelocity(m: MotParams): number {
  const p = forceParams(m);
  const R = m.beamRadiusM;
  const survives = (v0: number) => {
    let x = -R;
    let v = v0;
    // Time step: a small fraction of the time to cross the beam at v0.
    const dt = R / (v0 * 400);
    for (let i = 0; i < 400000; i += 1) {
      const a = motForce(p, x, v) / p.mass;
      v += a * dt;
      x += v * dt;
      if (x < -R) return false; // pushed back out through the entry edge
      // Stopped inside the region: captured only if the force there points back to the centre.
      if (v <= 0) return motForce(p, x, 0) * x < 0;
      if (x >= R) return false;
    }
    return false;
  };
  let lo = 0.5;
  let hi = 400;
  if (!survives(lo)) return 0;
  for (let i = 0; i < 40; i += 1) {
    const mid = 0.5 * (lo + hi);
    if (survives(mid)) lo = mid;
    else hi = mid;
  }
  return lo;
}

/** Most probable speed of the vapor, u = sqrt(2 kB T / m). */
export function vaporSpeed(atom: AtomId | AtomConst, temperatureK: number): number {
  return Math.sqrt((2 * KB * temperatureK) / (resolve(atom).massAmu * AMU));
}

/**
 * Atoms captured per second: the flux of vapor atoms slower than the capture
 * velocity through the beam cross section, n A v_c^4 / (4 sqrt(pi) u^3),
 * valid for v_c much below u. n is the density of this isotope.
 */
export function loadingRate(m: MotParams, vc: number): number {
  const a = resolve(m.atom);
  const n = gasDensity(m.vaporPressureMbar, m.temperatureK) * a.abundance;
  const area = Math.PI * m.beamRadiusM * m.beamRadiusM;
  const u = vaporSpeed(a, m.temperatureK);
  return (n * area * Math.pow(vc, 4)) / (4 * Math.sqrt(Math.PI) * u * u * u);
}

/**
 * One-body MOT lifetime, s, set by collisions with the background gas and
 * with the vapor itself (cross section taken as three times the background
 * value, since the same species collides at long range).
 */
export function motLifetime(m: MotParams, depthK = 0.5): number {
  const bg = backgroundLossRate(m.backgroundMbar, depthK);
  const vapor = 3 * backgroundLossRate(m.vaporPressureMbar, depthK);
  return 1 / (bg + vapor);
}

/** N(t) = N_ss (1 - exp(-t / tau)), with N_ss = R tau. */
export function loadingCurve(rate: number, tau: number, t: number): number {
  return rate * tau * (1 - Math.exp(-t / tau));
}

/** Steady-state atom number R tau. */
export function steadyStateNumber(rate: number, tau: number): number {
  return rate * tau;
}

/**
 * Equilibrium temperature of the MOT. It cannot be colder than the Doppler
 * expression at this detuning and intensity; real MOTs run at one to a few
 * times that, and the model does not add the excess.
 */
export function motTemperature(m: MotParams): number {
  const line = coolingLine(m.atom);
  return dopplerLimitK({ gamma: line.gamma, delta: m.detuningOverGamma * line.gamma, sTotal: 6 * m.saturationPerBeam });
}

/** Linearised damping rate beta / m, 1/s, and spring constant kappa, kg/s^2 (per axis). */
export function motLinear(m: MotParams) {
  const p = forceParams(m);
  const { beta } = frictionAndDiffusion({ gamma: p.gamma, delta: p.delta, sTotal: p.sTotal, k: p.k });
  // F = -beta (v + (zeeman / k) x): the Zeeman shift acts as a velocity offset.
  const kappa = (beta * p.zeemanPerM) / p.k;
  return { beta, kappa, dampingRate: beta / p.mass, omega: Math.sqrt(Math.max(kappa, 0) / p.mass) };
}

/** Maximum density set by radiation trapping, atoms per m^3 (about 1e11 cm^-3). */
export const MAX_MOT_DENSITY = 1e17;

export type MotState = {
  loadingRate: number;
  captureVelocity: number;
  lifetime: number;
  atoms: number;
  temperatureK: number;
  /** rms radius of the cloud, m. */
  sigma: number;
  /** Peak density, 1/m^3. */
  density: number;
  /** Whether the density cap, not the temperature, sets the size. */
  densityLimited: boolean;
  damping: number;
};

/** Everything the MOT panel and the cloud shader read. */
export function motState(m: MotParams): MotState {
  const vc = captureVelocity(m);
  const rate = loadingRate(m, vc);
  const tau = motLifetime(m);
  const atoms = steadyStateNumber(rate, tau);
  const temp = motTemperature(m);
  const lin = motLinear(m);
  const thermal = Number.isFinite(temp) && lin.kappa > 0 ? Math.sqrt((KB * temp) / lin.kappa) : m.beamRadiusM;
  // Constant-density ball of N atoms at the cap, rms radius sqrt(3/5) R.
  const ballR = Math.cbrt((3 * atoms) / (4 * Math.PI * MAX_MOT_DENSITY));
  const densityRadius = Math.sqrt(3 / 5) * ballR;
  const sigma = Math.min(Math.max(thermal, densityRadius), m.beamRadiusM);
  const density = atoms / (Math.pow(TWO_PI, 1.5) * sigma * sigma * sigma);
  return {
    loadingRate: rate,
    captureVelocity: vc,
    lifetime: tau,
    atoms,
    temperatureK: temp,
    sigma,
    density: Math.min(density, MAX_MOT_DENSITY),
    densityLimited: densityRadius > thermal,
    damping: lin.dampingRate,
  };
}

/**
 * Fraction of photons scattered that send an alkali atom to the lower
 * hyperfine level through off-resonant excitation of the neighbouring excited
 * level. This is why a repump laser is required. Simple form:
 * (S22 / S23) (1 + s + x^2) / (4 (gap / Gamma)^2) times a one-half branching.
 * The strength ratio 0.25 / 0.7 is the Rb-87 D2 F=2 value (Steck).
 */
export function repumpLeakPerPhoton(atom: AtomId | AtomConst, detuningOverGamma: number, sTotal: number): number {
  const a = resolve(atom);
  if (a.excitedGapMhz === 0) return 0;
  const gammaMhz = a.lines[a.coolingLine]!.gammaMhz;
  const gap = a.excitedGapMhz + Math.abs(detuningOverGamma) * gammaMhz;
  const x = 2 * detuningOverGamma;
  const strengthRatio = 0.25 / 0.7;
  return 0.5 * strengthRatio * ((1 + sTotal + x * x) / (4 * (gap / gammaMhz) ** 2));
}

/** Fraction of atoms in the cooling cycle given the repump rate, 1/s: R / (R + leak rate). */
export function cyclingFraction(leakPerPhoton: number, scatterPerSecond: number, repumpRate: number): number {
  const leakRate = leakPerPhoton * scatterPerSecond;
  return repumpRate / (repumpRate + leakRate);
}

export type SubDopplerStage = "pgc" | "gray";

/**
 * Equilibrium temperature of sub-Doppler cooling, K: c hbar Omega^2 / (kB |delta|)
 * with Omega^2 = Gamma^2 s_total / 2, never below `floorInRecoils` recoil
 * temperatures. c = 1/8 for lin-perp-lin PGC and 1/16 for gray molasses
 * (smaller because dark states shelter the cold atoms).
 */
export function subDopplerTemperature(args: {
  atom: AtomId | AtomConst;
  stage: SubDopplerStage;
  detuningOverGamma: number;
  saturationPerBeam: number;
}): number {
  const line = coolingLine(args.atom);
  const c = SUBDOPPLER[args.stage].coefficient;
  const sTotal = 6 * args.saturationPerBeam;
  const omega2 = (line.gamma * line.gamma * sTotal) / 2;
  const delta = Math.abs(args.detuningOverGamma) * line.gamma;
  const t = (c * HBAR * omega2) / (KB * delta);
  const floor = SUBDOPPLER.floorInRecoils * recoilTemperature(line.wavelength, resolve(args.atom).massAmu);
  return Math.max(t, floor);
}

export type TimelineStage = {
  id: "mot" | "cmot" | "pgc" | "gray";
  label: string;
  /** Final temperature of the stage, K. */
  temperatureK: number;
  /** Relaxation rate towards that temperature, 1/s. */
  rate: number;
  durationS: number;
};

/**
 * Temperature against time through MOT, compressed MOT and sub-Doppler
 * cooling. Each stage relaxes the energy exponentially to its equilibrium
 * temperature at its own rate (friction rate for the Doppler stages, optical
 * pumping rate for the sub-Doppler stages). Samples are log spaced in
 * temperature, not in time.
 */
export function coolingTimeline(args: {
  mot: MotParams;
  cmot: { detuningOverGamma: number; saturationPerBeam: number; gradientGaussPerCm: number; durationS: number };
  pgc: { detuningOverGamma: number; saturationPerBeam: number; durationS: number };
  gray?: { detuningOverGamma: number; saturationPerBeam: number; durationS: number };
  startTemperatureK: number;
  samplesPerStage: number;
}): { t: Float64Array; temperatureK: Float64Array; stages: TimelineStage[]; boundaries: number[] } {
  const line = coolingLine(args.mot.atom);
  const stages: TimelineStage[] = [];
  const motLin = motLinear(args.mot);
  stages.push({
    id: "mot",
    label: "MOT",
    temperatureK: motTemperature(args.mot),
    rate: Math.max(motLin.dampingRate, 1),
    durationS: 20e-3,
  });
  const cm: MotParams = { ...args.mot, detuningOverGamma: args.cmot.detuningOverGamma, saturationPerBeam: args.cmot.saturationPerBeam, gradientGaussPerCm: args.cmot.gradientGaussPerCm };
  stages.push({
    id: "cmot",
    label: "Compressed MOT",
    temperatureK: motTemperature(cm),
    rate: Math.max(motLinear(cm).dampingRate, 1),
    durationS: args.cmot.durationS,
  });
  const subRate = (detuning: number, sPerBeam: number) =>
    scatterRate({ gamma: line.gamma, delta: detuning * line.gamma, sTotal: 6 * sPerBeam }) / 4;
  stages.push({
    id: "pgc",
    label: "Polarization gradient cooling",
    temperatureK: subDopplerTemperature({ atom: args.mot.atom, stage: "pgc", detuningOverGamma: args.pgc.detuningOverGamma, saturationPerBeam: args.pgc.saturationPerBeam }),
    rate: subRate(args.pgc.detuningOverGamma, args.pgc.saturationPerBeam),
    durationS: args.pgc.durationS,
  });
  if (args.gray) {
    stages.push({
      id: "gray",
      label: "Gray molasses",
      temperatureK: subDopplerTemperature({ atom: args.mot.atom, stage: "gray", detuningOverGamma: args.gray.detuningOverGamma, saturationPerBeam: args.gray.saturationPerBeam }),
      rate: subRate(args.gray.detuningOverGamma, args.gray.saturationPerBeam),
      durationS: args.gray.durationS,
    });
  }
  const n = args.samplesPerStage;
  const t = new Float64Array(stages.length * n + 1);
  const temp = new Float64Array(stages.length * n + 1);
  const boundaries: number[] = [0];
  let clock = 0;
  let current = args.startTemperatureK;
  t[0] = 0;
  temp[0] = current;
  stages.forEach((stage, si) => {
    const start = current;
    for (let i = 1; i <= n; i += 1) {
      const dt = (i / n) * stage.durationS;
      // Energy relaxation: E - E_eq decays as exp(-2 rate t) (velocity decays at the rate).
      current = stage.temperatureK + (start - stage.temperatureK) * Math.exp(-2 * stage.rate * dt);
      const idx = si * n + i;
      t[idx] = clock + dt;
      temp[idx] = current;
    }
    clock += stage.durationS;
    boundaries.push(clock);
  });
  return { t, temperatureK: temp, stages, boundaries };
}

/** Photon recoil velocity of the cooling line, m/s. */
export function recoilVelocity(atom: AtomId | AtomConst): number {
  const l = coolingLine(atom);
  return (HBAR * l.k) / l.mass;
}

/** Doppler shift k v at speed v for the cooling line, Hz. */
export function dopplerShiftHz(atom: AtomId | AtomConst, v: number): number {
  return (coolingLine(atom).k * v) / TWO_PI;
}

/** The speed of light, re-exported so panels convert wavelength to frequency in one place. */
export const SPEED_OF_LIGHT = C_LIGHT;
