import { HBAR, KB } from "./constants";

/**
 * Cooling beyond the Doppler limit.
 *
 * SIMPLIFIED MODEL, and the panel says so. Both methods are reduced to one
 * rate equation for the mean phonon number of a single mode,
 *   d nbar / dt = -W (nbar - nbar_cool) + nbar_dot_heating,
 * so nbar relaxes exponentially to nbar_cool + nbar_dot / W. The floors and
 * rates are the standard scalings, not a full master-equation solution:
 *  - resolved sideband cooling: nbar_cool = (Gamma / 2 omega)^2 from
 *    off-resonant excitation of the carrier (Wineland et al., J. Res. NIST
 *    103, 259 (1998)); W = 4 eta^2 Omega^2 / Gamma for a quenched red
 *    sideband (eta Omega << Gamma);
 *  - EIT cooling: nbar_cool = (Gamma / 4 Delta)^2 with the AC Stark shift
 *    tuned to the mode, Omega_c^2 = 4 omega Delta (Morigi et al., PRL 85,
 *    4458 (2000); Lechner et al., PRA 93, 053401 (2016)); rate
 *    W = eta^2 omega Gamma / Delta.
 */

/** P(n) for a thermal state with mean nbar, n = 0 .. nmax. */
export function thermalDistribution(nbar: number, nmax: number): Float64Array {
  const p = new Float64Array(nmax + 1);
  if (nbar <= 0) {
    p[0] = 1;
    return p;
  }
  const ratio = nbar / (1 + nbar);
  let v = 1 / (1 + nbar);
  for (let n = 0; n <= nmax; n += 1) {
    p[n] = v;
    v *= ratio;
  }
  return p;
}

export type RelaxationRun = {
  t: Float64Array;
  nbar: Float64Array;
  /** Steady-state mean phonon number the run relaxes towards. */
  floor: number;
  /** Cooling rate W, 1/s. */
  rate: number;
};

function relax(args: {
  start: number;
  cool: number;
  rate: number;
  heating: number;
  duration: number;
  samples: number;
}): RelaxationRun {
  const floor = args.cool + args.heating / args.rate;
  const t = new Float64Array(args.samples + 1);
  const nbar = new Float64Array(args.samples + 1);
  for (let i = 0; i <= args.samples; i += 1) {
    const time = (i / args.samples) * args.duration;
    t[i] = time;
    nbar[i] = floor + (args.start - floor) * Math.exp(-args.rate * time);
  }
  return { t, nbar, floor, rate: args.rate };
}

export type SidebandInput = {
  /** Mode angular frequency, rad/s. */
  omega: number;
  /** Linewidth of the cooling transition after any quenching, rad/s. */
  gamma: number;
  /** Lamb-Dicke parameter of the mode. */
  eta: number;
  /** Carrier Rabi frequency on the cooling transition, rad/s. */
  rabi: number;
  /** Anomalous heating rate, quanta per second. */
  heatingRate: number;
  startNbar: number;
  duration: number;
  samples: number;
};

export function sidebandCooling(p: SidebandInput): RelaxationRun {
  const rate = (4 * p.eta * p.eta * p.rabi * p.rabi) / p.gamma;
  return relax({
    start: p.startNbar,
    cool: (p.gamma / (2 * p.omega)) ** 2,
    rate,
    heating: p.heatingRate,
    duration: p.duration,
    samples: p.samples,
  });
}

export type EitInput = {
  gamma: number;
  omega: number;
  eta: number;
  /** Detuning of the control field from the excited state, rad/s. */
  delta: number;
  heatingRate: number;
  startNbar: number;
  duration: number;
  samples: number;
};

export function eitCooling(p: EitInput): RelaxationRun {
  const rate = (p.eta * p.eta * p.omega * p.gamma) / p.delta;
  return relax({
    start: p.startNbar,
    cool: (p.gamma / (4 * p.delta)) ** 2,
    rate,
    heating: p.heatingRate,
    duration: p.duration,
    samples: p.samples,
  });
}

export type Stage = {
  id: "thermal" | "doppler" | "sideband";
  label: string;
  nbar: number;
  temperatureK: number;
};

/** Mean phonon number of a mode at temperature T. */
export const nbarAtTemperature = (temperatureK: number, omega: number) =>
  Math.max(0, (KB * temperatureK) / (HBAR * omega) - 0.5);

/**
 * The three stages of preparing a ground-state ion: the loaded thermal ion,
 * Doppler cooling, then sideband cooling starting from the Doppler result.
 */
export function coolingProgression(args: {
  omega: number;
  dopplerTemperatureK: number;
  sideband: Omit<SidebandInput, "duration" | "samples" | "startNbar"> & { startNbar?: number };
  sidebandDuration: number;
  loadedTemperatureK?: number;
}): Stage[] {
  const loaded = args.loadedTemperatureK ?? 1000;
  const doppler = nbarAtTemperature(args.dopplerTemperatureK, args.omega);
  const sb = sidebandCooling({
    ...args.sideband,
    startNbar: doppler,
    duration: args.sidebandDuration,
    samples: 2,
  });
  const final = sb.nbar[sb.nbar.length - 1]!;
  return [
    { id: "thermal", label: "Just loaded", nbar: nbarAtTemperature(loaded, args.omega), temperatureK: loaded },
    { id: "doppler", label: "Doppler cooled", nbar: doppler, temperatureK: args.dopplerTemperatureK },
    {
      id: "sideband",
      label: "Sideband cooled",
      nbar: final,
      temperatureK: ((final + 0.5) * HBAR * args.omega) / KB,
    },
  ];
}
