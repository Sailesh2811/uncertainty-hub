/**
 * Rydberg CZ gate between two atoms, and its multi-qubit relatives.
 *
 * Each atom has the computational states |0> and |1> and the Rydberg state
 * |r>; only |1> is coupled to |r> by the drive (|0> is far detuned, left
 * out). A gate is a drive Omega e^{i phi(t)} on one or both atoms with
 * detuning Delta, an interaction V between |rr>, and decay gamma of |r>
 * (non-Hermitian term -i gamma / 2). For each computational input the
 * evolution lives in a space of at most four states, {|11>, |r1>, |1r>,
 * |rr>}, which is integrated with RK4. With V -> infinity |rr> is dropped
 * (perfect blockade).
 *
 * Fidelity is the average gate fidelity of the 4 by 4 diagonal map onto a CZ
 * up to single-qubit Z rotations, (|Tr(U_ideal^dagger U)|^2 + Tr U^dagger U) / 20
 * with the best local phases (Pedersen, Moller and Molmer, Phys. Lett. A 367,
 * 47 (2007); Jandura and Pupillo, Quantum 6, 712 (2022)); leakage to |r> at
 * the end of the pulse counts as error. Simplified model: no motion, no
 * hyperfine structure, no light shift of |0>, and quasi-static noise.
 */
import { jacobiEigen } from "./linalg";
import { TWO_PI } from "./constants";
import { buildSystem, groundState, evolve, type System } from "./manybody";
import type { Lattice } from "./lattice";

export type Drive2 = { omegaA: number; omegaB: number; delta: number; phaseA: number; phaseB: number };
export type GatePulse = {
  duration: number;
  at: (t: number) => Drive2;
  /** Times at which the drive jumps (piecewise-constant pulses); the integrator restarts there. */
  breaks?: number[];
};

export type GateEnv = {
  /** Interaction of |rr>, rad/s. Infinity means perfect blockade. */
  V: number;
  /** Decay rate of the Rydberg state, 1/s. */
  gamma: number;
  /** Static detuning offsets of atoms A and B (Doppler shifts), rad/s. */
  deltaA: number;
  deltaB: number;
  /** Detuning common to both atoms (laser frequency offset), rad/s. */
  deltaCommon: number;
  /** Relative error of the Rabi frequency (intensity error), 0 = none. */
  amp: number;
  /** Relative error of the pulse duration. */
  timing: number;
};

export const IDEAL_ENV: GateEnv = { V: Infinity, gamma: 0, deltaA: 0, deltaB: 0, deltaCommon: 0, amp: 0, timing: 0 };

type Complex = [number, number];

const cabs = (a: Complex) => Math.hypot(a[0], a[1]);
const carg = (a: Complex) => Math.atan2(a[1], a[0]);

/**
 * RK4 integration of i dpsi/dt = H(t) psi for a small complex system. H is
 * built by `fill` at each time. `breaks` are times where the drive jumps; the
 * steps are laid out segment by segment so no step straddles a jump, and the
 * drive is sampled strictly inside the segment.
 */
