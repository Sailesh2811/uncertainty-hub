import { useState } from "react";
import { Slider, Segmented, Toggle, Readouts, PanelNote, fmt } from "@lab-na/components/ui/Controls";
import { sim, useDerived, useSim } from "../../../systems/SimulationStore";
import { useExploration } from "../../../systems/ExplorationStore";
import { usePhysics } from "@lab-na/hooks/usePhysics";
import { NOISE, VACUUM } from "@lab-na/config/defaults";
import { TWO_PI } from "@lab-na/physics/constants";
import { defaultBudgetInput, type BudgetInput } from "@lab-na/physics/errorBudget";
import { compileZoned, defaultZoneParams } from "@lab-na/physics/schedule";
import { vacuumLifetime } from "@lab-na/physics/vacuum";
import { ATOMS } from "@lab-na/config/defaults";

/**
 * The error budget of a CZ gate and of the current circuit, from the sliders
 * of every other panel. Each bar is the infidelity that mechanism would cause
 * alone; first-order terms add. The gate terms integrate the Rydberg dynamics.
 */
export function useBudgetInput(): BudgetInput {
  const s = useSim((x) => x);
  const d = useDerived();
  const cryo = useExploration((x) => x.cryoLayer);
  const base = defaultBudgetInput();
  const atom = ATOMS[s.atom];
  const body = { qubits: s.circuit.qubits, gates: s.circuit.gates };
  const lifetime = vacuumLifetime(s.pressureMbar, s.tweezer.depthK, 300);
  const sched = compileZoned(body, defaultZoneParams(lifetime));
  return {
    ...base,
    atom: s.atom,
    n: s.rydberg.n,
    omega: d.rydberg.omega,
    protocol: s.rydberg.protocol,
    intermediateDetuning: TWO_PI * s.rydberg.intermediateDetuningHz,
    gammaIntermediate: TWO_PI * atom.lines[atom.coolingLine]!.gammaMhz * 1e6,
    legRatio: s.rydberg.lowerOverUpper,
    temperatureK: s.tweezer.temperatureK,
    cryo: cryo || s.cryo,
    pairSpacing: s.rydberg.pairSpacingM,
    intensityNoise: s.noise.intensity,
    laserNoise: TWO_PI * s.noise.laserHz,
    timing: s.noise.timing,
    pressureMbar: s.pressureMbar,
    depthK: s.tweezer.depthK,
    tweezerWavelength: s.tweezer.wavelengthNm * 1e-9,
    imaging: {
      detector: s.imaging.detector,
      scatterRate: s.imaging.scatterRate,
      efficiency: s.imaging.efficiency,
      exposureS: s.imaging.exposureMs * 1e-3,
      background: s.imaging.background,
      readNoise: s.imaging.readNoise,
      lossPerSecond: s.imaging.lossPerSecond,
    },
    circuit: {
      qubits: s.circuit.qubits,
      singleQubit: sched.singleQubitPulses,
      twoQubit: sched.twoQubitGates,
      threeQubit: sched.threeQubitGates,
      measurements: s.circuit.gates.filter((g) => g.kind === "measure").length,
      moves: sched.moves,
      totalTimeS: Math.max(sched.totalTimeS, 1e-4),
    },
  };
}

const COLORS = ["var(--warn)", "var(--cat-atom)", "var(--cat-laser)", "var(--cat-control)", "var(--readout)", "var(--cat-vacuum)", "var(--cat-support)", "var(--accent)", "var(--signal)", "var(--text-faint)"];

