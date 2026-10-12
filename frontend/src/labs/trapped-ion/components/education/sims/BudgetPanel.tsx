import { Slider, Readouts, PanelNote, fmt } from "@lab-ti/components/ui/Controls";
import { sim, useDerived, useSim } from "@lab-ti/systems/SimulationStore";
import { usePhysics } from "@lab-ti/hooks/usePhysics";
import { GATE, NOISE, VACUUM } from "@lab-ti/config/defaults";
import { SPECIES } from "@lab-ti/data/species";
import { TWO_PI } from "@lab-ti/physics/constants";
import { defaultBudgetInput, type BudgetInput } from "@lab-ti/physics/budget";

/**
 * The error budget of one two-qubit gate, from the current sliders. Each bar is
 * the infidelity that mechanism would cause alone; the terms add to first
 * order. Heating, residual motion and intensity noise come from the gate model
 * itself, not from a fitted formula.
 */
export function useBudgetInput(): BudgetInput {
  const s = useSim((x) => x);
  const d = useDerived();
  const base = defaultBudgetInput();
  const sp = SPECIES[s.species];
  const model = d.chain;
  const [a, b] = s.gate.pair;
  return {
    ...base,
    gateTime: s.gate.timeS,
    eta: Math.max(((model.etaAxial[a * model.n] ?? 0.1) + (model.etaAxial[b * model.n] ?? 0.1)) / 2, 0.01),
    nbar: s.gate.nbar,
    heatingRate: s.gate.heatingRate,
    detuningError: (TWO_PI / s.gate.timeS) * s.gate.detuningError,
    intensityNoise: s.noise.intensity,
    phaseNoise: s.noise.phase,
    fieldNoiseGauss: s.qubit.sigmaFieldGauss,
    fieldBiasGauss: s.qubit.fieldGauss,
    transition: sp.qubit.kind === "hyperfine clock" ? "clock" : "zeeman",
    beamWaist: s.noise.beamWaist,
    ionSpacing: Math.max(model.minSpacingM, 1e-6),
    pressureMbar: s.pressureMbar,
    chainSize: model.n,
    gamma: TWO_PI * sp.cooling.gammaMHz * 1e6,
  };
}

const COLORS = ["var(--warn)", "var(--cat-trap)", "var(--cat-laser)", "var(--cat-ion)", "var(--readout)", "var(--cat-control)", "var(--cat-vacuum)", "var(--cat-support)"];

export function BudgetPanel() {
  const s = useSim((x) => x);
  const input = useBudgetInput();
  const { data } = usePhysics("budget", input, [JSON.stringify(input)], 60);
  const terms = data?.terms ?? [];
  const max = Math.max(...terms.map((t) => t.infidelity), 1e-9);
  const floor = 1e-9;
  const pos = (v: number) => Math.max(0, Math.log10(Math.max(v, floor) / floor)) / Math.log10(max / floor);
  const sp = SPECIES[s.species];
  return (
    <div className="sim-grid">
      <div className="sim-controls">
        <Slider id="b-heat" label="Heating rate" value={s.gate.heatingRate} min={GATE.heatingRange[0]} max={GATE.heatingRange[1]} step={10} format={(v) => `${v.toFixed(0)} /s`} onChange={(v) => sim.set({ gate: { heatingRate: v } })} />
        <Slider id="b-tau" label="Gate time" value={s.gate.timeS} min={GATE.timeRangeS[0]} max={GATE.timeRangeS[1]} log format={fmt.us} onChange={(v) => sim.set({ gate: { timeS: v } })} />
        <Slider id="b-int" label="Laser intensity noise" value={s.noise.intensity} min={0} max={NOISE.intensityRange[1]} step={0.0005} format={(v) => fmt.pct(v, 2)} onChange={(v) => sim.set({ noise: { intensity: v } })} />
        <Slider id="b-ph" label="Laser phase noise" value={s.noise.phase} min={0} max={NOISE.phaseRange[1]} step={0.001} format={(v) => `${v.toFixed(3)} rad`} onChange={(v) => sim.set({ noise: { phase: v } })} />
        <Slider id="b-b" label="Magnetic field noise" value={s.qubit.sigmaFieldGauss} min={NOISE.fieldRangeGauss[0]} max={NOISE.fieldRangeGauss[1]} log format={(v) => `${fmt.sci(v, 1)} G`} onChange={(v) => sim.set({ qubit: { sigmaFieldGauss: v } })} />
        <Slider id="b-w" label="Addressing beam waist" value={s.noise.beamWaist} min={NOISE.beamWaistRange[0]} max={NOISE.beamWaistRange[1]} step={0.1e-6} format={(v) => `${(v * 1e6).toFixed(1)} µm`} onChange={(v) => sim.set({ noise: { beamWaist: v } })} hint="Wider beams touch the neighbors." />
        <Slider id="b-p" label="Chamber pressure" value={s.pressureMbar} min={VACUUM.pressureRangeMbar[0]} max={VACUUM.pressureRangeMbar[1]} log format={(v) => `${fmt.sci(v, 0)} mbar`} onChange={(v) => sim.set({ pressureMbar: v })} />
        <Readouts
          items={[
            { label: "Two-qubit gate fidelity", value: data ? fmt.pct(data.fidelity, 3) : "...", note: `For a ${sp.symbol} chain of ${input.chainSize} ions.` },
            { label: "Total infidelity", value: data ? fmt.sci(data.total, 2) : "..." },
            { label: "Qubit transition", value: input.transition === "clock" ? "Clock (second order)" : "Zeeman (first order)", note: "Set by the species." },
            { label: "Ion spacing used", value: `${(input.ionSpacing * 1e6).toFixed(2)} µm`, note: "From the chain equilibrium." },
          ]}
        />
      </div>
      <div className="sim-plots">
        <figure className="plot budget" aria-label="Error budget, log scale">
          <figcaption className="eyebrow">Infidelity by source (log scale)</figcaption>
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
          Hover a bar for what causes it. The clock qubit makes magnetic noise nearly irrelevant; a first-order Zeeman qubit
          would make it a leading term. Pressure matters for the lifetime of a chain far more than for a single gate.
        </p>
      </div>
      <PanelNote>
        Simplified model: first-order sum of independent mechanisms. Heating, motional residue and intensity noise are computed
        with the gate model; scattering, crosstalk, phase, field and collision terms are short analytic estimates (see the
        physics notes).
      </PanelNote>
    </div>
  );
}