function integrateSmall(
  dim: number,
  fill: (t: number, hr: Float64Array, hi: Float64Array) => void,
  psi0: Complex[],
  T: number,
  steps: number,
  onStep?: (t: number, psi: Complex[]) => void,
  breaks: number[] = [],
): Complex[] {
  const re = new Float64Array(dim);
  const im = new Float64Array(dim);
  psi0.forEach((c, i) => {
    re[i] = c[0];
    im[i] = c[1];
  });
  const hr = new Float64Array(dim * dim);
  const hi = new Float64Array(dim * dim);
  const k = Array.from({ length: 4 }, () => ({ re: new Float64Array(dim), im: new Float64Array(dim) }));
  const tmpR = new Float64Array(dim);
  const tmpI = new Float64Array(dim);
  let lo = 0;
  let hiT = T;
  const deriv = (t: number, pr: Float64Array, pi: Float64Array, out: { re: Float64Array; im: Float64Array }) => {
    const margin = 1e-9 * (hiT - lo);
    fill(Math.min(Math.max(t, lo + margin), hiT - margin), hr, hi);
    for (let a = 0; a < dim; a += 1) {
      let sr = 0;
      let si = 0;
      for (let b = 0; b < dim; b += 1) {
        sr += hr[a * dim + b]! * pr[b]! - hi[a * dim + b]! * pi[b]!;
        si += hr[a * dim + b]! * pi[b]! + hi[a * dim + b]! * pr[b]!;
      }
      // dpsi/dt = -i (H psi)
      out.re[a] = si;
      out.im[a] = -sr;
    }
  };
  const snapshot = () => Array.from({ length: dim }, (_, i) => [re[i]!, im[i]!] as Complex);
  if (onStep) onStep(0, snapshot());
  const edges = [0, ...breaks.filter((b) => b > 0 && b < T), T];
  for (let seg = 0; seg + 1 < edges.length; seg += 1) {
    lo = edges[seg]!;
    hiT = edges[seg + 1]!;
    const n = Math.max(8, Math.round((steps * (hiT - lo)) / T));
    const dt = (hiT - lo) / n;
    for (let step = 0; step < n; step += 1) {
      const t = lo + step * dt;
      deriv(t, re, im, k[0]!);
      for (let a = 0; a < dim; a += 1) {
        tmpR[a] = re[a]! + 0.5 * dt * k[0]!.re[a]!;
        tmpI[a] = im[a]! + 0.5 * dt * k[0]!.im[a]!;
      }
      deriv(t + dt / 2, tmpR, tmpI, k[1]!);
      for (let a = 0; a < dim; a += 1) {
        tmpR[a] = re[a]! + 0.5 * dt * k[1]!.re[a]!;
        tmpI[a] = im[a]! + 0.5 * dt * k[1]!.im[a]!;
      }
      deriv(t + dt / 2, tmpR, tmpI, k[2]!);
      for (let a = 0; a < dim; a += 1) {
        tmpR[a] = re[a]! + dt * k[2]!.re[a]!;
        tmpI[a] = im[a]! + dt * k[2]!.im[a]!;
      }
      deriv(t + dt, tmpR, tmpI, k[3]!);
      for (let a = 0; a < dim; a += 1) {
        re[a] = re[a]! + (dt / 6) * (k[0]!.re[a]! + 2 * k[1]!.re[a]! + 2 * k[2]!.re[a]! + k[3]!.re[a]!);
        im[a] = im[a]! + (dt / 6) * (k[0]!.im[a]! + 2 * k[1]!.im[a]! + 2 * k[2]!.im[a]! + k[3]!.im[a]!);
      }
      if (onStep) onStep(t + dt, snapshot());
    }
  }
  return snapshot();
}

/** Largest Rabi frequency in the pulse, rad/s. */
function peakRabi(pulse: GatePulse): number {
  let m = 0;
  const probe = 24;
  for (let i = 0; i <= probe; i += 1) {
    const d = pulse.at((i / probe) * pulse.duration);
    m = Math.max(m, Math.abs(d.omegaA), Math.abs(d.omegaB));
  }
  return m;
}

/**
 * Above V = 30 Omega the doubly excited state |rr> is eliminated
 * adiabatically: it adds a light shift -|c|^2 / (V - ...) to the singly
 * excited states and a coupling between them, accurate to order (Omega / V)^3.
 * This keeps the cost independent of V, which is typically several hundred
 * times Omega at a few micrometres.
 */
const ELIMINATE_ABOVE = 30;

function eliminates(pulse: GatePulse, env: GateEnv): boolean {
  return Number.isFinite(env.V) && env.V >= ELIMINATE_ABOVE * peakRabi(pulse);
}

function stepCount(pulse: GatePulse, env: GateEnv): number {
  let rate = 0;
  const probe = 24;
  for (let i = 0; i <= probe; i += 1) {
    const d = pulse.at((i / probe) * pulse.duration);
    rate = Math.max(rate, Math.abs(d.omegaA), Math.abs(d.omegaB), Math.abs(d.delta) + Math.abs(env.deltaA) + Math.abs(env.deltaB) + Math.abs(env.deltaCommon));
  }
  if (Number.isFinite(env.V) && !eliminates(pulse, env)) rate = Math.max(rate, Math.abs(env.V));
  // The phase modulation of the optimal pulse is slow compared with Omega, so the Rabi frequency sets the step.
  return Math.min(200_000, Math.max(400, Math.ceil((pulse.duration * rate) / 0.08)));
}

export type Amplitudes = { a00: Complex; a01: Complex; a10: Complex; a11: Complex };

type TwoLevelTrace = { t: number[]; p1: number[]; pr: number[]; bloch: [number, number, number][]; amp: Complex[] };
type FourLevelTrace = { t: number[]; p11: number[]; pW: number[]; prr: number[]; amp: Complex[] };

function scaled(pulse: GatePulse, env: GateEnv) {
  const T = pulse.duration * (1 + env.timing);
  const at = (t: number) => {
    const d = pulse.at(t / (1 + env.timing));
    return { ...d, omegaA: d.omegaA * (1 + env.amp), omegaB: d.omegaB * (1 + env.amp) };
  };
  const breaks = (pulse.breaks ?? []).map((b) => b * (1 + env.timing));
  return { T, at, breaks };
}