export function BudgetPanel() {
  const s = useSim((x) => x);
  const input = useBudgetInput();
  const [view, setView] = useState<"gate" | "circuit">("gate");
  const { data, pending } = usePhysics("gateBudget", { ...input, erasureFraction: s.noise.erasureFraction }, [JSON.stringify(input), s.noise.erasureFraction], 80);
  const terms = (view === "gate" ? data?.gateTerms : data?.circuitTerms) ?? [];
  const max = Math.max(...terms.map((t) => t.infidelity), 1e-9);
  const floor = 1e-8;
  const pos = (v: number) => Math.max(0, Math.log10(Math.max(v, floor) / floor)) / Math.max(Math.log10(max / floor), 0.1);
  return (
    <div className="sim-grid">
      <div className="sim-controls">
        <Segmented label="Show" value={view} options={[{ id: "gate", label: "One CZ gate" }, { id: "circuit", label: "Whole circuit" }]} onChange={setView} />
        <Slider id="b-spacing" label="Gate pair spacing" value={s.rydberg.pairSpacingM} min={2e-6} max={10e-6} step={0.1e-6} format={(v) => `${(v * 1e6).toFixed(1)} µm`} onChange={(v) => sim.set({ rydberg: { pairSpacingM: v } })} hint="Closer means a larger V over Ω, so a smaller blockade error." />
        <Slider id="b-omega" label="Rydberg Rabi frequency" value={s.rydberg.omegaHz} min={0.5e6} max={20e6} log format={fmt.hz} onChange={(v) => sim.set({ rydberg: { omegaHz: v } })} />
        <Slider id="b-int" label="Laser intensity noise" value={s.noise.intensity} min={0} max={NOISE.intensityRange[1]} step={0.0005} format={(v) => fmt.pct(v, 2)} onChange={(v) => sim.set({ noise: { intensity: v } })} />
        <Slider id="b-laser" label="Laser frequency noise" value={s.noise.laserHz} min={100} max={100e3} log format={fmt.hz} onChange={(v) => sim.set({ noise: { laserHz: v } })} hint="Rms, quasi-static during one gate." />
        <Slider id="b-temp" label="Atom temperature" value={s.tweezer.temperatureK} min={1e-6} max={100e-6} log format={(v) => `${(v * 1e6).toFixed(1)} µK`} onChange={(v) => sim.set({ tweezer: { temperatureK: v } })} />
        <Slider id="b-p" label="Chamber pressure" value={s.pressureMbar} min={VACUUM.pressureRangeMbar[0]} max={VACUUM.pressureRangeMbar[1]} log format={(v) => `${fmt.sci(v, 0)} mbar`} onChange={(v) => sim.set({ pressureMbar: v })} />
        <Slider id="b-era" label="Errors that show up as loss" value={s.noise.erasureFraction} min={0} max={0.98} step={0.01} format={(v) => fmt.pct(v, 0)} onChange={(v) => sim.set({ noise: { erasureFraction: v } })} hint="Rydberg decay can be detected as a lost atom, which turns an error into an erasure." />
        <Toggle label="Cold cell (4 K) variant" checked={s.cryo} onChange={(v) => sim.set({ cryo: v })} hint="Cuts blackbody transfers between Rydberg levels and lengthens the lifetime." />
        <Readouts
          items={[
            { label: "CZ fidelity", value: data ? fmt.pct(data.czFidelity, 2) : "...", note: pending ? "Updating" : `Gate time ${data ? fmt.us(data.gateTimeS) : "..."}` },
            { label: "Circuit fidelity", value: data ? fmt.pct(data.circuitFidelity, 1) : "...", note: `${input.circuit.twoQubit} CZ, ${input.circuit.singleQubit} single-qubit pulses, ${input.circuit.moves} moves.` },
            { label: "V / Ω at the pair spacing", value: data ? data.blockadeRatio.toFixed(0) : "..." },
            { label: "Rydberg lifetime", value: data ? fmt.us(data.rydbergLifetimeS) : "..." },
            { label: "Erasure conversion", value: data?.erasure ? `${fmt.sci(data.erasure.erasure, 1)} detectable, ${fmt.sci(data.erasure.residual, 1)} left` : "...", note: "The detectable part is flagged by the survival image." },
          ]}
        />
      </div>
      <div className="sim-plots">
        <figure className="plot budget" aria-label="Error budget, log scale">
          <figcaption className="eyebrow">{view === "gate" ? "Infidelity per CZ gate by source (log scale)" : "Infidelity over the circuit by source (log scale)"}</figcaption>
          <ul>
            {terms.map((t, i) => (
              <li key={t.id} title={t.note}>
                <span className="b-label">{t.label}</span>
                <span className="b-track">
                  <i style={{ width: `${Math.max(2, pos(t.infidelity) * 100)}%`, background: COLORS[i % COLORS.length] }} />
                </span>
                <b className="num">{fmt.sci(t.infidelity, 1)}</b>
              </li>
            ))}
          </ul>
        </figure>
        <p className="hint">
          Hover a bar for what sets it. At 1 GHz intermediate detuning, scattering from the intermediate state is the largest
          single term; a bigger detuning needs more laser power. Raising Ω shortens the gate (less decay) but needs a closer
          pair or higher n to keep V over Ω large.
        </p>
      </div>
      <PanelNote>
        Simplified model: first-order sum of independent mechanisms. The gate terms integrate the Rydberg dynamics with noise
        averaged over its distribution; loss, addressing and imaging terms are short analytic estimates (see the physics notes).
      </PanelNote>
    </div>
  );
}
