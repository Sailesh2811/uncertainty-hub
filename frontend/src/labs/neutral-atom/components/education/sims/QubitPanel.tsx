import { useMemo } from "react";
import { LinePlot } from "@lab-na/components/ui/charts/LinePlot";
import { BlochSphere } from "@lab-na/components/ui/charts/BlochSphere";
import { Slider, Segmented, Readouts, PanelNote, fmt } from "@lab-na/components/ui/Controls";
import { sim, useSim } from "../../../systems/SimulationStore";
import { usePhysics } from "@lab-na/hooks/usePhysics";
import { ATOMS, QUBIT } from "@lab-na/config/defaults";
import { KB, TWO_PI } from "@lab-na/physics/constants";
import { vacuumLifetime } from "@lab-na/physics/vacuum";
import { blochRotate, rabiTrace, upProbability, type Vec3 } from "@lab-na/physics/qubit";

/**
 * Qubit control. The Rabi drive is the two-level Schrodinger equation, solved
 * in closed form as a rotation of the Bloch vector. Coherence uses the thermal
 * differential light shift (the atom sits at a different depth of the trap
 * as it moves, so its transition shifts) plus magnetic noise, and spin echo
 * refocuses what is slow. Applying the pulse to an atom sets its probability
 * of being in the upper state, which the atom shows in the 3D array.
 */