function twoLevel(pulse: GatePulse, env: GateEnv, atom: "A" | "B", trace: boolean): { amp: Complex; trace?: TwoLevelTrace } {
  const { T, at, breaks } = scaled(pulse, env);
  const steps = stepCount(pulse, env);
  const offset = atom === "A" ? env.deltaA : env.deltaB;
  const fill = (t: number, hr: Float64Array, hi: Float64Array) => {
    const d = at(t);
    const omega = atom === "A" ? d.omegaA : d.omegaB;
    const phase = atom === "A" ? d.phaseA : d.phaseB;
    hr.fill(0);
    hi.fill(0);
    // basis {|1>, |r>}: <r|H|1> = (Omega / 2) e^{i phi}
    hr[1 * 2 + 0] = (omega / 2) * Math.cos(phase);
    hi[1 * 2 + 0] = (omega / 2) * Math.sin(phase);
    hr[0 * 2 + 1] = hr[1 * 2 + 0]!;
    hi[0 * 2 + 1] = -hi[1 * 2 + 0]!;
    hr[1 * 2 + 1] = -(d.delta + env.deltaCommon + offset);
    hi[1 * 2 + 1] = -env.gamma / 2;
  };
  const tr: TwoLevelTrace = { t: [], p1: [], pr: [], bloch: [], amp: [] };
  const final = integrateSmall(
    2,
    fill,
    [
      [1, 0],
      [0, 0],
    ],
    T,
    steps,
    trace
      ? (t, psi) => {
          const [g, r] = [psi[0]!, psi[1]!];
          tr.t.push(t);
          tr.p1.push(g[0] ** 2 + g[1] ** 2);
          tr.pr.push(r[0] ** 2 + r[1] ** 2);
          // Bloch vector of (g, r) with |g> at the bottom: x = 2 Re(g* r), y = 2 Im(g* r), z = |r|^2 - |g|^2
          const gr: Complex = [g[0] * r[0] + g[1] * r[1], g[0] * r[1] - g[1] * r[0]];
          tr.bloch.push([2 * gr[0], 2 * gr[1], r[0] ** 2 + r[1] ** 2 - (g[0] ** 2 + g[1] ** 2)]);
          tr.amp.push([g[0], g[1]]);
        }
      : undefined,
    breaks,
  );
  return { amp: final[0]!, ...(trace ? { trace: tr } : {}) };
}

function fourLevel(pulse: GatePulse, env: GateEnv, trace: boolean): { amp: Complex; trace?: FourLevelTrace } {
  const { T, at, breaks } = scaled(pulse, env);
  const steps = stepCount(pulse, env);
  const eliminate = eliminates(pulse, env);
  const blockade = !Number.isFinite(env.V) || eliminate;
  const dim = blockade ? 3 : 4;
  const fill = (t: number, hr: Float64Array, hi: Float64Array) => {
    const d = at(t);
    hr.fill(0);
    hi.fill(0);
    const cA: Complex = [(d.omegaA / 2) * Math.cos(d.phaseA), (d.omegaA / 2) * Math.sin(d.phaseA)];
    const cB: Complex = [(d.omegaB / 2) * Math.cos(d.phaseB), (d.omegaB / 2) * Math.sin(d.phaseB)];
    const set = (row: number, col: number, c: Complex) => {
      hr[row * dim + col] = c[0];
      hi[row * dim + col] = c[1];
      hr[col * dim + row] = c[0];
      hi[col * dim + row] = -c[1];
    };
    // 0: |11>, 1: |r1>, 2: |1r>, 3: |rr>
    set(1, 0, cA);
    set(2, 0, cB);
    const dl = d.delta + env.deltaCommon;
    hr[1 * dim + 1] = -(dl + env.deltaA);
    hi[1 * dim + 1] = -env.gamma / 2;
    hr[2 * dim + 2] = -(dl + env.deltaB);
    hi[2 * dim + 2] = -env.gamma / 2;
    if (eliminate) {
      // Effective terms from |rr>: denominator V - (mean single-excitation detuning).
      const dn = env.V - dl - (env.deltaA + env.deltaB) / 2;
      const add = (row: number, col: number, c: Complex) => {
        hr[row * dim + col] = hr[row * dim + col]! + c[0] / dn;
        hi[row * dim + col] = hi[row * dim + col]! + c[1] / dn;
      };
      // diag: -|c|^2 / dn on |r1> (atom B excites to rr) and |1r>
      add(1, 1, [-(cB[0] ** 2 + cB[1] ** 2), 0]);
      add(2, 2, [-(cA[0] ** 2 + cA[1] ** 2), 0]);
      // off diagonal: H_eff[r1][1r] = -conj(cB) cA / dn, and its conjugate
      const off: Complex = [-(cB[0] * cA[0] + cB[1] * cA[1]), -(cB[0] * cA[1] - cB[1] * cA[0])];
      add(1, 2, off);
      add(2, 1, [off[0], -off[1]]);
    }
    if (!blockade) {
      set(3, 1, cB);
      set(3, 2, cA);
      hr[3 * dim + 3] = -(2 * dl + env.deltaA + env.deltaB) + env.V;
      hi[3 * dim + 3] = -env.gamma;
    }
  };
  const tr: FourLevelTrace = { t: [], p11: [], pW: [], prr: [], amp: [] };
  const psi0: Complex[] = Array.from({ length: dim }, (_, i) => (i === 0 ? [1, 0] : [0, 0]) as Complex);
  const final = integrateSmall(
    dim,
    fill,
    psi0,
    T,
    steps,
    trace
      ? (t, psi) => {
          const p = (c: Complex) => c[0] ** 2 + c[1] ** 2;
          tr.t.push(t);
          tr.p11.push(p(psi[0]!));
          tr.pW.push(p(psi[1]!) + p(psi[2]!));
          tr.prr.push(dim === 4 ? p(psi[3]!) : 0);
          tr.amp.push([psi[0]![0], psi[0]![1]]);
        }
      : undefined,
    breaks,
  );
  return { amp: final[0]!, ...(trace ? { trace: tr } : {}) };
}

