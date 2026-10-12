import { createRng } from "./rng";

/**
 * The Molmer-Sorensen gate on two ions of a chain.
 *
 * Interaction picture, hbar = 1, spins in the sigma_x basis. A bichromatic
 * drive detuned by delta from a motional sideband couples the spins to mode m
 *   H(t) = sum_m (g1_m sigma_x1 + g2_m sigma_x2)(a_m e^{-i delta_m t} + a_m^dag e^{+i delta_m t})
 * with g_i = eta_i Omega_i / 2 (Lamb-Dicke parameter times the per-tone Rabi
 * frequency, halved). Every sigma_x eigenstate s sees a driven oscillator with
 * lambda_s = s1 g1 + s2 g2, whose evolution is exact (Magnus series stops at
 * second order because the commutator is a c-number):
 *   U_s(t) = exp(i Phi_s(t)) D(alpha_s(t)),
 *   alpha_s(t) = -(lambda_s / delta)(e^{i delta t} - 1),
 *   Phi_s(t)   = (lambda_s / delta)^2 (delta t - sin delta t).
 * The loop alpha(t) closes at tau = 2 pi / delta. The phase difference between
 * the s = +-(g1+g2) and s = +-(g1-g2) branches is the entangling angle
 *   chi(t) = 2 g1 g2 (delta t - sin delta t) / delta^2,
 * which reaches pi/4 at tau when g1 g2 = delta^2 / 16, i.e. Omega = delta /
 * (2 eta) for identical ions. That is exp(i pi/4 sigma_x sigma_x), the
 * maximally entangling gate.
 *
 * Several modes (the chain has 2N of them) simply multiply: each contributes
 * its own displacement and phase, so spectator modes are treated exactly.
 * The initial motional state of each mode is thermal, for which
 * <D(gamma)> = exp(-|gamma|^2 (nbar + 1/2)). Heating is a random classical
 * force, applied as random displacement kicks and averaged by Monte Carlo
 * (SIMPLIFIED: heating is not folded into the thermal factor and kicks are
 * independent of the drive). Not modelled: carrier and off-resonant
 * couplings, Lamb-Dicke nonlinearity, laser noise (see `budget.ts`).
 *
 * Time-domain exactness is checked against brute-force Fock-space
 * propagation in the tests (`fockPropagate`).
 */

export type MsMode = {
  /** Detuning of the drive from this mode, rad/s (mu - omega_m). */
  detuning: number;
  /** Couplings g_i of ions 1 and 2 to this mode, rad/s. */
  g1: number;
  g2: number;
  /** Initial mean phonon number of the mode. */
  nbar: number;
  /** Anomalous heating rate of the mode, quanta per second. */
  heatingRate: number;
};

type Complex = [number, number];

/** Displacement and phase accumulated over [ta, tb]. */
function interval(lambda: number, delta: number, ta: number, tb: number) {
  const dt = tb - ta;
  if (Math.abs(delta) * dt < 1e-6) {
    // Small-detuning limit: alpha = -i lambda integral exp(i delta t) dt.
    return {
      alpha: [-lambda * dt * Math.sin(delta * ta), -lambda * dt * Math.cos(delta * ta)] as Complex,
      phase: (lambda * lambda * delta * dt ** 3) / 6,
    };
  }
  const f = -lambda / delta;
  const re = f * (Math.cos(delta * tb) - Math.cos(delta * ta));
  const im = f * (Math.sin(delta * tb) - Math.sin(delta * ta));
  return {
    alpha: [re, im] as Complex,
    phase: ((lambda / delta) ** 2) * (delta * dt - Math.sin(delta * dt)),
  };
}

/** Displacement and phase of one branch from the vacuum at time t. */
export function msBranchState(lambda: number, delta: number, t: number): { alpha: Complex; phase: number } {
  return interval(lambda, delta, 0, t);
}

/** Entangling angle chi(t), the coefficient of sigma_x sigma_x in the exponent. */
export function msEntanglingPhase(g1: number, g2: number, delta: number, t: number): number {
  return (2 * g1 * g2 * (delta * t - Math.sin(delta * t))) / (delta * delta);
}