export function QubitPanel() {
  const s = useSim((x) => x);
  const q = s.qubit;
  const atom = ATOMS[s.atom];
  const rabiRange = q.drive === "microwave" ? [2e3, 100e3] : QUBIT.rabiRangeHz;
  const omega = TWO_PI * Math.min(Math.max(q.rabiHz, rabiRange[0]!), rabiRange[1]!);
  const delta = TWO_PI * q.detuningHz;
  const phaseRad = (q.phase * Math.PI) / 180;
  const pulse = useMemo(() => ({ omega, delta, phase: phaseRad }), [omega, delta, phaseRad]);
  const W = Math.hypot(omega, delta);
  const tPulse = q.pulseUs * 1e-6;
  const tMax = Math.max((TWO_PI / W) * 2.5, tPulse * 1.1);
  const trace = useMemo(() => rabiTrace(pulse, tMax, 240), [pulse, tMax]);
  const final = blochRotate([0, 0, -1], pulse, tPulse);
  const path = useMemo(() => {
    const pts: Vec3[] = [];
    for (let i = 0; i <= 80; i += 1) pts.push(blochRotate([0, 0, -1], pulse, (i / 80) * tPulse));
    return pts;
  }, [pulse, tPulse]);
  const pUp = upProbability(final);
  const lifetimeS = vacuumLifetime(s.pressureMbar, s.tweezer.depthK, 300);
  const args = {
    atom: s.atom,
    wavelengthNm: s.tweezer.wavelengthNm,
    depthK: s.tweezer.depthK,
    temperatureK: s.tweezer.temperatureK,
    fieldGauss: q.fieldGauss,
    fieldNoiseGauss: q.fieldNoiseGauss,
    states: q.states,
    heatingKPerS: q.heatingKPerS,
    lifetimeS,
    points: 120,
  };
  const { data: coh } = usePhysics("qubitCoherence", args, [JSON.stringify(args)], 40);
  const site = s.selectedAtom ?? 0;
  const n = s.array.rows * s.array.cols * s.array.layers;
  const label = (i: number) => `atom ${i + 1}`;
  const t2 = (v: number | undefined) => (v === undefined ? "..." : !Number.isFinite(v) ? "no limit" : v >= 1 ? `${v.toFixed(2)} s` : fmt.us(v));

  return (
    <div className="sim-grid">
      <div className="sim-controls">
        <Segmented
          label="Drive"
          value={q.drive}
          options={[
            { id: "microwave", label: "Microwave", title: "Global, no momentum kick, slow and uniform" },
            { id: "raman", label: "Raman", title: "Addressed by a focused beam, fast, couples to motion" },
          ]}
          onChange={(drive) => sim.set({ qubit: { drive, rabiHz: drive === "microwave" ? QUBIT.microwaveRabiHz : QUBIT.ramanRabiHz } })}
        />
        <Segmented label="Qubit states" value={q.states} options={[{ id: "clock", label: "Clock", title: "mF = 0 to mF = 0, second order in the field" }, { id: "stretched", label: "Stretched", title: "First order in the field" }]} onChange={(states) => sim.set({ qubit: { states } })} />
        <Slider id="rabi" label="Rabi frequency" value={q.rabiHz} min={rabiRange[0]!} max={rabiRange[1]!} log format={fmt.hz} onChange={(v) => sim.set({ qubit: { rabiHz: v } })} />
        <Slider id="qdet" label="Detuning" value={q.detuningHz} min={QUBIT.detuningRangeHz[0]} max={QUBIT.detuningRangeHz[1]} step={500} format={fmt.hz} onChange={(v) => sim.set({ qubit: { detuningHz: v } })} />
        <Slider id="plen" label="Pulse length" value={q.pulseUs} min={0} max={Math.max(40, (2.5 * 1e6) / (q.rabiHz || 1))} step={0.1} format={(v) => `${v.toFixed(1)} µs`} onChange={(v) => sim.set({ qubit: { pulseUs: v } })} />
        <div className="btn-row">
          <button type="button" onClick={() => sim.set({ qubit: { pulseUs: (Math.PI / W) * 1e6 } })}>π pulse</button>
          <button type="button" onClick={() => sim.set({ qubit: { pulseUs: (Math.PI / 2 / W) * 1e6 } })}>π/2 pulse</button>
        </div>
        <Slider id="phase" label="Drive phase" value={q.phase} min={0} max={360} step={1} format={(v) => `${v.toFixed(0)}°`} onChange={(v) => sim.set({ qubit: { phase: v } })} hint="Sets the rotation axis in the xy plane." />
        <Slider id="bfield" label="Bias field" value={q.fieldGauss} min={QUBIT.fieldRangeGauss[0]} max={QUBIT.fieldRangeGauss[1]} format={(v) => `${v.toFixed(1)} G`} onChange={(v) => sim.set({ qubit: { fieldGauss: v } })} />
        <Slider id="bnoise" label="Magnetic field noise" value={q.fieldNoiseGauss} min={QUBIT.fieldNoiseRangeGauss[0]} max={QUBIT.fieldNoiseRangeGauss[1]} log format={(v) => `${fmt.sci(v, 1)} G rms`} onChange={(v) => sim.set({ qubit: { fieldNoiseGauss: v } })} />
        <Slider id="heat" label="Heating in the tweezer" value={q.heatingKPerS} min={1e-8} max={1e-4} log format={(v) => `${(v * 1e6).toFixed(2)} µK/s`} onChange={(v) => sim.set({ qubit: { heatingKPerS: v } })} hint="Slow heating changes the light shift between echo arms, so it limits the echo." />
        <div className="btn-row">
          <button type="button" onClick={() => { const p = s.atomP.slice(); for (let i = p.length; i < n; i += 1) p[i] = 1; p[site] = pUp; sim.set({ atomP: p }); }}>Apply to {label(site)}</button>
          <button type="button" onClick={() => sim.set({ atomP: [] })}>Reset all atoms</button>
        </div>
        <Readouts
          items={[
            { label: "Generalized Rabi frequency", value: fmt.hz(W / TWO_PI), note: "sqrt(Ω² + δ²)" },
            { label: "π pulse on resonance", value: fmt.us(Math.PI / omega) },
            { label: "Probability of the upper state", value: fmt.pct(pUp, 1) },
            { label: "Thermal light shift spread", value: coh ? fmt.hz(coh.eta * KB * s.tweezer.temperatureK / (TWO_PI * 1.0545718e-34)) : "...", note: `η = ${coh ? coh.eta.toExponential(1) : "..."} of the trap depth, at ${(s.tweezer.temperatureK * 1e6).toFixed(0)} µK.` },
            { label: "Ramsey time T2*", value: t2(coh?.t2Star), note: `${atom.symbol}, ${q.states === "clock" ? "clock states" : "stretched states"}. Light shift ${t2(coh?.t2LightShift)}, magnetic ${t2(coh?.t2Magnetic)}.` },
            { label: "Spin echo time T2", value: t2(coh?.t2Echo) },
          ]}
        />
      </div>
      <div className="sim-plots">
        <div className="bloch-row">
          <BlochSphere vector={final} trace={path} label={`Bloch sphere. State after the pulse: probability of the upper state ${(pUp * 100).toFixed(0)} percent.`} />
          <p className="hint">
            The vector rotates about (Ω cos φ, Ω sin φ, δ). A π pulse takes the lower hyperfine state (bottom) to the upper
            one (top). Detuning tips the axis and caps the contrast at Ω²/(Ω²+δ²).
          </p>
        </div>
        <LinePlot
          title="Rabi oscillation: probability of the upper state against pulse length"
          xLabel="pulse length (µs)"
          yLabel="P(up)"
          series={[{ x: Array.from(trace.t, (v) => v * 1e6), y: Array.from(trace.up), color: "var(--accent)", width: 1.8 }]}
          vGuides={[{ value: q.pulseUs, label: "pulse", color: "var(--signal)" }]}
          yDomain={[0, 1]}
        />
        <LinePlot
          title="Coherence: Ramsey and spin echo contrast against wait time"
          xLabel="wait time (s)"
          yLabel="contrast"
          xLog
          yDomain={[0, 1.05]}
          series={[
            { x: coh ? Array.from(coh.t) : [], y: coh ? Array.from(coh.ramsey) : [], color: "var(--warn)", label: "Ramsey", width: 1.8 },
            { x: coh ? Array.from(coh.tEcho) : [], y: coh ? Array.from(coh.echo) : [], color: "var(--cat-atom)", dash: "5 3", label: "spin echo", width: 1.8 },
          ]}
          legend
        />
      </div>
      <PanelNote>
        Simplified model: a two-level system with two dephasing sources. Thermal motion makes the light shift vary from shot
        to shot (contrast (1 + (t/τ)²)^(−3/4)), and magnetic noise is quasi-static Gaussian. Echo removes the static part;
        what remains is slow heating. Atom loss and Raman Doppler dephasing are not included.
      </PanelNote>
    </div>
  );
}