/** Final amplitudes of the four computational inputs staying in place. */
export function gateAmplitudes(pulse: GatePulse, env: GateEnv): Amplitudes {
  return {
    a00: [1, 0],
    a01: twoLevel(pulse, env, "B", false).amp,
    a10: twoLevel(pulse, env, "A", false).amp,
    a11: fourLevel(pulse, env, false).amp,
  };
}

/** Conditional phase arg(a11) - arg(a01) - arg(a10) + arg(a00), wrapped to [0, 2 pi). */
export function conditionalPhase(a: Amplitudes): number {
  const raw = carg(a.a11) - carg(a.a01) - carg(a.a10) + carg(a.a00);
  return ((raw % TWO_PI) + TWO_PI) % TWO_PI;
}

/** Average gate fidelity to CZ up to single-qubit Z rotations. */
export function gateFidelity(a: Amplitudes): number {
  const phi = conditionalPhase(a);
  const trace = cabs(a.a00) + cabs(a.a01) + cabs(a.a10) - cabs(a.a11) * Math.cos(phi);
  const traceIm = -cabs(a.a11) * Math.sin(phi);
  const t2 = trace * trace + traceIm * traceIm;
  const norm = [a.a00, a.a01, a.a10, a.a11].reduce((s, c) => s + cabs(c) ** 2, 0);
  return (t2 + norm) / 20;
}

/** Jaksch protocol: pi on atom A, 2 pi on atom B, pi on atom A. Total time 4 pi / Omega. */
export function jaksch(omega: number): GatePulse {
  const t1 = Math.PI / omega;
  const t2 = (2 * Math.PI) / omega;
  const T = 2 * t1 + t2;
  return {
    duration: T,
    breaks: [t1, t1 + t2],
    at: (t) => {
      const first = t < t1 || t >= t1 + t2;
      return { omegaA: first ? omega : 0, omegaB: first ? 0 : omega, delta: 0, phaseA: 0, phaseB: 0 };
    },
  };
}

export type OptimalParams = {
  /** Phase modulation amplitude, rad. */
  A: number;
  /** Modulation frequency over Omega. */
  omegaRatio: number;
  phi0: number;
  /** Linear phase ramp rate (a constant detuning) over Omega. */
  delta0: number;
  /** Pulse length times Omega. */
  omegaT: number;
};

/**
 * Starting point of the search for the single-pulse global gate: constant
 * Omega and a phase phi(t) = A cos(omega t - phi0) + delta0 t, with a total
 * area near Omega T = 7.6, the time reported for the time-optimal gate by
 * Jandura and Pupillo, Quantum 6, 712 (2022) and used in Evered et al.,
 * Nature 622, 268 (2023). The numbers below are only the seed: the optimizer
 * refines them against the fidelity computed here, and the refined set is what
 * the app uses.
 */
export const OPTIMAL_SEED: OptimalParams = { A: TWO_PI * 0.1122, omegaRatio: 1.0431, phi0: -0.7318, delta0: 0.3779, omegaT: 7.6126 };