/** Couplings that give a maximally entangling gate in one loop, for a given coupling ratio. */
export function idealCoupling(delta: number, eta1: number, eta2: number): { g1: number; g2: number } {
  const root = Math.abs(delta) / 4;
  const r = Math.sqrt(eta1 / eta2);
  return { g1: root * r, g2: root / r };
}

/** The phase-space curve alpha(t) of one branch over one gate, for plotting. */
export function msLoop(lambda: number, delta: number, points: number) {
  const tau = (2 * Math.PI) / delta;
  const re = new Float64Array(points + 1);
  const im = new Float64Array(points + 1);
  for (let i = 0; i <= points; i += 1) {
    const a = msBranchState(lambda, delta, (i / points) * tau).alpha;
    re[i] = a[0];
    im[i] = a[1];
  }
  return { re, im };
}

type Branch = { s1: number; s2: number };
const BRANCHES: Branch[] = [
  { s1: 1, s2: 1 },
  { s1: 1, s2: -1 },
  { s1: -1, s2: 1 },
  { s1: -1, s2: -1 },
];

const INV_SQRT2 = Math.SQRT1_2;
/** Amplitude of the z-basis state (down = 0, up = 1) on the x eigenstate sx. */
const zOnX = (z: 0 | 1, sx: number) => (z === 1 ? INV_SQRT2 : sx * INV_SQRT2);

/** Initial state |down down> in the sigma_x basis. */
const initial = BRANCHES.map((b) => zOnX(0, b.s1) * zOnX(0, b.s2));

export type MsInput = {
  modes: MsMode[];
  /** Nominal gate time, s. */
  tau: number;
  /** Evaluation time, s. Defaults to tau. */
  t?: number;
};

export type MsEvolution = {
  /** Z-basis populations of the two spins. */
  populations: { dd: number; uu: number; mixed: number };
  /** Largest |alpha| left in any mode on any branch. */
  residualDisplacement: number;
  /** Fidelity with exp(i pi/4 sigma_x sigma_x)|down down>. */
  fidelity: number;
  /** Diagonal of the spin density matrix in the x basis, for the branch bars. */
  entanglingPhase: number;
};

type Op = { mode: number; time: number; kick?: Complex };

/**
 * Builds the 4x4 reduced spin density matrix at time t, with optional kicks
 * (heating samples) already placed. Returns the matrix as flat re/im arrays.
 */
function spinDensity(modes: MsMode[], t: number, kicks: Op[]) {
  const nb = BRANCHES.length;
  // State per branch and mode: alpha and an accumulated phase.
  const alpha: Complex[][] = BRANCHES.map(() => modes.map(() => [0, 0] as Complex));
  const phase = new Float64Array(nb);
  const last = modes.map(() => 0);

  const compose = (b: number, m: number, add: Complex) => {
    const a = alpha[b]![m]!;
    // D(add) D(a) = D(a + add) exp(i Im(add conj(a))).
    phase[b] = phase[b]! + (add[1] * a[0] - add[0] * a[1]);
    alpha[b]![m] = [a[0] + add[0], a[1] + add[1]];
  };
  const advance = (m: number, to: number) => {
    const mode = modes[m]!;
    for (let b = 0; b < nb; b += 1) {
      const br = BRANCHES[b]!;
      const lambda = br.s1 * mode.g1 + br.s2 * mode.g2;
      const step = interval(lambda, mode.detuning, last[m]!, to);
      phase[b] = phase[b]! + step.phase;
      compose(b, m, step.alpha);
    }
    last[m] = to;
  };

  const ordered = [...kicks].sort((x, y) => x.time - y.time);
  for (const op of ordered) {
    if (op.time >= t) continue;
    advance(op.mode, op.time);
    for (let b = 0; b < nb; b += 1) compose(b, op.mode, op.kick!);
  }
  for (let m = 0; m < modes.length; m += 1) advance(m, t);

  const re = new Float64Array(nb * nb);
  const im = new Float64Array(nb * nb);
  let resid = 0;
  for (let b = 0; b < nb; b += 1) {
    for (let m = 0; m < modes.length; m += 1) resid = Math.max(resid, Math.hypot(alpha[b]![m]![0], alpha[b]![m]![1]));
  }
  for (let a = 0; a < nb; a += 1) {
    for (let b = 0; b < nb; b += 1) {
      let ph = phase[a]! - phase[b]!;
      let damp = 1;
      for (let m = 0; m < modes.length; m += 1) {
        const x = alpha[a]![m]!;
        const y = alpha[b]![m]!;
        // <D(-alpha_b) D(alpha_a)>_thermal.
        ph += y[0] * x[1] - y[1] * x[0];
        const dx = x[0] - y[0];
        const dy = x[1] - y[1];
        damp *= Math.exp(-(dx * dx + dy * dy) * (modes[m]!.nbar + 0.5));
      }
      const amp = initial[a]! * initial[b]! * damp;
      re[a * nb + b] = amp * Math.cos(ph);
      im[a * nb + b] = amp * Math.sin(ph);
    }
  }
  return { re, im, residualDisplacement: resid };
}

