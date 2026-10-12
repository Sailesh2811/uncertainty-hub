/**
 * Optical tweezer physics: the dipole potential of a focused Gaussian beam
 * on an alkali or alkaline-earth atom.
 *
 * Model: the scalar ground state light shift from the dominant lines (the
 * two D lines of an alkali, the 1P1 and 3P1 lines of Yb and Sr), keeping the
 * counter-rotating terms (Grimm, Weidemuller and Ovchinnikov, Adv. At. Mol.
 * Opt. Phys. 42, 95 (2000), Eq. 10). Hyperfine structure is unresolved at
 * tweezer detunings, and vector and tensor shifts (zero for linear
 * polarization to the first order) are left out. This is a simplified model:
 * it ignores the many weak high-lying transitions, which matter at the
 * percent level for Yb and Sr.
 */
import { AMU, C_LIGHT, HBAR, KB, TWO_PI } from "./constants";
import { rayleighRange } from "./gaussian";
import { ATOMS, type AtomConst, type AtomId } from "../config/defaults";
import type { Rng } from "./rng";

const resolve = (atom: AtomId | AtomConst): AtomConst => (typeof atom === "string" ? ATOMS[atom] : atom);

/**
 * Potential energy per unit intensity at the focus, J / (W / m^2). Negative
 * means attractive (red detuned). Sum over lines j of
 * -(3 pi c^2 / 2) w_j Gamma_j / omega_j^3 (1 / (omega_j - omega) + 1 / (omega_j + omega)).
 */
export function potentialPerIntensity(atom: AtomId | AtomConst, wavelength: number): number {
  const a = resolve(atom);
  const w = (TWO_PI * C_LIGHT) / wavelength;
  let sum = 0;
  for (const line of a.lines) {
    const wj = (TWO_PI * C_LIGHT) / (line.wavelengthNm * 1e-9);
    const gamma = TWO_PI * line.gammaMhz * 1e6;
    sum += (line.weight * gamma) / (wj * wj * wj) * (1 / (wj - w) + 1 / (wj + w));
  }
  return -1.5 * Math.PI * C_LIGHT * C_LIGHT * sum;
}

/** Scalar polarizability in SI units (C m^2 / V), alpha = -2 U / E0^2 with I = c eps0 E0^2 / 2. */
export function polarizability(atom: AtomId | AtomConst, wavelength: number): number {
  // U = -alpha E0^2 / 4 = -alpha I / (2 c eps0)
  const EPS0 = 8.8541878128e-12;
  return (-2 * C_LIGHT * EPS0) * potentialPerIntensity(atom, wavelength);
}

/** Trap depth U0 (positive for an attractive trap), J, for total power P in a beam of waist w0. */
export function trapDepth(atom: AtomId | AtomConst, wavelength: number, waist: number, power: number): number {
  const i0 = (2 * power) / (Math.PI * waist * waist);
  return -potentialPerIntensity(atom, wavelength) * i0;
}

/** Power needed for the requested depth U0 (J). Infinity if the trap is repulsive. */
export function powerForDepth(atom: AtomId | AtomConst, wavelength: number, waist: number, depth: number): number {
  const pi = -potentialPerIntensity(atom, wavelength);
  if (pi <= 0) return Infinity;
  return (depth * Math.PI * waist * waist) / (2 * pi);
}

export type TrapFrequencies = {
  /** Radial angular frequency, rad/s: sqrt(4 U0 / (m w0^2)). */
  omegaR: number;
  /** Axial angular frequency, rad/s: sqrt(2 U0 / (m zR^2)). */
  omegaZ: number;
  zR: number;
};

/** Harmonic frequencies at the bottom of the trap. */
export function trapFrequencies(depth: number, waist: number, wavelength: number, massAmu: number): TrapFrequencies {
  const m = massAmu * AMU;
  const zR = rayleighRange(waist, wavelength);
  return {
    omegaR: Math.sqrt((4 * depth) / (m * waist * waist)),
    omegaZ: Math.sqrt((2 * depth) / (m * zR * zR)),
    zR,
  };
}

/**
 * Fractional radial frequency shift of an orbit of energy E (above the
 * bottom of the well). Quartic expansion of the Gaussian gives
 * delta omega / omega = -3 E / (8 U0): hotter atoms oscillate more slowly.
 */