/** Single global pulse with the phase profile of `p`, at Rabi frequency omega. */
export function globalPulse(omega: number, p: OptimalParams): GatePulse {
  return {
    duration: p.omegaT / omega,
    at: (t) => {
      const phase = p.A * Math.cos(p.omegaRatio * omega * t - p.phi0) + p.delta0 * omega * t;
      return { omegaA: omega, omegaB: omega, delta: 0, phaseA: phase, phaseB: phase };
    },
  };
}

/** Infidelity of a phase-modulated global pulse in the ideal limit (Omega = 1). */
function idealInfidelity(p: OptimalParams): number {
  if (p.omegaT < 3 || p.omegaT > 20) return 1;
  return 1 - gateFidelity(gateAmplitudes(globalPulse(1, p), IDEAL_ENV));
}

function nelderMead(f: (x: number[]) => number, x0: number[], step: number[], iterations: number): { x: number[]; fx: number } {
  const n = x0.length;
  let simplex: { x: number[]; f: number }[] = [{ x: x0.slice(), f: f(x0) }];
  for (let i = 0; i < n; i += 1) {
    const x = x0.slice();
    x[i] = x[i]! + step[i]!;
    simplex.push({ x, f: f(x) });
  }
  for (let it = 0; it < iterations; it += 1) {
    simplex.sort((a, b) => a.f - b.f);
    const best = simplex[0]!;
    const worst = simplex[n]!;
    const centroid = Array.from({ length: n }, (_, j) => simplex.slice(0, n).reduce((s, v) => s + v.x[j]!, 0) / n);
    const along = (k: number) => centroid.map((c, j) => c + k * (worst.x[j]! - c));
    const refl = along(-1);
    const fr = f(refl);
    if (fr < best.f) {
      const exp = along(-2);
      const fe = f(exp);
      simplex[n] = fe < fr ? { x: exp, f: fe } : { x: refl, f: fr };
    } else if (fr < simplex[n - 1]!.f) {
      simplex[n] = { x: refl, f: fr };
    } else {
      const con = fr < worst.f ? along(-0.5) : along(0.5);
      const fc = f(con);
      if (fc < Math.min(fr, worst.f)) simplex[n] = { x: con, f: fc };
      else simplex = simplex.map((v, i) => (i === 0 ? v : { x: v.x.map((c, j) => best.x[j]! + 0.5 * (c - best.x[j]!)), f: NaN })).map((v) => (Number.isNaN(v.f) ? { x: v.x, f: f(v.x) } : v));
    }
    if (Math.abs(simplex[n]!.f - simplex[0]!.f) < 1e-13 && it > 40) break;
  }
  simplex.sort((a, b) => a.f - b.f);
  return { x: simplex[0]!.x, fx: simplex[0]!.f };
}

let cachedOptimal: { params: OptimalParams; fidelity: number } | null = null;

/**
 * Time-optimal single-pulse CZ in the perfect blockade limit, found by
 * Nelder-Mead on the five parameters of the ansatz starting from the
 * literature values (and their sign variants). Cached; depends only on
 * dimensionless parameters because the pulse scales with Omega.
 */
export function optimalPulseParams(): { params: OptimalParams; fidelity: number } {
  if (cachedOptimal) return cachedOptimal;
  const toVec = (p: OptimalParams) => [p.A, p.omegaRatio, p.phi0, p.delta0, p.omegaT];
  const fromVec = (x: number[]): OptimalParams => ({ A: x[0]!, omegaRatio: x[1]!, phi0: x[2]!, delta0: x[3]!, omegaT: x[4]! });
  const variants: OptimalParams[] = [];
  for (const sa of [1, -1]) {
    for (const sd of [1, -1]) {
      variants.push({ ...OPTIMAL_SEED, A: sa * OPTIMAL_SEED.A, delta0: sd * OPTIMAL_SEED.delta0, phi0: sa * sd * OPTIMAL_SEED.phi0 });
    }
  }
  let best = { x: toVec(OPTIMAL_SEED), fx: Infinity };
  for (const v of variants) {
    const start = toVec(v);
    const f0 = idealInfidelity(v);
    if (f0 > 0.05 && best.fx < 1e-3) continue;
    const run = nelderMead((x) => idealInfidelity(fromVec(x)), start, [0.05, 0.03, 0.1, 0.03, 0.05], 600);
    if (run.fx < best.fx) best = run;
    if (best.fx < 1e-7) break;
  }
  cachedOptimal = { params: fromVec(best.x), fidelity: 1 - best.fx };
  return cachedOptimal;
}