function quantities(re: Float64Array, im: Float64Array, residual: number, modes: MsMode[], t: number): MsEvolution {
  const nb = BRANCHES.length;
  const prob = (amps: number[]) => {
    let s = 0;
    for (let a = 0; a < nb; a += 1) for (let b = 0; b < nb; b += 1) s += amps[a]! * amps[b]! * re[a * nb + b]!;
    return s;
  };
  const zState = (z1: 0 | 1, z2: 0 | 1) => BRANCHES.map((b) => zOnX(z1, b.s1) * zOnX(z2, b.s2));
  const dd = prob(zState(0, 0));
  const uu = prob(zState(1, 1));
  const du = prob(zState(0, 1));
  const ud = prob(zState(1, 0));

  // Target: exp(i pi/4 sx sx)|dd>. Amplitudes are real times a phase, so the
  // fidelity is sum conj(T_a) rho_ab T_b with T_a = c_a exp(i pi/4 s1 s2).
  let fid = 0;
  for (let a = 0; a < nb; a += 1) {
    const ba = BRANCHES[a]!;
    const pa = (Math.PI / 4) * ba.s1 * ba.s2;
    for (let b = 0; b < nb; b += 1) {
      const bb = BRANCHES[b]!;
      const pb = (Math.PI / 4) * bb.s1 * bb.s2;
      const ca = initial[a]!;
      const cb = initial[b]!;
      const d = pb - pa;
      // conj(T_a) T_b = ca cb exp(i (pb - pa)); take the real part of rho * that.
      fid += ca * cb * (re[a * nb + b]! * Math.cos(d) - im[a * nb + b]! * Math.sin(d));
    }
  }
  const m0 = modes[0];
  return {
    populations: { dd, uu, mixed: du + ud },
    residualDisplacement: residual,
    fidelity: fid,
    entanglingPhase: m0 ? msEntanglingPhase(m0.g1, m0.g2, m0.detuning, t) : 0,
  };
}

/** The deterministic evolution (no heating) at time t. */
export function msEvolve(input: MsInput): MsEvolution {
  const t = input.t ?? input.tau;
  const { re, im, residualDisplacement } = spinDensity(input.modes, t, []);
  return quantities(re, im, residualDisplacement, input.modes, t);
}

/**
 * Bell-state fidelity at the end of the gate, including heating by Monte
 * Carlo. Each trial draws `kicksPerMode` displacement kicks at random times
 * with total mean square size heatingRate * tau for the mode.
 */
