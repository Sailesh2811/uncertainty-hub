import { useMemo } from "react";
import { LinePlot } from "@lab-ti/components/ui/charts/LinePlot";
import { BlochSphere } from "@lab-ti/components/ui/charts/BlochSphere";
import { Slider, Segmented, Readouts, PanelNote, fmt } from "@lab-ti/components/ui/Controls";
import { sim, useSim } from "@lab-ti/systems/SimulationStore";
import { SPECIES } from "@lab-ti/data/species";
import { QUBIT } from "@lab-ti/config/defaults";
import { TWO_PI } from "@lab-ti/physics/constants";
import { blochRotate, rabiTrace, upProbability, clockSensitivity, ramseyContrast, echoContrast, ramseyFringe, type Vec3 } from "@lab-ti/physics/qubit";

/**
 * Qubit control. The Rabi drive is the two-level Schrodinger equation, solved
 * in closed form as a rotation of the Bloch vector (and cross-checked against
 * RK4 in the tests). Coherence uses quasi-static Gaussian field noise plus a
 * fast dephasing rate. Applying the result to an ion sets its probability of
 * being bright, which the ion glows with in the chain view.
 */
export function QubitPanel() {
  const s = useSim((x) => x);
  const q = s.qubit;
  const sp = SPECIES[s.species];
  const rabiRange = q.drive === "microwave" ? [5e3, 300e3] : QUBIT.rabiRangeHz;
  const omega = TWO_PI * Math.min(Math.max(q.rabiHz, rabiRange[0]!), rabiRange[1]!);
  const delta = TWO_PI * q.detuningHz;
  const phaseRad = (q.phase * Math.PI) / 180;
  const pulse = useMemo(() => ({ omega, delta, phase: phaseRad }), [omega, delta, phaseRad]);
  const W = Math.hypot(omega, delta);
  const tPulse = q.pulseUs * 1e-6;
  const period = TWO_PI / W;
  const tMax = Math.max(period * 2.5, tPulse * 1.1);
  const trace = useMemo(() => rabiTrace(pulse, tMax, 240), [pulse, tMax]);
  const final = blochRotate([0, 0, -1], pulse, tPulse);
  const path = useMemo(() => {
    const pts: Vec3[] = [];
    for (let i = 0; i <= 80; i += 1) pts.push(blochRotate([0, 0, -1], pulse, (i / 80) * tPulse));
    return pts;
  }, [pulse, tPulse]);
  const pUp = upProbability(final);
  const sens = {
    clock: clockSensitivity({ fieldGauss: q.fieldGauss, sigmaFieldGauss: q.sigmaFieldGauss, transition: "clock" }),
    zeeman: clockSensitivity({ fieldGauss: q.fieldGauss, sigmaFieldGauss: q.sigmaFieldGauss, transition: "zeeman" }),
  };
  const taus = useMemo(() => Array.from({ length: 100 }, (_, i) => 10 ** (-6 + (i / 99) * 7.5)), []);
  const pBright = sp.qubit.bright === "one" ? pUp : 1 - pUp;
  const ion = s.selectedIon ?? 0;
  const fringeT = Array.from({ length: 160 }, (_, i) => (i / 159) * 4e-3);

  return (
    <div className="sim-grid">
      <div className="sim-controls">
        <Segmented
          label="Drive"
          value={q.drive}
          options={[
            { id: "microwave", label: "Microwave", title: "Global, no momentum kick, slow" },
            { id: "raman", label: "Raman", title: "Addressed, fast, couples to motion" },
          ]}
          onChange={(drive) => sim.set({ qubit: { drive, rabiHz: drive === "microwave" ? QUBIT.microwaveRabiHz : QUBIT.ramanRabiHz } })}
        />
        <Slider id="rabi" label="Rabi frequency" value={q.rabiHz} min={rabiRange[0]!} max={rabiRange[1]!} log format={fmt.hz} onChange={(v) => sim.set({ qubit: { rabiHz: v } })} />
        <Slider id="qdet" label="Detuning" value={q.detuningHz} min={QUBIT.detuningRangeHz[0]} max={QUBIT.detuningRangeHz[1]} step={1e3} format={fmt.hz} onChange={(v) => sim.set({ qubit: { detuningHz: v } })} />
        <Slider id="plen" label="Pulse length" value={q.pulseUs} min={0} max={Math.max(40, (2.5 * 1e6) / (q.rabiHz || 1))} step={0.1} format={(v) => `${v.toFixed(1)} µs`} onChange={(v) => sim.set({ qubit: { pulseUs: v } })} />
        <div className="btn-row">
          <button type="button" onClick={() => sim.set({ qubit: { pulseUs: (Math.PI / W) * 1e6 } })}>
            π pulse
          </button>
          <button type="button" onClick={() => sim.set({ qubit: { pulseUs: (Math.PI / 2 / W) * 1e6 } })}>
            π/2 pulse
          </button>
        </div>
        <Slider id="phase" label="Drive phase" value={q.phase} min={0} max={360} step={1} format={(v) => `${v.toFixed(0)}°`} onChange={(v) => sim.set({ qubit: { phase: v } })} hint="Sets the rotation axis in the xy plane." />
        <Slider id="bfield" label="Magnetic field noise" value={q.sigmaFieldGauss} min={1e-6} max={1e-2} log format={(v) => `${fmt.sci(v, 1)} G rms`} onChange={(v) => sim.set({ qubit: { sigmaFieldGauss: v } })} />
        <div className="btn-row">
          <button
            type="button"
            onClick={() => {
              const p = s.ionP.slice();
              p[ion] = pBright;
              sim.set({ ionP: p });
            }}
          >
            Apply to ion {ion + 1}
          </button>
          <button type="button" onClick={() => sim.set({ ionP: [] })}>
            All ions bright
          </button>
        </div>
        <Readouts
          items={[
            { label: "Generalized Rabi frequency", value: fmt.hz(W / TWO_PI), note: "sqrt(Ω² + δ²)" },
            { label: "π pulse on resonance", value: fmt.us(Math.PI / omega) },
            { label: "Probability of |1⟩ after the pulse", value: fmt.pct(pUp, 1) },
            { label: "Clock transition T2*", value: sens.clock.t2StarSeconds > 1e3 ? "over 1000 s" : `${sens.clock.t2StarSeconds.toFixed(1)} s`, note: `Second order: ${sens.clock.shiftHz.toFixed(0)} Hz shift at ${q.fieldGauss} G.` },
            { label: "Zeeman qubit T2*", value: fmt.us(sens.zeeman.t2StarSeconds), note: "First order in the field: 1.4 MHz per gauss." },
          ]}
        />
      </div>
      <div className="sim-plots">
        <div className="bloch-row">
          <BlochSphere vector={final} trace={path} label={`Bloch sphere. State after the pulse: probability of the up state ${(pUp * 100).toFixed(0)} percent.`} />
          <p className="hint">
            The vector rotates about (Ω cos φ, Ω sin φ, δ). A π pulse takes |0⟩ (dark) to |1⟩ (bright). Detuning tips the axis
            and caps the contrast at Ω²/(Ω²+δ²).
          </p>
        </div>
        <LinePlot
          title="Rabi oscillation: probability of the up state against pulse length"
          xLabel="pulse length (µs)"
          yLabel="P(up)"
          series={[{ x: Array.from(trace.t, (v) => v * 1e6), y: Array.from(trace.up), color: "var(--accent)", width: 1.8 }]}
          vGuides={[{ value: q.pulseUs, label: "pulse", color: "var(--signal)" }]}
          yDomain={[0, 1]}
        />
        <LinePlot
          title="Ramsey fringe at the chosen detuning, with and without noise"
          xLabel="wait time (ms)"
          yLabel="P(up)"
          series={[
            { x: fringeT.map((v) => v * 1e3), y: fringeT.map((tau) => ramseyFringe({ tau, delta, sigma: sens.zeeman.sigmaRadPerS, gammaPhi: QUBIT.gammaPhi })), color: "var(--warn)", label: "Zeeman qubit" },
            { x: fringeT.map((v) => v * 1e3), y: fringeT.map((tau) => ramseyFringe({ tau, delta, sigma: sens.clock.sigmaRadPerS, gammaPhi: QUBIT.gammaPhi })), color: "var(--readout)", label: "clock qubit" },
          ]}
          yDomain={[0, 1]}
          legend
        />
        <LinePlot
          title="Coherence: Ramsey and spin echo contrast against wait time"
          xLabel="wait time (s)"
          yLabel="contrast"
          xLog
          yDomain={[0, 1.05]}
          series={[
            { x: taus, y: taus.map((tau) => ramseyContrast({ tau, sigma: sens.zeeman.sigmaRadPerS, gammaPhi: QUBIT.gammaPhi })), color: "var(--warn)", label: "Zeeman, Ramsey" },
            { x: taus, y: taus.map((tau) => ramseyContrast({ tau, sigma: sens.clock.sigmaRadPerS, gammaPhi: QUBIT.gammaPhi })), color: "var(--readout)", label: "clock, Ramsey" },
            { x: taus, y: taus.map((tau) => echoContrast({ tau, sigma: sens.zeeman.sigmaRadPerS, gammaPhi: QUBIT.gammaPhi })), color: "var(--cat-ion)", dash: "5 3", label: "echo" },
          ]}
          legend
        />
      </div>
      <PanelNote>
        Simplified model: a two-level system, quasi-static Gaussian field noise plus a Markovian dephasing rate of {QUBIT.gammaPhi} per second.
        Spin echo refocuses only the quasi-static part.
      </PanelNote>
    </div>
  );
}