/** Time-optimal global CZ pulse at the given Rabi frequency. */
export function optimalPulse(omega: number): GatePulse {
  return globalPulse(omega, optimalPulseParams().params);
}

/** Total time of each protocol, s. */
export function gateTime(protocol: "jaksch" | "optimal", omega: number): number {
  return protocol === "jaksch" ? (4 * Math.PI) / omega : optimalPulseParams().params.omegaT / omega;
}

export function makePulse(protocol: "jaksch" | "optimal", omega: number): GatePulse {
  return protocol === "jaksch" ? jaksch(omega) : optimalPulse(omega);
}

/** Nodes and weights of the Gauss-Hermite rule for a standard normal, n points, through the Jacobi solver. */
export function normalQuadrature(n: number): { z: number[]; w: number[] } {
  if (n === 1) return { z: [0], w: [1] };
  const m = new Float64Array(n * n);
  for (let k = 1; k < n; k += 1) {
    const off = Math.sqrt(k / 2);
    m[(k - 1) * n + k] = off;
    m[k * n + (k - 1)] = off;
  }
  const e = jacobiEigen(m, n);
  const z: number[] = [];
  const w: number[] = [];
  for (let i = 0; i < n; i += 1) {
    z.push(Math.SQRT2 * e.values[i]!);
    w.push(e.vectors[0 * n + i]! ** 2);
  }
  return { z, w };
}

export type Noise = {
  /** Doppler rms detuning of each atom, rad/s. */
  sigmaDoppler: number;
  /** rms laser detuning common to both atoms (laser phase noise, slow part), rad/s. */
  sigmaLaser: number;
  /** rms relative intensity error. */
  sigmaAmp: number;
  /** Relative timing error (applied as plus and minus). */
  timing: number;
};

/** Gate fidelity averaged over the quasi-static noise by Gauss-Hermite quadrature. */
export function averagedFidelity(pulse: GatePulse, env: GateEnv, noise: Noise, nodes = { doppler: 4, laser: 3, amp: 3 }): number {
  const nD = noise.sigmaDoppler > 0 ? nodes.doppler : 1;
  const nL = noise.sigmaLaser > 0 ? nodes.laser : 1;
  const nA = noise.sigmaAmp > 0 ? nodes.amp : 1;
  const qD = normalQuadrature(nD);
  const qL = normalQuadrature(nL);
  const qA = normalQuadrature(nA);
  const timings = noise.timing > 0 ? [-noise.timing, noise.timing] : [0];
  let total = 0;
  for (let a = 0; a < nD; a += 1) {
    for (let b = 0; b < nD; b += 1) {
      for (let c = 0; c < nL; c += 1) {
        for (let d = 0; d < nA; d += 1) {
          for (const tm of timings) {
            const w = qD.w[a]! * qD.w[b]! * qL.w[c]! * qA.w[d]!;
            const f = gateFidelity(
              gateAmplitudes(pulse, {
                ...env,
                deltaA: env.deltaA + qD.z[a]! * noise.sigmaDoppler,
                deltaB: env.deltaB + qD.z[b]! * noise.sigmaDoppler,
                deltaCommon: env.deltaCommon + qL.z[c]! * noise.sigmaLaser,
                amp: env.amp + qA.z[d]! * noise.sigmaAmp,
                timing: tm,
              }),
            );
            total += (w * f) / timings.length;
          }
        }
      }
    }
  }
  return total;
}

export type ErrorBreakdown = {
  protocol: "jaksch" | "optimal";
  gateTimeS: number;
  idealFidelity: number;
  /** Infidelity from each mechanism alone (the others off). */
  terms: { id: "blockade" | "decay" | "doppler" | "laser" | "intensity" | "timing" | "scattering"; label: string; infidelity: number }[];
  /** All mechanisms on together. */
  totalFidelity: number;
};

/**
 * Where the gate error comes from, one mechanism at a time and all together.
 * `scatterRate` is the photon scattering rate from the intermediate state of
 * the two-photon drive (1/s); it is added as a loss rate over the gate time
 * since the three-level model does not contain that state.
 */