export function anharmonicShift(energy: number, depth: number): number {
  return (-3 * energy) / (8 * depth);
}

/** Potential energy U(r, z) of the focused Gaussian trap, J (negative inside the trap). */
export function potentialAt(depth: number, waist: number, wavelength: number, r: number, z: number): number {
  const zR = rayleighRange(waist, wavelength);
  const s = 1 + (z * z) / (zR * zR);
  return (-depth / s) * Math.exp((-2 * r * r) / (waist * waist * s));
}

/** Recoil energy for one photon of the given wavelength, J. */
export function recoilEnergy(wavelength: number, massAmu: number): number {
  const k = TWO_PI / wavelength;
  return (HBAR * HBAR * k * k) / (2 * massAmu * AMU);
}

/** Recoil temperature T_r = hbar^2 k^2 / (m kB), K. */
export function recoilTemperature(wavelength: number, massAmu: number): number {
  return (2 * recoilEnergy(wavelength, massAmu)) / KB;
}

/**
 * Photon scattering rate at the focus, 1/s. For each line j:
 * (3 pi c^2 / (2 hbar omega_j^3)) (omega / omega_j)^3 w_j [Gamma_j / (omega_j - omega) + Gamma_j / (omega_j + omega)]^2 I
 * (Grimm et al., Eq. 11).
 */
export function scatteringRate(atom: AtomId | AtomConst, wavelength: number, waist: number, power: number): number {
  const a = resolve(atom);
  const i0 = (2 * power) / (Math.PI * waist * waist);
  const w = (TWO_PI * C_LIGHT) / wavelength;
  let rate = 0;
  for (const line of a.lines) {
    const wj = (TWO_PI * C_LIGHT) / (line.wavelengthNm * 1e-9);
    const gamma = TWO_PI * line.gammaMhz * 1e6;
    const bracket = gamma / (wj - w) + gamma / (wj + w);
    rate += line.weight * ((1.5 * Math.PI * C_LIGHT * C_LIGHT) / (HBAR * wj * wj * wj)) * Math.pow(w / wj, 3) * bracket * bracket;
  }
  return rate * i0;
}

/**
 * Heating rate from photon scattering, K/s. Each scattered photon deposits
 * about two recoil energies (absorption plus emission). In a harmonic trap
 * the energy is shared between kinetic and potential parts over three axes,
 * so the temperature rises by 2 E_r / (3 kB) per photon.
 */
export function scatteringHeating(atom: AtomId | AtomConst, wavelength: number, waist: number, power: number): number {
  const a = resolve(atom);
  const rate = scatteringRate(a, wavelength, waist, power);
  const lam = a.lines[a.coolingLine]!.wavelengthNm * 1e-9;
  return (2 * recoilEnergy(lam, a.massAmu) * rate) / (3 * KB);
}

/**
 * Effective detuning of the tweezer from the D lines, rad/s:
 * 1 / delta_eff = sum_j w_j / (omega_j - omega) over the lines (Kuhr et al.,
 * PRA 72, 023406 (2005)).
 */
export function effectiveDetuning(atom: AtomId | AtomConst, wavelength: number): number {
  const a = resolve(atom);
  const w = (TWO_PI * C_LIGHT) / wavelength;
  let inv = 0;
  for (const line of a.lines) {
    const wj = (TWO_PI * C_LIGHT) / (line.wavelengthNm * 1e-9);
    inv += line.weight / (wj - w);
  }
  return 1 / inv;
}

/**
 * Differential light shift between the two hyperfine clock states as a
 * fraction of the trap depth, eta = omega_hf / delta_eff. Zero for species
 * whose qubit is not a ground hyperfine pair.
 */
export function differentialEta(atom: AtomId | AtomConst, wavelength: number): number {
  const a = resolve(atom);
  if (a.hyperfineGhz === 0) return 0;
  return Math.abs((TWO_PI * a.hyperfineGhz * 1e9) / effectiveDetuning(a, wavelength));
}

/** Differential light shift, rad/s, at the bottom of a trap of depth U0 (J). */
export function differentialLightShift(atom: AtomId | AtomConst, wavelength: number, depth: number): number {
  return (differentialEta(atom, wavelength) * depth) / HBAR;
}

/**
 * Inhomogeneous dephasing time of the hyperfine qubit from the thermal
 * spread of the differential light shift, T2* = 0.97 * 2 hbar / (eta kB T)
 * (Kuhr et al. 2005). Infinity when eta = 0.
 */