export function msFidelity(input: {
  modes: MsMode[];
  tau: number;
  trials?: number;
  seed?: number;
  kicksPerMode?: number;
}): { fidelity: number; residualDisplacement: number } {
  const base = msEvolve({ modes: input.modes, tau: input.tau });
  const heating = input.modes.some((m) => m.heatingRate > 0);
  if (!heating) return { fidelity: base.fidelity, residualDisplacement: base.residualDisplacement };

  const trials = input.trials ?? 200;
  const kpm = input.kicksPerMode ?? 12;
  const rng = createRng(input.seed ?? 7);
  let sum = 0;
  for (let n = 0; n < trials; n += 1) {
    const kicks: Op[] = [];
    input.modes.forEach((mode, m) => {
      if (mode.heatingRate <= 0) return;
      const sd = Math.sqrt((mode.heatingRate * input.tau) / kpm / 2);
      for (let k = 0; k < kpm; k += 1) {
        kicks.push({ mode: m, time: rng.next() * input.tau, kick: [sd * rng.normal(), sd * rng.normal()] });
      }
    });
    const { re, im, residualDisplacement } = spinDensity(input.modes, input.tau, kicks);
    sum += quantities(re, im, residualDisplacement, input.modes, input.tau).fidelity;
  }
  return { fidelity: sum / trials, residualDisplacement: base.residualDisplacement };
}

/**
 * Brute-force check: evolves the vacuum of one oscillator under the driven
 * Hamiltonian lambda (a e^{-i delta t} + a^dag e^{i delta t}) in a truncated
 * Fock space with RK4, with no use of the closed form.
 */
export function fockPropagate(args: { lambda: number; delta: number; t: number; cutoff: number; steps: number }) {
  const n = args.cutoff;
  const re = new Float64Array(n);
  const im = new Float64Array(n);
  re[0] = 1;
  const h = args.t / args.steps;

  const deriv = (time: number, r: Float64Array, i: Float64Array, dr: Float64Array, di: Float64Array) => {
    const c = Math.cos(args.delta * time);
    const s = Math.sin(args.delta * time);
    // H = lambda (a e^{-i d t} + a^dag e^{i d t}); psi' = -i H psi.
    for (let k = 0; k < n; k += 1) {
      // (a psi)_k = sqrt(k+1) psi_{k+1}; (a^dag psi)_k = sqrt(k) psi_{k-1}.
      let hr = 0;
      let hi = 0;
      if (k + 1 < n) {
        const f = args.lambda * Math.sqrt(k + 1);
        // psi * e^{-i d t}
        hr += f * (r[k + 1]! * c + i[k + 1]! * s);
        hi += f * (i[k + 1]! * c - r[k + 1]! * s);
      }
      if (k > 0) {
        const f = args.lambda * Math.sqrt(k);
        hr += f * (r[k - 1]! * c - i[k - 1]! * s);
        hi += f * (i[k - 1]! * c + r[k - 1]! * s);
      }
      dr[k] = hi;
      di[k] = -hr;
    }
  };

  const k1r = new Float64Array(n);
  const k1i = new Float64Array(n);
  const k2r = new Float64Array(n);
  const k2i = new Float64Array(n);
  const k3r = new Float64Array(n);
  const k3i = new Float64Array(n);
  const k4r = new Float64Array(n);
  const k4i = new Float64Array(n);
  const tr = new Float64Array(n);
  const ti = new Float64Array(n);
  for (let step = 0; step < args.steps; step += 1) {
    const t0 = step * h;
    deriv(t0, re, im, k1r, k1i);
    for (let k = 0; k < n; k += 1) {
      tr[k] = re[k]! + (h / 2) * k1r[k]!;
      ti[k] = im[k]! + (h / 2) * k1i[k]!;
    }
    deriv(t0 + h / 2, tr, ti, k2r, k2i);
    for (let k = 0; k < n; k += 1) {
      tr[k] = re[k]! + (h / 2) * k2r[k]!;
      ti[k] = im[k]! + (h / 2) * k2i[k]!;
    }
    deriv(t0 + h / 2, tr, ti, k3r, k3i);
    for (let k = 0; k < n; k += 1) {
      tr[k] = re[k]! + h * k3r[k]!;
      ti[k] = im[k]! + h * k3i[k]!;
    }
    deriv(t0 + h, tr, ti, k4r, k4i);
    for (let k = 0; k < n; k += 1) {
      re[k] = re[k]! + (h / 6) * (k1r[k]! + 2 * k2r[k]! + 2 * k3r[k]! + k4r[k]!);
      im[k] = im[k]! + (h / 6) * (k1i[k]! + 2 * k2i[k]! + 2 * k3i[k]! + k4i[k]!);
    }
  }

  return {
    re,
    im,
    /** Re <e^{i phase} D(alpha) 0 | psi>, which is 1 only if both alpha and phase are right. */
    overlapWithCoherent(alpha: Complex, phase: number): number {
      const mag2 = alpha[0] * alpha[0] + alpha[1] * alpha[1];
      const norm = Math.exp(-mag2 / 2);
      const arg = Math.atan2(alpha[1], alpha[0]);
      const r = Math.sqrt(mag2);
      let or = 0;
      let fact = 1;
      for (let k = 0; k < n; k += 1) {
        if (k > 0) fact *= Math.sqrt(k);
        const amp = (norm * r ** k) / fact;
        const ang = k * arg + phase;
        // conj(coherent_k) * psi_k
        const cr = amp * Math.cos(ang);
        const ci = amp * Math.sin(ang);
        or += cr * re[k]! + ci * im[k]!;
      }
      return or;
    },
  };
}