export function errorBreakdown(args: {
  protocol: "jaksch" | "optimal";
  omega: number;
  V: number;
  gamma: number;
  noise: Noise;
  scatterRate: number;
}): ErrorBreakdown {
  const pulse = makePulse(args.protocol, args.omega);
  const T = pulse.duration;
  const idealF = gateFidelity(gateAmplitudes(pulse, IDEAL_ENV));
  const only = (env: Partial<GateEnv>, noise: Partial<Noise> = {}) =>
    1 - averagedFidelity(pulse, { ...IDEAL_ENV, ...env }, { sigmaDoppler: 0, sigmaLaser: 0, sigmaAmp: 0, timing: 0, ...noise });
  const base = 1 - idealF;
  const diff = (x: number) => Math.max(0, x - base);
  const scatter = Math.min(1, args.scatterRate * T * 0.8);
  const terms: ErrorBreakdown["terms"] = [
    { id: "blockade", label: "Finite blockade", infidelity: diff(only({ V: args.V })) },
    { id: "decay", label: "Rydberg decay", infidelity: diff(only({ gamma: args.gamma })) },
    { id: "doppler", label: "Doppler dephasing", infidelity: diff(only({}, { sigmaDoppler: args.noise.sigmaDoppler })) },
    { id: "laser", label: "Laser phase noise", infidelity: diff(only({}, { sigmaLaser: args.noise.sigmaLaser })) },
    { id: "intensity", label: "Laser intensity noise", infidelity: diff(only({}, { sigmaAmp: args.noise.sigmaAmp })) },
    { id: "timing", label: "Pulse timing", infidelity: diff(only({}, { timing: args.noise.timing })) },
    { id: "scattering", label: "Intermediate state scattering", infidelity: scatter },
  ];
  const all = averagedFidelity(pulse, { ...IDEAL_ENV, V: args.V, gamma: args.gamma }, args.noise, { doppler: 3, laser: 2, amp: 2 });
  return { protocol: args.protocol, gateTimeS: T, idealFidelity: idealF, terms, totalFidelity: Math.max(0, all - scatter) };
}

/** Fidelity of the CZ against finite blockade strength V / Omega, for the plot. */
export function fidelityVsBlockade(protocol: "jaksch" | "optimal", omega: number, ratios: number[], gamma = 0): number[] {
  const pulse = makePulse(protocol, omega);
  return ratios.map((r) => gateFidelity(gateAmplitudes(pulse, { ...IDEAL_ENV, V: r * omega, gamma })));
}

export type GateTrajectory = {
  t: Float64Array;
  /** Single-atom input |01>: populations of |1> and |r> and the Bloch vector. */
  single: { p1: Float64Array; pr: Float64Array; bloch: [number, number, number][] };
  /** Two-atom input |11>: populations of |11>, the single-excitation manifold and |rr>. */
  pair: { p11: Float64Array; pW: Float64Array; prr: Float64Array };
  /** Phase of the |11> amplitude minus twice the phase of the |01> amplitude, unwrapped, rad. */
  conditionalPhase: Float64Array;
  amplitudes: Amplitudes;
  fidelity: number;
};

/** Time evolution for the plots: populations, Bloch vector and the building conditional phase. */
export function gateTrajectory(pulse: GatePulse, env: GateEnv): GateTrajectory {
  const one = twoLevel(pulse, env, "B", true);
  const two = fourLevel(pulse, env, true);
  const a01 = one.trace!;
  const a11 = two.trace!;
  const n = a01.t.length;
  const phase = new Float64Array(n);
  let prev = 0;
  for (let i = 0; i < n; i += 1) {
    const raw = carg(a11.amp[i]!) - 2 * carg(a01.amp[i]!);
    let v = raw;
    while (v - prev > Math.PI) v -= TWO_PI;
    while (v - prev < -Math.PI) v += TWO_PI;
    phase[i] = v;
    prev = v;
  }
  const amplitudes = gateAmplitudes(pulse, env);
  return {
    t: Float64Array.from(a01.t),
    single: { p1: Float64Array.from(a01.p1), pr: Float64Array.from(a01.pr), bloch: a01.bloch },
    pair: { p11: Float64Array.from(a11.p11), pW: Float64Array.from(a11.pW), prr: Float64Array.from(a11.prr) },
    conditionalPhase: phase,
    amplitudes,
    fidelity: gateFidelity(amplitudes),
  };
}

export type ErasureConversion = {
  /** Total gate error. */
  error: number;
  /** Part of the error that is converted to a detected erasure. */
  erasure: number;
  /** Error left as undetected Pauli errors. */
  residual: number;
};

/**
 * Erasure conversion: if a fraction f of the errors (decay out of |r> to a
 * state that can be told apart from the qubit) is flagged by a mid-circuit
 * check, those shots can be discarded or corrected, and only the rest
 * remains as a hidden error. Wu et al., Nat. Commun. 13, 4657 (2022) project
 * about 98 percent for Yb; Scholl et al. and Ma et al. (Nature 2023)
 * measured about half.
 */
export function erasureConversion(error: number, fractionDetected: number): ErasureConversion {
  return { error, erasure: error * fractionDetected, residual: error * (1 - fractionDetected) };
}