export function dephasingT2Star(atom: AtomId | AtomConst, wavelength: number, temperature: number): number {
  const eta = differentialEta(atom, wavelength);
  if (eta === 0) return Infinity;
  return (0.97 * 2 * HBAR) / (eta * KB * temperature);
}

/**
 * Wavelengths between the first line and the next where the scalar light
 * shift changes sign (tune-out wavelengths), metres. For Rb the two-line
 * model puts it near 790 nm between the D1 and D2 lines.
 */
export function tuneOutWavelengths(atom: AtomId | AtomConst): number[] {
  const a = resolve(atom);
  const lams = a.lines.map((l) => l.wavelengthNm * 1e-9).sort((x, y) => x - y);
  const out: number[] = [];
  for (let i = 0; i + 1 < lams.length; i += 1) {
    let lo = lams[i]! * (1 + 1e-6);
    let hi = lams[i + 1]! * (1 - 1e-6);
    const flo = potentialPerIntensity(a, lo);
    const fhi = potentialPerIntensity(a, hi);
    if (flo * fhi > 0) continue;
    for (let k = 0; k < 80; k += 1) {
      const mid = 0.5 * (lo + hi);
      if (potentialPerIntensity(a, mid) * potentialPerIntensity(a, lo) > 0) lo = mid;
      else hi = mid;
    }
    out.push(0.5 * (lo + hi));
  }
  return out;
}

/** Lamb-Dicke parameter eta = k x0 with x0 = sqrt(hbar / (2 m omega)), for light of the given wavelength along the motion. */
export function lambDicke(wavelength: number, massAmu: number, omega: number): number {
  const k = TWO_PI / wavelength;
  return k * Math.sqrt(HBAR / (2 * massAmu * AMU * omega));
}

export type TweezerSummary = {
  depthJ: number;
  depthK: number;
  depthMhz: number;
  powerW: number;
  zR: number;
  omegaR: number;
  omegaZ: number;
  frequencyRHz: number;
  frequencyZHz: number;
  anharmonicity: number;
  scatterRate: number;
  heatingKPerS: number;
  eta: number;
  diffShiftHz: number;
  t2StarS: number;
  lambDickeR: number;
  repulsive: boolean;
};

export type TweezerInput = {
  atom: AtomId | AtomConst;
  wavelength: number;
  waist: number;
  /** Either the depth (J) or the power (W) is the control; depth wins if both given. */
  depthJ?: number;
  powerW?: number;
  temperature: number;
};

/** Everything the tweezer panel shows, from one set of inputs. */
export function tweezerSummary(input: TweezerInput): TweezerSummary {
  const a = resolve(input.atom);
  const power = input.depthJ !== undefined ? powerForDepth(a, input.wavelength, input.waist, input.depthJ) : (input.powerW ?? 0);
  const depth = input.depthJ ?? trapDepth(a, input.wavelength, input.waist, power);
  const f = trapFrequencies(Math.max(depth, 0), input.waist, input.wavelength, a.massAmu);
  const rate = Number.isFinite(power) ? scatteringRate(a, input.wavelength, input.waist, power) : 0;
  return {
    depthJ: depth,
    depthK: depth / KB,
    depthMhz: depth / (HBAR * TWO_PI) / 1e6,
    powerW: power,
    zR: f.zR,
    omegaR: f.omegaR,
    omegaZ: f.omegaZ,
    frequencyRHz: f.omegaR / TWO_PI,
    frequencyZHz: f.omegaZ / TWO_PI,
    anharmonicity: -anharmonicShift(KB * input.temperature, depth),
    scatterRate: rate,
    heatingKPerS: Number.isFinite(power) ? scatteringHeating(a, input.wavelength, input.waist, power) : 0,
    eta: differentialEta(a, input.wavelength),
    diffShiftHz: differentialLightShift(a, input.wavelength, depth) / TWO_PI,
    t2StarS: dephasingT2Star(a, input.wavelength, input.temperature),
    lambDickeR: lambDicke(a.lines[a.coolingLine]!.wavelengthNm * 1e-9, a.massAmu, f.omegaR),
    repulsive: depth <= 0,
  };
}