export type GateModeInput = {
  /** Mode angular frequencies, rad/s. */
  freqs: ArrayLike<number>;
  /** Lamb-Dicke parameters of the two gate ions in every mode. */
  etaA: ArrayLike<number>;
  etaB: ArrayLike<number>;
  /** Index of the mode the gate drives. */
  target: number;
  /** Nominal gate time, s. */
  tau: number;
  /** Fractional error of the drive detuning. */
  detuningError: number;
  nbar: number;
  /** Heating rate of the centre-of-mass mode, quanta per second; other modes get a fifth of it. */
  heatingRate: number;
};

/**
 * The mode list of a gate on two ions of a chain. The gate drives the target
 * mode at detuning delta = 2 pi / tau, with the drive strength set so the
 * target loop alone gives a maximally entangling gate (g_a g_b = delta^2 / 16,
 * g_i = eta_i Omega / 2, one Omega for both ions). Every other mode is a
 * spectator at its own detuning and is included exactly. The target mode is
 * returned first.
 */
export function msGateModes(input: GateModeInput): { modes: MsMode[]; omegaRabi: number; delta: number } {
  const n = input.freqs.length;
  const delta = (2 * Math.PI) / input.tau;
  const t = input.target;
  const product = Math.max(Math.abs(input.etaA[t]! * input.etaB[t]!), 1e-12);
  const omegaRabi = delta / (2 * Math.sqrt(product));
  const wt = input.freqs[t]!;
  const modes: MsMode[] = [];
  for (let m = 0; m < n; m += 1) {
    modes.push({
      detuning: delta * (1 + input.detuningError) + (wt - input.freqs[m]!),
      g1: (input.etaA[m]! * omegaRabi) / 2,
      g2: (input.etaB[m]! * omegaRabi) / 2,
      nbar: input.nbar,
      heatingRate: m === 0 ? input.heatingRate : input.heatingRate * 0.2,
    });
  }
  const first = modes.splice(t, 1)[0]!;
  return { modes: [first, ...modes], omegaRabi, delta };
}

/**
 * Scans the gate time around its nominal value and returns the best. Changing
 * tau changes both the detuning and the drive strength, which moves every
 * spectator loop; some values close them, which is how gate times are chosen
 * on real multi-ion chains.
 */
export function tuneGateTime(input: GateModeInput & { span: number; points: number }): { tau: number; fidelity: number } {
  let best = { tau: input.tau, fidelity: -1 };
  for (let k = 0; k < input.points; k += 1) {
    const tau = input.tau * (1 - input.span + (2 * input.span * k) / (input.points - 1));
    const { modes } = msGateModes({ ...input, tau });
    const f = msFidelity({ modes, tau, trials: 40, seed: 5 }).fidelity;
    if (f > best.fidelity) best = { tau, fidelity: f };
  }
  return best;
}
