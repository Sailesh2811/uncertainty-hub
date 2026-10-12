import { msGateModes, type GateModeInput } from "@lab-ti/physics/msGate";
import type { Derived, SimState } from "./SimulationStore";

/**
 * Turns the chain and the gate settings into the mode list the
 * Molmer-Sorensen model needs (see `physics/msGate.ts`). SIMPLIFIED: heating
 * is assigned to every mode, the full rate on the centre-of-mass mode and a
 * fifth of it on the others.
 */
export function gateInput(state: SimState, derived: Derived): GateModeInput {
  const c = derived.chain;
  const n = c.n;
  const [a, b] = state.gate.pair;
  const target = Math.min(state.gate.modeIndex, n - 1);
  return {
    freqs: Array.from(c.axial.freqs, (f) => f * c.omegaZ),
    etaA: Array.from({ length: n }, (_, m) => c.etaAxial[a * n + m]!),
    etaB: Array.from({ length: n }, (_, m) => c.etaAxial[b * n + m]!),
    target,
    tau: state.gate.timeS,
    detuningError: state.gate.detuningError,
    nbar: state.gate.nbar,
    heatingRate: state.gate.heatingRate,
  };
}

export function gateModel(state: SimState, derived: Derived) {
  const input = gateInput(state, derived);
  const { modes, omegaRabi, delta } = msGateModes(input);
  const c = derived.chain;
  const n = c.n;
  const [a, b] = state.gate.pair;
  return {
    modes,
    tau: input.tau,
    delta,
    omegaRabi,
    eta: [c.etaAxial[a * n + input.target]!, c.etaAxial[b * n + input.target]!] as [number, number],
    targetFreq: input.freqs[input.target]!,
    target: input.target,
  };
}