export type AtomTrajectory = {
  /** Sample times, s. */
  t: Float64Array;
  /** Positions x, y, z per sample, m. */
  x: Float64Array;
  y: Float64Array;
  z: Float64Array;
  /** Total energy per sample, J (kinetic plus potential, relative to the well bottom). */
  energy: Float64Array;
};

export type MotionInput = {
  depth: number;
  waist: number;
  wavelength: number;
  massAmu: number;
  temperature: number;
  duration: number;
  /** Number of RK4 steps; samples are recorded every step. */
  steps: number;
  rng: Rng;
};

/**
 * Classical atom in the full Gaussian potential, RK4. Initial positions and
 * velocities are drawn from the thermal distribution of the harmonic well.
 * Energy is conserved up to the integration error, which the tests check.
 */
export function integrateAtom(input: MotionInput): AtomTrajectory {
  const { depth, waist, wavelength, massAmu, temperature, duration, steps, rng } = input;
  const m = massAmu * AMU;
  const zR = rayleighRange(waist, wavelength);
  const omegaR = Math.sqrt((4 * depth) / (m * waist * waist));
  const omegaZ = Math.sqrt((2 * depth) / (m * zR * zR));
  const sigV = Math.sqrt((KB * temperature) / m);
  const sigR = sigV / omegaR;
  const sigZ = sigV / omegaZ;
  const state = new Float64Array([rng.normal() * sigR, rng.normal() * sigR, rng.normal() * sigZ, rng.normal() * sigV, rng.normal() * sigV, rng.normal() * sigV]);

  const accel = (s: Float64Array, out: Float64Array) => {
    const x = s[0]!;
    const y = s[1]!;
    const z = s[2]!;
    const sz = 1 + (z * z) / (zR * zR);
    const r2 = x * x + y * y;
    const w2 = waist * waist * sz;
    const e = Math.exp((-2 * r2) / w2);
    const u = (-depth / sz) * e;
    // F = -grad U
    const fr = (4 * u) / w2; // -dU/dx = -(U * -4 x / w2) = 4 U x / w2 with U < 0 gives a restoring force
    out[0] = s[3]!;
    out[1] = s[4]!;
    out[2] = s[5]!;
    out[3] = (fr * x) / m;
    out[4] = (fr * y) / m;
    // dU/dz = U * (-2 z / (zR^2 sz)) + U * (2 r2 / w2) * (2 z / (zR^2 sz)) -> from s-dependence
    const dsdz = (2 * z) / (zR * zR);
    const dUdz = u * (-dsdz / sz + (2 * r2 * dsdz) / (waist * waist * sz * sz));
    out[5] = -dUdz / m;
  };

  const n = steps;
  const dt = duration / n;
  const t = new Float64Array(n + 1);
  const xs = new Float64Array(n + 1);
  const ys = new Float64Array(n + 1);
  const zs = new Float64Array(n + 1);
  const energy = new Float64Array(n + 1);
  const k1 = new Float64Array(6);
  const k2 = new Float64Array(6);
  const k3 = new Float64Array(6);
  const k4 = new Float64Array(6);
  const tmp = new Float64Array(6);
  const record = (i: number) => {
    t[i] = i * dt;
    xs[i] = state[0]!;
    ys[i] = state[1]!;
    zs[i] = state[2]!;
    const v2 = state[3]! ** 2 + state[4]! ** 2 + state[5]! ** 2;
    energy[i] = 0.5 * m * v2 + potentialAt(depth, waist, wavelength, Math.hypot(state[0]!, state[1]!), state[2]!) + depth;
  };
  record(0);
  for (let i = 1; i <= n; i += 1) {
    accel(state, k1);
    for (let j = 0; j < 6; j += 1) tmp[j] = state[j]! + 0.5 * dt * k1[j]!;
    accel(tmp, k2);
    for (let j = 0; j < 6; j += 1) tmp[j] = state[j]! + 0.5 * dt * k2[j]!;
    accel(tmp, k3);
    for (let j = 0; j < 6; j += 1) tmp[j] = state[j]! + dt * k3[j]!;
    accel(tmp, k4);
    for (let j = 0; j < 6; j += 1) state[j] = state[j]! + (dt / 6) * (k1[j]! + 2 * k2[j]! + 2 * k3[j]! + k4[j]!);
    record(i);
  }
  return { t, x: xs, y: ys, z: zs, energy };
}