export type BlockadeGate = {
  atoms: number;
  /** Phase of each computational input after the sequence, rad, indexed by bitmask of |1> atoms. */
  phases: Float64Array;
  /** Magnitudes of the returning amplitude (1 = no leakage). */
  magnitudes: Float64Array;
  /** Phase coefficient of each subset of atoms from the Mobius transform of the phase table; the full-set entry is the genuine multi-body phase. */
  cluster: Float64Array;
  /** The multi-body phase of all atoms, wrapped to (-pi, pi]. */
  multiBodyPhase: number;
  /** Mean of |amplitude|^2 over the inputs: how much stays in the computational space. */
  returnProbability: number;
};

/**
 * Star-geometry controlled-phase gate with k controls and one target at the
 * centre: pi pulses on all controls together, a 2 pi pulse on the target,
 * pi on the controls again. The controls sit on a ring of radius 0.75 R_b so
 * each blockades the target but they do not blockade each other. Run with
 * the many-body solver for every input bitmask (atoms in |0> are not driven).
 * Pair phases between the target and a control appear alongside the
 * multi-body phase; `cluster` separates them.
 */
export function blockadeStarGate(args: { controls: number; omega: number; blockadeRadius: number; finiteBlockade: boolean; c6?: number }): BlockadeGate {
  const k = args.controls;
  const n = k + 1;
  // atoms 0..k-1 are controls, atom k the target
  const x = new Float64Array(n);
  const y = new Float64Array(n);
  const z = new Float64Array(n);
  const ringRadius = 0.75 * args.blockadeRadius;
  for (let i = 0; i < k; i += 1) {
    x[i] = ringRadius * Math.cos((TWO_PI * i) / k);
    y[i] = ringRadius * Math.sin((TWO_PI * i) / k);
  }
  const lattice: Lattice = { kind: "custom", n, x, y, z, spacing: ringRadius };
  const c6 = args.c6 ?? args.omega * Math.pow(args.blockadeRadius, 6);
  const phases = new Float64Array(1 << n);
  const magnitudes = new Float64Array(1 << n);
  const segments: { atoms: number[]; angle: number }[] = [
    { atoms: Array.from({ length: k }, (_, i) => i), angle: Math.PI },
    { atoms: [k], angle: 2 * Math.PI },
    { atoms: Array.from({ length: k }, (_, i) => i), angle: Math.PI },
  ];
  for (let input = 0; input < 1 << n; input += 1) {
    let psi: ReturnType<typeof groundState> | null = null;
    let sys: System | null = null;
    for (const seg of segments) {
      const scale = new Float64Array(n);
      for (const a of seg.atoms) if (input & (1 << a)) scale[a] = 1;
      const next = buildSystem({
        lattice,
        c6: args.finiteBlockade ? c6 : 0,
        mode: args.finiteBlockade ? "full" : "blockade",
        blockadeRadius: args.blockadeRadius,
        rabiScale: scale,
      });
      if (!psi) psi = groundState(next);
      sys = next;
      if (scale.some((s) => s > 0)) {
        evolve(
          next,
          psi,
          () => ({ omega: args.omega, delta: 0, phase: 0 }),
          { duration: seg.angle / args.omega, omegaMax: args.omega, deltaMax: 0, samples: 1, onSample: () => undefined },
        );
      }
    }
    const amp: Complex = [psi!.re[0]!, psi!.im[0]!];
    phases[input] = carg(amp);
    magnitudes[input] = cabs(amp);
    void sys;
  }
  // Mobius transform over subsets: cluster[S] = sum_{T subset S} (-1)^{|S|-|T|} phase[T], phases unwrapped relative to the empty set.
  const total = 1 << n;
  const rel = new Float64Array(total);
  for (let s = 0; s < total; s += 1) rel[s] = phases[s]! - phases[0]!;
  const cluster = Float64Array.from(rel);
  for (let bit = 0; bit < n; bit += 1) {
    for (let s = 0; s < total; s += 1) if (s & (1 << bit)) cluster[s] = cluster[s]! - cluster[s ^ (1 << bit)]!;
  }
  const wrap = (v: number) => {
    let w = ((v % TWO_PI) + TWO_PI) % TWO_PI;
    if (w > Math.PI) w -= TWO_PI;
    return w;
  };
  const all = total - 1;
  let ret = 0;
  for (let s = 0; s < total; s += 1) ret += magnitudes[s]! ** 2;
  return { atoms: n, phases, magnitudes, cluster, multiBodyPhase: wrap(cluster[all]!), returnProbability: ret / total };
}
